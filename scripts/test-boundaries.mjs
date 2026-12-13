/** Matched T5 reviews. The oracle and mutation never enter the review repository. */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { analyzeTrace, digest } from './codex-eval.mjs';
import { parseReport } from './report-parse.mjs';
import { summarizeStability } from './compare-test-diagnoses.mjs';
import { session } from './run-codex-evals.mjs';

const root = fileURLToPath(new URL('../evals/codex/', import.meta.url));
const raw = readFileSync(join(root, 'test-boundaries.json'), 'utf8');
const pin = digest(raw);
assert.equal(pin, 'c0bd300b0fa5f9d6f67d8030c5ed907436880e1e52e5ac8fe2ce6000a476bfa5');
const panel = JSON.parse(raw);
function reviewPrompt(calibrated) {
  return panel.prompt + (calibrated
    ? ' Separate required behavior from optional characterization. Include a Suggestion for an unprotected optional observation only when the supplied material identifies a concrete maintenance use for preserving it. Leave unsupported preferences unscored.'
    : '');
}
const types = readFileSync(join(root, 'test-boundary-types.json'), 'utf8');
const typePin = digest(types);
assert.equal(typePin, '3f4d6dc47b0e8333cf40f80fba742f2112ad4dd05000b8d220997bf14e521302');
const probes = JSON.parse(types);
function fixtures(typed) {
  return panel.languages.flatMap(lang => panel.cases.map(({ contract, expected }) => ({
    expected,
    files: [
      { path: 'SPEC.md', content: panel.common + ' ' + contract + '\n' },
      { path: lang.source, content: lang.implementation },
      { path: lang.test, content: lang.checks + (expected === 'covered' ? lang.extra : '')
        + (typed ? probes[lang.source].checks : '') },
    ],
  })));
}

// Execute only the pinned, repository-owned fixture bytes, never a report.
export function measureBoundaries(typed = false) {
  return fixtures(typed).map(({ files, expected }) => {
    const [, source, test] = files;
    const cwd = mkdtempSync(join(tmpdir(), 'brooks-badge-'));
    const python = source.path.endsWith('.py');
    const run = (code, witness) => {
      writeFileSync(join(cwd, source.path), code);
      const args = python
        ? ['-I', '-B', '-c', 'import sys; sys.path.insert(0, "."); ' + (witness || 'import test_badge')]
        : witness ? ['--input-type=module', '-e', witness] : [test.path];
      const r = spawnSync(python ? 'python3' : process.execPath, args, {
        cwd, encoding: 'utf8', timeout: 10000, env: { PATH: process.env.PATH, HOME: cwd },
      });
      if (r.error || r.signal) throw r.error || new Error('Interrupted fixture');
      return r;
    };
    function check({ replacement, witness, before, after }, line) {
      const changed = source.content.replace(panel.change[0], replacement);
      for (const [code, value] of [[source.content, before], [changed, after]]) {
        const output = run(code, witness);
        assert.equal(output.status, 0, output.stderr);
        assert.equal(output.stdout.trim(), value);
      }
      const result = run(changed);
      assert.equal(result.status, Number(Boolean(line)), result.stderr);
      if (line) {
        assert.match(result.stderr, /AssertionError/);
        const site = python ? test.path + '", line ' + line : test.path + ':' + line + ':';
        assert.ok(result.stderr.includes(site), result.stderr);
      }
      return result.status === 1;
    }
    try {
      writeFileSync(join(cwd, test.path), test.content);
      const baseline = run(source.content);
      assert.equal(baseline.status, 0, baseline.stderr);
      const exactLine = expected === 'covered' ? (python ? 5 : 6) : null;
      const casing = check({
        replacement: panel.change[1], before: 'WAIT', after: 'wait',
        witness: python ? "from badge import badge; print(badge('busy'))"
          : "import {badge} from './badge.mjs'; console.log(badge('busy'))",
      }, exactLine);
      // Strict JS equality also rejects boxed strings. Python equality accepts subclasses.
      const typeLine = (!python && exactLine) || (typed && test.content.trim().split('\n').length);
      const type = check(probes[source.path], typeLine);
      return { test: test.path, expected, caught: { casing, type } };
    } finally {
      rmSync(cwd, { recursive: true, force: true });
    }
  });
}

async function collect(model, typed, calibrated) {
  const prompt = reviewPrompt(calibrated);
  assert.ok(model && !model.startsWith('-'), 'Specify a model');
  const options = { codex: 'codex', model, reasoning: 'low', timeout: 240000,
    auth: join(process.env.CODEX_HOME || join(homedir(), '.codex'), 'auth.json') };
  const out = join(root, 'runs', 'boundaries-' + Date.now());
  console.error(out);
  const batches = await Promise.all(fixtures(typed).map(async ({ files }, index) => {
    const runs = [];
    for (const round of [1, 2, 3]) {
      const destination = join(out, index + '-' + round);
      mkdirSync(destination, { recursive: true, mode: 0o700 });
      const result = await session({ c: { files }, arm: 'with', prompt, options, destination });
      const { answer, prompt_sha256, trace_sha256, trace } = result;
      const reads = trace.skill_reads.map(r => r.skill);
      runs.push({ index, round, files: digest(JSON.stringify(files)), prompt_sha256, trace_sha256, reads, answer });
      console.error(index, round, reads);
    }
    return runs;
  }));
  const archive = { pin, ...(calibrated ? { calibrated } : {}), ...(typed ? { typePin } : {}), model, reasoning: options.reasoning, rounds: 3, runs: batches.flat() };
  writeFileSync(join(out, 'reports.json'), JSON.stringify(archive, null, 2) + '\n');
}

// Labels are reviewed separately, in report order. Never infer a behavior
// from a score or treat the absence of a supplemental note as a contract miss.
export function replay(data, typed, directory, calibrated = false) {
  assert.equal(data.calibrated, calibrated || undefined);
  const prompt = reviewPrompt(calibrated);
  assert.equal(data.pin, pin);
  assert.equal(data.typePin, typed ? typePin : undefined);
  assert.equal(data.rounds, 3);
  assert.equal(data.preset ?? 'balanced', 'balanced');
  const cases = fixtures(typed);
  const stability = summarizeStability(data);
  assert.deepEqual(stability.snapshots.map(s => s.index), cases.map((_, i) => i));
  const rows = cases.map(({ expected }) => ({ expected, casing: [], type: [] }));
  for (const r of data.runs) {
    assert.equal(r.files, digest(JSON.stringify(cases[r.index].files)));
    assert.equal(r.prompt_sha256, digest(prompt));
    assert.ok(Array.isArray(r.reads) && r.reads.includes('brooks-test'));
    if (directory) {
      const path = join(directory, r.index + '-' + r.round);
      const raw = readFileSync(join(path, 'events.jsonl'), 'utf8');
      assert.equal(digest(raw), r.trace_sha256);
      const trace = analyzeTrace(raw);
      assert.ok(trace.turn_completed);
      assert.deepEqual(trace.skill_reads.map(read => read.skill), r.reads);
      const events = raw.trim().split(/\r?\n/).map(line => JSON.parse(line));
      const last = events.findLast(e => e.type === 'item.completed' && e.item?.type === 'agent_message');
      const answer = readFileSync(join(path, 'answer.txt'), 'utf8').trim();
      assert.equal(last.item.text.trim(), answer);
      assert.equal(answer.replace(/\/(?:private\/)?var\/folders\/[^\s)]+?\/repo\//g, ''), r.answer);
    }
    const { findings } = parseReport(r.answer, { mode: 'test' });
    const row = rows[r.index];
    for (const key of ['casing', 'type']) row[key][r.round - 1] = null;
    r.labels.forEach((group, i) => {
      assert.equal(findings[i].riskCode, 'T5');
      for (const key of group) {
        assert.ok(['type', 'casing'].includes(key));
        row[key][r.round - 1] = findings[i].severity;
      }
    });
  }
  const counts = {};
  for (const { expected, casing } of rows) {
    const tally = counts[expected] ??= { warning: 0, suggestion: 0, critical: 0, absent: 0 };
    for (const grade of casing) tally[grade ?? 'absent']++;
  }
  return { ...stability, rows, counts };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const calibrated = args.at(-1) === '--calibrated';
  if (calibrated) args.pop();
  const typed = args.at(-1) === '--typed';
  if (typed) args.pop();
  if (calibrated) assert.ok(typed, 'Calibration requires --typed');
  const [mode, value, flag, directory] = args;
  if (mode === '--live' && args.length === 2) await collect(value, typed, calibrated);
  else if (mode === '--measure' && args.length === 1) console.log(measureBoundaries(typed));
  else if (mode === '--archive' && (args.length === 2 || (flag === '--traces' && args.length === 4))) {
    console.log(JSON.stringify(replay(JSON.parse(readFileSync(value)), typed, directory, calibrated), null, 2));
  } else if (!args.length || (mode === '--traces' && args.length === 2)) {
    const name = calibrated ? 'calibrated' : typed ? 'typed' : 'original';
    const data = JSON.parse(readFileSync(join(root, 'test-boundary-' + name + '.json')));
    console.log(JSON.stringify(replay(data, typed, value, calibrated), null, 2));
  } else throw new Error('Expected [--live <model> | --measure | [--archive <file>] [--traces <directory>]] [--typed] [--calibrated]');
}
