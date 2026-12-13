import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { collect } from './cross-language.mjs';
import { parseReport } from './report-parse.mjs';
import { analyzeBlind } from './portable-panel.mjs';
import { hash } from '../skills/brooks-test/scripts/portable-probes.mjs';
import { scoreFindings } from '../skills/brooks-health/scripts/score-dashboard.mjs';
import { domain, evidence, reconcile } from '../skills/brooks-test/scripts/obligation-evidence.mjs';
import { contrast, typed } from './alias-panel.mjs';
import { rotationPrompt } from './rotation-panel.mjs';

export function control(p) {
  if (p.entry === 'StrToBool') return contrast(p);
  if (p.entry === 'parseBoolean') return typed(p, contrast);
  const format = p.entry === 'ForAttempt'
    ? '[[minNs,maxNs,factor,attempt],originalNs,changedNs], all numbers in JSON with durations in nanoseconds, Jitter false.'
    : '[[text],originalParts,changedParts] or [[text,separators],originalParts,changedParts], where parts and separators are arrays of strings.';
  return rotationPrompt(p) + ' In each T5 Symptom include a direct witness as one inline JSON code span ' + format +
    ' Check defaults, boundaries, repeated transitions and combinations. Verify every wrapper test before retaining any gap.';
}

export function stable(p) {
  return control(p) +
    ' Before scoring, group by the externally visible promise and the assertion that would enforce it.' +
    ' Build a table of source decision, correct outcome, broken outcome and repair. Preserve every supported example.' +
    ' If one parameterized regression test enforces the same rule for several examples, report one finding and include each example as a separate inline JSON span in its Symptom.' +
    ' Keep different decisions, consequences or repairs separate even on one line. Do not merge unrelated checks just because they could share a test function.' +
    ' Recheck each candidate for a missing example or an existing refutation. Recompute the balanced score after grouping.';
}

function load(name, pin) {
  const raw = readFileSync(new URL('../evals/codex/' + name + '.json', import.meta.url));
  assert.equal(hash(raw), pin);
  return JSON.parse(raw);
}

const projects = load('obligation-projects', 'eff8e00eb2db107388440fc9068917957cd71e63b7f096d20091b098a5a55c43');
const { tables, seeds } = load('alias-observations', '28933cca157e72b7467bc7fa9072e82f20aa5c55a7edbc52dc17dddd678c8563');

export function compare(rounds, inventory, summary) {
  const scores = rounds.map(({ findings, hits }, i) => {
    const { groups, conflicts, pending, missing } = reconcile(findings, inventory);
    const raw = summary.scores[i].computed;
    const retained = [...pending, ...groups];
    // Sensitivity experiment only. Unknowns retain their original deductions.
    // A hypothetical warning per missing duty is never a shipped score.
    const supplemented = [...retained, ...missing.map(() => ({ severity: 'warning' }))];
    return { raw, grouped: raw === null ? null : scoreFindings(retained).score,
      supplemented: raw === null ? null : scoreFindings(supplemented).score,
      groups, conflicts, missing, pending: pending.map(f => f.finding), hits };
  });
  const spread = field => {
    const values = scores.map(s => s[field]);
    return values.includes(null) ? null : Math.max(...values) - Math.min(...values);
  };
  return { scores, spreads: [spread('raw'), spread('grouped'), spread('supplemented')],
    union: [...new Set(rounds.flatMap(r => r.hits))].sort((a, b) => a - b) };
}

// A smaller score range cannot compensate for a missed regression.
// Compare IDs within one execution matrix, never counts across panels.
export function assess(arm, reference) {
  const lost = reference.union.filter(id => !arm.union.includes(id));
  const gained = arm.union.filter(id => !reference.union.includes(id));
  const spread = arm.spreads[1];
  return { lost, gained, withinTarget: spread !== null && spread <= 5,
    preservesHits: lost.length === 0 };
}

export function evaluate({ parent, dirs = [], data, expanded = false } = {}) {
  const frozen = !data;
  data ??= [
    load('obligation-control', 'c05ebb044a56f4114a38529c826aa90f3dcb000603517f75d0c34212b1d25e10'),
    load('obligation-stable', 'f85bd3725652b94e929a1b3ee96482991853b8295ad25807c38a173b630526aa'),
  ];
  if (expanded && frozen) data.push(load('obligation-guide', 'aad7fba92645fd47d295b04592a781b986197f56b6f84a59fc5cbc4d7336ccf4'));
  assert.equal(data.length, expanded ? 3 : 2);
  assert.ok(data.every(d => d.model === data[0].model));
  assert.equal(new Set(data.flatMap(d => d.runs.map(r => r.trace_sha256))).size, data.length * 12);
  const summaries = data.map((d, i) => analyzeBlind(projects, d, dirs[i], [control, stable, control][i],
    { retainIncomplete: true }));
  if (dirs.length && frozen) data.forEach((d, i) => d.runs.forEach(r => {
    const events = readFileSync(dirs[i] + '/' + r.index + '-' + r.round + '/events.jsonl', 'utf8');
    const revised = events.trim().split('\n').map(line => JSON.parse(line)).some(e =>
      e.item?.type === 'command_execution' && e.item.aggregated_output?.includes('During discovery keep every distinguishing example'));
    assert.equal(revised, i === 2, 'Unexpected guide');
  }));
  const reports = projects.map((_, i) => data.flatMap(d => d.runs.filter(r => r.index === i)
    .map(r => parseReport(r.answer, { mode: 'test' }))));
  // Re-evaluate the two prior outliers on the same evidence, outside both
  // fresh arms. Their historical array positions differ from this panel.
  const previous = [
    load('alias-contrast', '75502b051b4e6588ec9a57abfb6728c973310317ae985424f457aaf473f37944'),
    load('alias-typed-contrast', 'd90921b6a99ed3d3a3261a124bf4248fbc270197c61fdf7d2564aa4589f47a6e'),
  ].map((archive, i) => {
    const runs = archive.runs.filter(r => r.index === 1 - i).map(r => ({ ...r, index: 0 }));
    reports[i].push(...runs.map(r => parseReport(r.answer, { mode: 'test' })));
    return analyzeBlind([projects[i]], { ...archive, runs }, undefined, control)[0];
  });
  const inputs = projects.map((p, i) => domain(p, reports[i], tables, expanded));
  const matrices = parent ? JSON.parse(execFileSync(process.env.BROOKS_PYTHON || 'python3',
    ['-B', fileURLToPath(new URL('./run-obligations.py', import.meta.url))], {
      input: JSON.stringify({ parent, seed: seeds[0], inputs, expanded }), stdio: ['pipe', 'pipe', 'inherit'], timeout: 240000,
    })) : expanded ? load('obligation-expanded', '6673c48659473b8966ece3b3ac3b72450f606ec5512f470ca2fd09a59da3a924') : load('obligation-observations', '269712ff5bb66e1ad6aeca72c5c773850cfd8e84e37cdec1598c73177fc00c5b');
  assert.equal(matrices.length, projects.length);
  const results = projects.map((p, i) => {
    const m = evidence(p, reports[i], tables, matrices[i], expanded);
    const arms = summaries.map((s, j) => compare(m.rounds.slice(j * 3, j * 3 + 3), m.inventory, s[i]));
    const historical = i < previous.length ? compare(m.rounds.slice(data.length * 3), m.inventory, previous[i]) : undefined;
    const comparisons = arms.map(arm => ({
      ...assess(arm, arms[0]), recheck: m.review.filter(item => !arm.union.includes(item.id)),
    }));
    return { entry: p.entry, comparisons, historical, summaries: summaries.map(s => s[i]), arms, ...m };
  });
  return { matrices, results };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const expanded = args[0] === '--expanded';
  if (expanded) args.shift();
  const [mode, arg, option, model, extra] = args;
  if (mode === '--discover') {
    assert.ok(['control', 'stable'].includes(option));
    await collect(arg, model, false, projects, option === 'control' ? control : stable);
  } else if (mode === '--execute') {
    assert.ok(arg && !!option === !!model);
    if (option) assert.equal(Boolean(extra), expanded);
    const dirs = option ? args.slice(2) : [];
    const data = option ? dirs.map(dir => JSON.parse(readFileSync(dir + '/reports.json'))) : undefined;
    const result = evaluate({ parent: arg, dirs, data, expanded });
    console.log(JSON.stringify(option ? result : result.matrices, null, 2));
  } else {
    assert.ok(!mode || (mode === '--verify' && args.length === (expanded ? 4 : 3)));
    console.log(JSON.stringify(evaluate({ expanded, dirs: mode ? args.slice(1) : [] }).results, null, 2));
  }
}
