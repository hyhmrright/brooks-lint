// Opt-in reproduction of the pinned cross-project panel. No shell or model-supplied commands.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseReport } from './report-parse.mjs';
import { reconcileProbes, scoreVerifiedGroups } from './reconcile-test-probes.mjs';

const hash = bytes => createHash('sha256').update(bytes).digest('hex');

export function mutate(source, [from, to]) {
  const start = source.indexOf(from);
  if (!from || from === to || start < 0 || source.indexOf(from, start + 1) !== -1) {
    throw new Error('Expected a unique, nontrivial literal change');
  }
  return source.replace(from, () => to);
}

export function classifySuite(result, kind, count) {
  const { status, stdout, stderr, error, signal } = result;
  if (error || signal || ![0, 1].includes(status)) throw error || new Error('Suite interrupted');
  const log = [stdout, stderr].filter(Boolean).join('\n').trim();
  const last = log.split('\n').at(-1).trim();
  if (kind === 'ava') {
    const passed = log.match(/^\s*✔ /gm)?.length ?? 0;
    const failures = log.match(/^\s*✘ \[fail\]:/gm)?.length ?? 0;
    if (passed + failures === count && Number(failures > 0) === status) {
      if (!status && last === count + ' tests passed') return null;
      const sites = [...log.matchAll(/^\s*› file:\/\/(test\.js:\d+):\d+\s*$/gm)];
      const diffs = log.match(/^\s*(?:Difference \(- actual, \+ expected\)|Value must match expression):$/gm)?.length ?? 0;
      if (status && last === (failures === 1 ? '1 test failed' : failures + ' tests failed')
        && sites.length === failures && diffs === failures) return sites.map(m => m[1]).join(', ');
    }
  } else if (kind === 'pytest') {
    const summary = last.replace(/ in [\d.]+s$/, '');
    if (!status && summary === count + ' passed, 12 deselected') return null;
    const at = log.match(/^(tests\/test_mathutils\.py:\d+): AssertionError$/m);
    if (status && at && summary === '1 failed, ' + (count - 1) + ' passed, 12 deselected') return at[1];
  }
  throw new Error('Unresolved suite result: ' + log.slice(-800));
}

function runCopy({ source, test, code, tests, modules, python, count }, witnesses) {
  const cwd = mkdtempSync(join(tmpdir(), 'brooks-mutation-'));
  const env = { PATH: process.env.PATH, HOME: cwd, CI: '1', PYTEST_DISABLE_PLUGIN_AUTOLOAD: '1' };
  const run = args => spawnSync(args[0], args.slice(1), {
    cwd, env, encoding: 'utf8', timeout: 30000, killSignal: 'SIGKILL',
  });
  try {
    for (const [file, text] of [[source, code], [test, tests]]) {
      mkdirSync(dirname(join(cwd, file)), { recursive: true });
      writeFileSync(join(cwd, file), text);
    }
    if (modules) {
      symlinkSync(modules, join(cwd, 'node_modules'), 'dir');
      writeFileSync(join(cwd, 'package.json'), '{"type":"module","private":true}');
    } else {
      writeFileSync(join(cwd, 'boltons/__init__.py'), '');
    }
    const outputs = witnesses.map(({ args }) => {
      const input = JSON.stringify(args);
      const r = run(modules
        ? [process.execPath, '--input-type=module', '-e',
          'import f from "./index.js"; try {console.log(f(...JSON.parse(process.argv[1])))} catch(e) {if (!(e instanceof TypeError)) throw e; console.log(String(e))}', input]
        : [python, '-B', '-c', `import json, sys
from boltons.mathutils import floor
try: print(floor(*json.loads(sys.argv[1])))
except ValueError as e: print("ValueError:", e)`, input]);
      if (r.error || r.status !== 0 || r.stderr || !r.stdout.trim()) throw r.error || new Error('Witness failed: ' + r.stderr);
      return r.stdout.replace(/\r?\n$/, '');
    });
    const suite = run(modules
      ? [process.execPath, 'node_modules/ava/entrypoints/cli.mjs', test]
      : [python, '-B', '-m', 'pytest', '-q', test, '-k', 'test_floor']);
    return { outputs, assertion: classifySuite(suite, modules ? 'ava' : 'pytest', count) };
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}

function snapshot(data, index, root, tools) {
  const project = data.projects[Math.floor(index / 2)];
  const control = index % 2;
  const [source, test] = Object.keys(project.files);
  const files = {};
  for (const [file, digest] of Object.entries(project.files)) {
    const bytes = readFileSync(join(root, file));
    assert.equal(hash(bytes), digest, 'Unexpected snapshot file ' + file);
    files[file] = bytes.toString();
  }
  const code = files[source], tests = files[test] + (control ? project.extra : '');
  const config = { source, test, tests, code, ...tools, count: (tools.modules ? 3 : 4) + control };
  const probes = [...project.candidates];
  if (tools.modules) {
    const lines = code.slice(code.indexOf('.replace('), code.lastIndexOf(';')).split('\n\t\t');
    probes.push(data.challengeCandidates[2], {
      args: ['a-b'], patch: [lines.join('\n\t\t'), lines.reverse().join('\n\t\t')],
    }, { args: ['a/b'], patch: [']/g,', '/]/g,'] });
  }
  const baseline = runCopy(config, probes);
  assert.equal(baseline.assertion, null, 'Baseline must pass');
  const observations = probes.map(({ patch, args, observations }, i) => {
    const changedCode = mutate(code, patch);
    const { outputs: [changed], assertion } = runCopy({ ...config, code: changedCode }, [{ args }]);
    const original = baseline.outputs[i];
    assert.notEqual(changed, original, 'Witness did not distinguish the mutation');
    if (observations) assert.deepEqual({ baseline: original, changed }, observations);
    return {
      source: project.commit, testHash: hash(tests), mutationHash: hash(changedCode), patch, args,
      baselinePassed: true, baseline: original, changed, assertion, outcome: assertion ? 'covered' : 'escape',
    };
  });
  const reviews = {};
  for (const arm of tools.modules ? ['verification', 'challenge'] : ['verification']) {
    const [a, b] = data.checks.filter(r => r.index === index && r.arm === arm);
    const selected = (arm === 'challenge' ? data.challengeCandidates : project.candidates).map(c => {
      const row = observations.find(o => JSON.stringify(o.patch) === JSON.stringify(c.patch));
      assert.deepEqual(row.args, c.args);
      return row;
    });
    reviews[arm] = reconcileProbes({
      candidates: selected.map(o => JSON.stringify(o.patch)), observations: selected,
      first: { rows: a.rows, reversed: false }, second: { rows: b.rows, reversed: true },
    }).map(({ first, second, reason, conflict }) => ({ first, second, reason, conflict }));
  }
  return { index, observations, reviews };
}

// Manual claim-to-finding mapping for the two frozen discovery reports.
// Only the repeated-hyphen warning and minimal-escaping suggestion have
// independent contract support after removing the first-global prediction.
function rescore(data, { index, observations }) {
  const report = data.checks.find(r => r.arm === 'initial' && r.index === index && r.falseGlobal);
  const parsed = parseReport(report.answer, { mode: 'test' });
  assert.ok(parsed.valid);
  const [hyphen, , , globalFlag, , slash] = observations;
  assert.equal(globalFlag.outcome, 'covered');
  const groups = index ? [[globalFlag], [slash]] : [[globalFlag, hyphen]];
  assert.deepEqual(parsed.findings.map(f => f.severity), index ? ['warning', 'suggestion'] : ['warning']);
  const verified = groups.map((claims, i) => ({ claims, severity: parsed.findings[i].severity }));
  return { index, round: report.round, before: parsed.score, after: scoreVerifiedGroups(verified).score };
}

function main(args) {
  if (args.length !== 4) throw new Error('Expected escape repo, boltons repo, AVA node_modules and pytest Python');
  const [escape, boltons, modules, python] = args.map(p => resolve(p));
  const bytes = readFileSync(new URL('../evals/codex/test-cross-project.json', import.meta.url));
  assert.equal(hash(bytes), '84d3ca4d84c37315ebe65a138445ca8533725f7fd050295c91dd661915ec9360');
  const data = JSON.parse(bytes);
  assert.equal(JSON.parse(readFileSync(join(modules, 'ava/package.json'))).version, '5.3.1');
  const version = spawnSync(python, ['-I', '-c', 'import pytest; print(pytest.__version__)'],
    { encoding: 'utf8', timeout: 10000 });
  assert.equal(version.stdout?.trim(), '9.2.0');
  const snapshots = [0, 1, 2, 3].map(i => i < 2
    ? snapshot(data, i, escape, { modules }) : snapshot(data, i, boltons, { python }));
  const scores = snapshots.slice(0, 2).map(row => rescore(data, row));
  console.log(JSON.stringify({ snapshots, scores }, null, 2));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main(process.argv.slice(2));
