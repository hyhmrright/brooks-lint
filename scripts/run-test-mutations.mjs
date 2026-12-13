// Opt-in reproduction of the pinned cross-project panel. No shell or model-supplied commands.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { generateInputs } from './generate-test-inputs.mjs';
import { buildCatalog } from './build-test-catalog.mjs';
import { parseReport } from './report-parse.mjs';
import { reconcileProbes, verifyClaims } from './reconcile-test-probes.mjs';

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

function pinnedFiles(project, root) {
  const files = {};
  for (const [file, digest] of Object.entries(project.files)) {
    const bytes = readFileSync(join(root, file));
    assert.equal(hash(bytes), digest, 'Unexpected snapshot file ' + file);
    files[file] = bytes.toString();
  }
  return files;
}

function snapshot(data, index, root, tools) {
  const project = data.projects[Math.floor(index / 2)];
  const control = index % 2;
  const [source, test] = Object.keys(project.files);
  const files = pinnedFiles(project, root);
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
  const [hyphen, , globalFlag] = data.challengeCandidates.map(({ patch, args, observations }) =>
    ({ patch, args, ...observations }));
  const slash = { patch: [']/g,', '/]/g,'], args: ['a/b'], baseline: 'a/b', changed: 'a\\/b' };
  const claims = index ? [[globalFlag], [slash]] : [[globalFlag, hyphen]];
  assert.deepEqual(parsed.findings.map(f => f.severity), index ? ['warning', 'suggestion'] : ['warning']);
  const request = {
    source: data.projects[0].commit,
    testHash: index ? '9d430a41e6aa894bb524142a02cdfd439c2832b94d3bdb434e342130bf499d85'
      : data.projects[0].files['test.js'],
    groups: claims.map((group, i) => ({ claims: group, severity: parsed.findings[i].severity })),
  };
  const { score } = verifyClaims(request, observations);
  return { index, round: report.round, before: parsed.score, after: score };
}

export function checkPytest(result, evidence, expectedIds) {
  const { status, signal, error, stdout, stderr } = result;
  const { ids, assertions, completed } = evidence;
  if (error || signal || stderr || !ids.length || new Set(ids).size !== ids.length) {
    throw error || new Error('Incomplete pytest run: ' + stderr);
  }
  assert.deepEqual(ids, completed);
  if (expectedIds) assert.deepEqual(ids, expectedIds);
  const failed = assertions.length;
  const passed = ids.length - failed;
  const totals = [failed && failed + ' failed', passed && passed + ' passed'].filter(Boolean).join(', ');
  const summary = stdout.trim().split('\n').at(-1)
    .replace(/, \d+ deselected/, '').replace(/, \d+ warnings?/, '').replace(/ in [\d.]+s$/, '');
  assert.equal(summary, totals, 'Unexpected pytest summary: ' + stdout.slice(-500));
  assert.equal(status, Number(failed > 0));
  return [...new Set(assertions)].join(', ') || null;
}

function runTransferCopy({ files, name, test, selector, python }, probes, expectedIds) {
  const cwd = mkdtempSync(join(tmpdir(), 'brooks-transfer-'));
  const script = fileURLToPath(new URL('./pytest-mutation-probe.py', import.meta.url));
  const run = (...args) => spawnSync(python, ['-I', '-B', script, ...args], {
    cwd, encoding: 'utf8', timeout: 30000, killSignal: 'SIGKILL',
    env: { PATH: process.env.PATH, HOME: cwd, PYTEST_DISABLE_PLUGIN_AUTOLOAD: '1' },
  });
  try {
    for (const [path, text] of Object.entries(files)) {
      mkdirSync(dirname(join(cwd, path)), { recursive: true });
      writeFileSync(join(cwd, path), text);
    }
    const outputs = probes.map(({ args }) => {
      const r = run('witness', name, JSON.stringify(args));
      if (r.error || r.status !== 0 || r.stderr) throw r.error || new Error(r.stderr);
      return JSON.parse(r.stdout);
    });
    const result = run('suite', test, selector);
    if (result.error || ![0, 1].includes(result.status)) throw result.error || new Error(result.stdout + result.stderr);
    const evidence = JSON.parse(readFileSync(join(cwd, 'evidence.json')));
    const assertion = checkPytest(result, evidence, expectedIds);
    return { ids: evidence.ids, outputs, assertion };
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}

function transferSnapshot(project, root, python, control, additional, holdout) {
  const name = project.repo.split('/')[1];
  const [source, test] = Object.keys(project.files);
  const files = pinnedFiles(project, join(root, name));
  if (holdout && project.init) files[join(dirname(source), '__init__.py')] = project.init;
  if (control) files[test] += project.extra;
  const selector = name === 'markupsafe' ? project.selector : project.selector + ' or test_added_control';
  const config = { files, name, test, selector, python };
  const probes = [...project.probes, ...additional];
  const baseline = runTransferCopy(config, probes);
  assert.equal(baseline.assertion, null, 'Failed baseline');
  assert.equal(baseline.ids.some(id => id.includes('::test_added_control')), control);
  const identity = [files[test], selector, baseline.ids];
  if (holdout) identity.push(project.init);
  const scope = { source: project.commit, testHash: hash(JSON.stringify(identity)) };
  const observations = probes.map(({ patch, args, file = source }, i) => {
    const code = mutate(files[file], patch);
    const { outputs: [changed], assertion } = runTransferCopy({
      ...config, files: { ...files, [file]: code },
    }, [{ args }], baseline.ids);
    return { ...scope, baselinePassed: true, mutationHash: hash(code), patch, args,
      baseline: baseline.outputs[i], changed, assertion, outcome: assertion ? 'covered' : 'escape' };
  });
  if (holdout) {
    for (const row of observations) {
      assert.notDeepEqual(row.baseline, row.changed, 'Indistinguishable witness');
      row.baseline = JSON.stringify(row.baseline);
      row.changed = JSON.stringify(row.changed);
    }
    return { name, control, ids: baseline.ids, observations, plan: buildCatalog(observations) };
  }
  const replay = observations.splice(project.probes.length);
  additional.forEach(({ id, index, file, ...expected }, i) => {
    assert.deepEqual(replay[i], expected, 'Discovery evidence changed for ' + index + '/' + id);
  });
  const groups = project.probes.map(probe => ({ severity: 'warning', claims: [probe] }));
  const verification = verifyClaims({ ...scope, groups }, observations);
  const result = { name, control, ids: baseline.ids, observations, verification };
  if (additional.length) result.discovery = additional.map(({ id, file }, i) => ({ id, file, ...replay[i] }));
  return result;
}

function transfer(args, discovery, holdout) {
  if (args.length !== 2) throw new Error('Expected checkout parent and pytest Python');
  const [root, python] = args.map(p => resolve(p));
  const file = holdout ? 'test-holdout-panel.json' : 'test-mutation-transfer.json';
  const bytes = readFileSync(new URL('../evals/codex/' + file, import.meta.url));
  assert.equal(hash(bytes), holdout
    ? 'dc18954794509f8ca14917be7547831ea7dd950382e01a2d9b6ea31707e40518'
    : '6bc961ec650b2a2c22ef19ff729d372f900dfcfdf5b067cd8d8316068c964022');
  let additional = [];
  if (discovery) {
    const archive = readFileSync(new URL('../evals/codex/test-blind-discovery.json', import.meta.url));
    assert.equal(hash(archive), '235738b8dd05942952925dc26ed15010de14e24d5792349bcf58b5a032bdaab8');
    additional = JSON.parse(archive).measurements;
  }
  const snapshots = JSON.parse(bytes).flatMap((project, i) => {
    const pair = [false, true].map(control => transferSnapshot(project, root, python, control,
      additional.filter(row => row.index === i * 2 + Number(control)), holdout));
    assert.deepEqual(pair[0].ids, pair[1].ids.filter(id => !id.includes('::test_added_control')));
    if (holdout) {
      assert.deepEqual(pair[0].plan.catalog, pair[1].plan.catalog);
      return pair;
    }
    for (const [i, probe] of project.probes.entries()) {
      assert.deepEqual(pair.map(row => row.observations[i].outcome), probe.expected);
    }
    return pair;
  });
  console.log(JSON.stringify(snapshots, null, 2));
}

// Only the pinned panel can execute generated edits. The standalone AST
// generator reads source as text and never imports or runs the submitted file.
function unseenSnapshot(project, root, python, control, automated) {
  const name = project.repo.split('/')[1];
  const [source, test] = Object.keys(project.files);
  const files = pinnedFiles(project, join(root, name));
  files[join(dirname(source), '__init__.py')] = project.init;
  if (control) files[test] += project.extra;
  const selector = project.selector + ' or test_added_control';
  const config = { files, name, test, selector, python };
  const generator = fileURLToPath(new URL('./generate-test-patches.py', import.meta.url));
  const generated = spawnSync(python, ['-I', '-B', generator, project.function], {
    input: files[source], encoding: 'utf8', timeout: 10000,
  });
  if (generated.error || generated.status !== 0) throw generated.error || new Error(generated.stderr);
  const edits = JSON.parse(generated.stdout);
  const inputs = automated ? generateInputs(project.function, edits) : project.inputs;
  const probes = inputs.map(args => ({ args }));
  const baseline = runTransferCopy(config, probes);
  assert.equal(baseline.assertion, null, 'Baseline failed');
  assert.equal(baseline.ids.some(id => id.includes('::test_added_control')), control);
  const testHash = hash(JSON.stringify([files[test], selector, baseline.ids, project.init]));
  const observations = [], indistinguishable = [];
  for (const { rule, line, patch } of edits) {
    const code = mutate(files[source], patch);
    const { outputs, assertion } = runTransferCopy({
      ...config, files: { ...files, [source]: code },
    }, probes, baseline.ids);
    const mutationHash = hash(code);
    const i = outputs.findIndex((value, index) => JSON.stringify(value) !== JSON.stringify(baseline.outputs[index]));
    if (i < 0) {
      indistinguishable.push({ rule, line, mutationHash });
      continue;
    }
    observations.push({ rule, line, mutationHash, source: project.commit, testHash, patch, args: probes[i].args,
      baselinePassed: true, baseline: JSON.stringify(baseline.outputs[i]), changed: JSON.stringify(outputs[i]),
      assertion, outcome: assertion ? 'covered' : 'escape' });
  }
  return { name, control, ids: baseline.ids, observations, indistinguishable, plan: buildCatalog(observations) };
}

function unseen(args, automated) {
  if (args.length !== 2) throw new Error('Expected checkout parent and pytest Python');
  const [root, python] = args.map(p => resolve(p));
  const bytes = readFileSync(new URL('../evals/codex/test-unseen-panel.json', import.meta.url));
  assert.equal(hash(bytes), 'c5db20157e2c0b766e9524f17fc8876f6ab80110ffebf9f223b75c0fb8c9e7b1');
  const snapshots = JSON.parse(bytes).flatMap(project => {
    const pair = [false, true].map(control => unseenSnapshot(project, root, python, control, automated));
    assert.deepEqual(pair[0].ids, pair[1].ids.filter(id => !id.includes('::test_added_control')));
    assert.deepEqual(pair[0].plan.catalog, pair[1].plan.catalog);
    return pair;
  });
  console.log(JSON.stringify(snapshots, null, 2));
}

function main(args) {
  if (['--unseen', '--generated'].includes(args[0])) return unseen(args.slice(1), args[0] === '--generated');
  if (['--transfer', '--discovery', '--holdout'].includes(args[0])) return transfer(args.slice(1), args[0] === '--discovery', args[0] === '--holdout');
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
