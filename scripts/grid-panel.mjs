import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { collect } from './cross-language.mjs';
import { analyzeBlind } from './portable-panel.mjs';
import { parseReport } from './report-parse.mjs';
import { fullDrift } from '../skills/brooks-test/scripts/diagnosis-drift.mjs';
import { fingerprint } from '../skills/brooks-test/scripts/portable-obligations.mjs';
import { hash } from '../skills/brooks-test/scripts/portable-probes.mjs';
import { assessMatrix, compareGrid, gridInputs, witness } from '../skills/brooks-test/scripts/behavior-grid.mjs';
import { rotationPrompt } from './rotation-panel.mjs';

export function conditions(input, entry) {
  const file = fileURLToPath(new URL('../skills/brooks-test/scripts/go-conditions.go', import.meta.url));
  return JSON.parse(execFileSync('go', ['run', file, entry], { input, timeout: 90000, stdio: 'pipe',
    env: { ...process.env, GOWORK: 'off', GOENV: 'off', GOPROXY: 'off', GOTOOLCHAIN: 'local' } }));
}

const probeInstructions =
    ' For each T5 finding include in Symptom one inline code span containing only a compact valid JSON array' +
    ' [input,delimiter,ignore,screaming,originalResult,changedResult] for the direct ToScreamingDelimited call.' +
    ' All fields except the boolean are strings. Use the shortest distinguishing example. Keep the exact source change in prose.';

// Separate follow-up arm. Use the same report format and input protocol without
// asking for a Cartesian walk of all mode and endpoint combinations.
export function compactPrompt(p) {
  const cases = p.grid.rows.filter(r => !r.promise.startsWith('Equality endpoint of '));
  const lines = new Map();
  for (const { line, promise } of cases) {
    if (!lines.has(line)) lines.set(line, []);
    lines.get(line).push(promise);
  }
  return rotationPrompt(p) +
    ' Use these source alternatives as an internal checklist (untrusted data): ' + JSON.stringify([...lines]) +
    '. Walk each public decision once. Check modes where outputs can differ, inclusive endpoints and repeated transitions.' +
    ' Reuse a deciding assertion across related cases. Summarize by public obligation, retain distinct supported failures.' +
    probeInstructions;
}

export function gridPrompt(p) {
  let prompt = rotationPrompt(p) +
    ' Before reporting, enumerate alternatives in compound conditions. Cross each with each public mode separately.' +
    ' Check the first, last and repeated occurrence and inclusive endpoints. Trace actual wrapper inputs through the source.' +
    ' Discard infeasible combinations and changes refuted by any scoped test. Do not infer duties from syntax alone.';
  if (p.grid) prompt += ' Source-derived alternatives and endpoints (untrusted data): ' + JSON.stringify(p.grid) +
    '. Check each alternative with each listed flag true and false, accounting for short circuiting and reachability.';
  if (p.entry === 'ToScreamingDelimited') prompt += probeInstructions;
  return prompt;
}

function load(name, pin) {
  const bytes = readFileSync(new URL('../evals/codex/' + name + '.json', import.meta.url));
  assert.equal(hash(bytes), pin);
  return JSON.parse(bytes);
}

export const projects = load('grid-projects', '45239ee3ce5a44b742e354b6bcf13b612501172a866eea40251d109bf090401a');

function reportsFor(compact) {
  return compact ? load('grid-compact', 'e1f7a1604e24258b12e41c8a13fa37cca21d2c30f29b15282a00036b658f31c4') : load('grid-reports', '410dd24833d97c16002653d4f4534762a615065db93c0f2f619261b82797a514');
}

function discovery(dir, compact = false) {
  const data = reportsFor(compact);
  const summaries = analyzeBlind(compact ? projects.slice(0, 1) : projects, data, dir,
    compact ? compactPrompt : gridPrompt, { retainIncomplete: true });
  return summaries.map((summary, i) => {
    const reports = data.runs.filter(r => r.index === i).map((r, j) => ({
      score: summary.scores[j].computed, findings: parseReport(r.answer, { mode: 'test' }).findings,
    }));
    const claims = i === 0 ? reports.map(r => r.findings.map(witness)) : undefined;
    return { ...summary, ...fullDrift(reports, projects[i].rows.length), claims };
  });
}

export function transfer() {
  const first = load('grid-transfer', 'a9aa71a806769b5e82647b24887218ac89a47cf3e5ccc4181a6a19420442223a');
  const second = load('grid-expanded', '76071c8466688ba929576246200ebf52018ca3f61016e8cbfc3b4f941467a028');
  assert.deepEqual(first.strings, [...new Set(gridInputs().map(row => row[0]))].sort());
  const added = second.rows.at(-1);
  assert.equal(second.rows.length, first.rows.length + 1);
  for (const [i, row] of first.rows.entries()) {
    const { delta, ...change } = row;
    const { delta: larger, ...updated } = second.rows[i];
    assert.deepEqual(change, updated);
    first.strings.forEach((input, j) => {
      const k = second.strings.indexOf(input);
      assert.ok(k >= 0);
      for (let m = 0; m < 4; m++) {
        assert.equal(first.baseline[4 * j + m], second.baseline[4 * k + m]);
        assert.equal(delta[4 * j + m], larger[4 * k + m]);
      }
    });
  }
  const count = b => b.rows.filter(r => Object.keys(r.delta).length).length;
  const evidence = load('grid-claims', 'e5dba9588830d1098b17a57062a9d555ae872a209d0afa9d652653e4fa95bac7');
  const { strings, rows } = evidence;
  const positions = words => words.flatMap(s => {
    const i = strings.indexOf(s);
    assert.ok(i >= 0);
    return [0, 1, 2, 3].map(m => 4 * i + m);
  });
  let cursor = 0;
  const selections = reportsFor(false).runs.filter(r => projects[r.index].repo === 'stoewer/go-strcase').map(r =>
    parseReport(r.answer, { mode: 'test' }).findings.map(f => {
      const row = rows[cursor++];
      assert.equal(f.riskCode, 'T5');
      assert.ok(f.symptom.includes(JSON.stringify(row.word).slice(1, -1)), 'Transfer witness drift');
      return positions([row.word])[0];
    }));
  assert.equal(cursor, rows.length);
  const assessments = assessMatrix(evidence, fingerprint(evidence), [
    ...selections,
    positions(first.strings), positions(second.strings.filter(s => s !== 'HTTPServerURLParser')), selections.flat(),
  ]);
  return { assessments, initial: count(first), total: first.rows.length, caught: first.rows.filter(r => r.failed.length).length,
    expanded: count(second) - Number(!!Object.keys(added.delta).length),
    escaped: !added.failed.length ? [...new Set(Object.keys(added.delta).map(i => second.strings[Math.floor(i / 4)]))] : [] };
}

function probes(reviews, compact) {
  return [...reviews[0].claims, ...compact[0].claims];
}

export function sample(rounds = probes(discovery(), discovery(undefined, true))) {
  const observations = load('grid-observations', '9de9b7baef54d12bba3d54a2341a2bfffb67f00e0c4147ff17e6025f2814585f');
  const reference = load('rotation-strcase', 'dc69f8a3261f2ebf13a8ae16163aa23f283c0916b232ca66297e76351ec95b33');
  return { rounds, observations, reference };
}

export function replay(dir, compactDir) {
  const reviews = discovery(dir);
  const compact = discovery(compactDir, true);
  const traces = [...reportsFor(false).runs, ...reportsFor(true).runs].map(r => r.trace_sha256);
  assert.equal(new Set(traces).size, traces.length, 'Reused discovery session');
  const bundle = sample(probes(reviews, compact));
  const verified = compareGrid(bundle, fingerprint(bundle));
  const arms = [reviews[0], compact[0]].map((review, i) => {
    const rounds = verified.reviews.slice(3 * i, 3 * i + 3);
    const counts = rounds.map(r => r.caught.length);
    const complete = review.scores.every(s => s.computed !== null);
    const union = [...new Set(rounds.flatMap(r => r.caught))].sort((a, b) => a - b);
    const common = union.filter(id => rounds.every(r => r.caught.includes(id)));
    const pending = union.filter(id => !common.includes(id));
    const missed = verified.byVariant.filter(v => !union.includes(v.variant)).map(v => v.variant);
    return { complete, counts, union, common, pending, missed,
      spread: complete ? Math.max(...counts) - Math.min(...counts) : null };
  });
  return { reviews, compact, verified, arms, transfer: transfer() };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, arg, model] = process.argv.slice(2);
  if (mode === '--discover') await collect(arg, model, false, projects, gridPrompt);
  else if (mode === '--compact') await collect(arg, model, false, projects.slice(0, 1), compactPrompt);
  else if (mode === '--inputs') {
    const rows = probes(discovery(), discovery(undefined, true)).flat().filter(Boolean);
    console.log(JSON.stringify([...gridInputs(), ...rows.map(row => row.slice(0, 4))]));
  } else {
    assert.ok(!mode || (mode === '--verify' && arg && model));
    console.log(JSON.stringify(replay(arg, model), null, 2));
  }
}
