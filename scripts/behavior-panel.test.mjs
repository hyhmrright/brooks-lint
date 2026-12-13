import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { extract } from './ast-panel.mjs';
import { inventory, coverage, revisit } from '../skills/brooks-test/scripts/behavior-inventory.mjs';
import { completion, planFor, evaluate, summarize } from './behavior-panel.mjs';
import { normalizedComparison } from './normalized-score.mjs';

const files = [
  { path: 'z.py', content: 'def debit(x):\n    if x: return x\n    raise ValueError()' },
  { path: 'a.py', content: 'def load(rows):\n    for row in rows: yield row' },
];
const plan = inventory(extract(files));

test('Source-only plans are deterministic across file permutations and preserve alternatives', () => {
  assert.deepEqual(inventory(extract([...files].reverse())), plan);
  assert.equal(plan.rows[0].kind, 'iterate');
  assert.equal(plan.rows.find(row => row.kind === 'If').probe, 'true vs false');
  assert.ok(plan.rows.some(row => row.kind === 'Raise'));
  assert.notEqual(planFor(files[0]).digest, planFor({ ...files[0], content: '\n' + files[0].content }).digest);
  const maps = extract(files);
  assert.throws(() => inventory([...maps, maps[0]]), /repeated/);
  assert.throws(() => inventory(extract([{ path: 'empty.py', content: '# no control flow' }])), /No reviewable/);
  assert.throws(() => inventory([{ ...maps[0], sites: [{ ...maps[0].sites[0], kind: 'invented' }] }]));
});

test('Missing, unknown and stale dispositions cannot claim full coverage', () => {
  const header = 'Inventory ' + plan.digest;
  const lines = plan.rows.map((_, i) => 'B' + (i + 1) + ' protected test.py:12');
  const complete = [header, ...lines].join('\n');
  assert.deepEqual(coverage(plan, complete).remaining, []);
  const partial = header + '\nB1 unknown dynamic dispatch\nB2 gap omitted result';
  assert.equal(coverage(plan, partial).remaining.length, plan.rows.length - 1);
  for (const bad of [complete + '\n' + lines[0], complete + '\nB999 internal absent',
    complete.replace(plan.digest, 'old'), lines.join('\n')]) {
    assert.equal(completion(plan, bad).invalid, true);
  }
  assert.throws(() => coverage({ ...plan, rows: plan.rows.slice(1) }, complete), /Inventory changed/);
});

test('A normalized index preserves floor differences without altering canonical scores', () => {
  const round = n => ({ inventoryDigest: plan.digest, findings: Array.from({ length: n }, () => ({ severity: 'warning' })) });
  for (const preset of ['balanced', 'strict', 'legacy-friendly']) {
    const { scores } = normalizedComparison([0, plan.rows.length, 40, 60].map(round), plan, preset);
    assert.equal(scores[0].normalized, 100);
    assert.equal(scores[1].normalized, 50);
    assert.deepEqual(scores.slice(2).map(s => s.score), [0, 0]);
    assert.ok(scores[2].normalized > scores[3].normalized);
  }
  assert.throws(() => normalizedComparison([round(1), { ...round(2), inventoryDigest: 'old' }], plan));
  assert.throws(() => normalizedComparison([round(1), round(2)], { ...plan, rows: [...plan.rows, plan.rows[0]] }));
});

test('Revisit disputed, unknown and missing rows with the exact original evidence', () => {
  const line = 'Inventory ' + plan.digest + '\nB1 gap lost error\nB2 protected a:12\nB3 unknown missing helper';
  const result = revisit(plan, [line, line.replace('gap lost error', 'internal hidden step')]);
  assert.equal(result.agreed, 1);
  assert.equal(result.queue.length, plan.rows.length - 1);
  assert.equal(result.queue[0].observations[0].evidence, 'lost error');
  assert.throws(() => revisit(plan, [line, line]));
});

test('Increasing the denominator alone can improve the index without improving tests', () => {
  const larger = inventory(extract([...files, { path: 'extra.py', content: 'def f(): return 0' }]));
  const unchanged = p => normalizedComparison([1, 2].map(() => ({
    inventoryDigest: p.digest, findings: [{ severity: 'warning' }],
  })), p).scores[0];
  assert.ok(unchanged(larger).normalized > unchanged(plan).normalized);
  assert.equal(unchanged(larger).score, unchanged(plan).score);
});

test('Frozen source digests match the declared implementation for each project', () => {
  const read = key => JSON.parse(readFileSync(new URL('../evals/codex/behavior-' + key + '.json', import.meta.url)));
  const projects = read('projects');
  const plans = read('plans');
  assert.deepEqual(plans.map(p => p.rows.length), [16, 27, 47, 25]);
  for (const [i, p] of plans.entries()) {
    assert.deepEqual(p.sources, [Object.entries(projects[i].files)[0]]);
    assert.equal(coverage(p, 'Inventory ' + p.digest).remaining.length, p.rows.length);
  }
  assert.ok(plans[1].rows.some(r => r.kind === 'default'));
});

test('Independent panel retains the exact-match regression alongside lower score gaps', () => {
  const rows = evaluate();
  const { baseline, inventory: guided, grouping, checks } = summarize(rows);
  assert.deepEqual([baseline.pairs, baseline.exact, baseline.gap], [12, 2, 6]);
  assert.deepEqual([guided.pairs, guided.exact, guided.gap], [12, 1, 4.5]);
  assert.ok(guided.overlap > baseline.overlap);
  assert.deepEqual(checks, { agreed: 64, expected: 345, recorded: 345, pending: 8, invalid: 0 });
  assert.deepEqual(grouping, { findings: 160, supported: 207, extra: 0, missed: 67, pending: 56 });
  assert.equal(guided.normalizedGap.toFixed(2), '1.77');
  assert.equal(baseline.normalizedGap.toFixed(2), '2.56');
  assert.ok(rows.every(r => r.base.scores.every(s => s > 0) && r.revised.scores.every(s => s > 0)));
});

test('Recorded execution distinguishes three missed changes from a caught control', () => {
  const probes = JSON.parse(readFileSync(new URL('../evals/codex/behavior-probes.json', import.meta.url)));
  assert.deepEqual(probes.map(p => p.name), ['interior', 'lower', 'digit', 'control']);
  assert.equal(new Set(probes.map(p => p.mutation)).size, probes.length);
  for (const p of probes) {
    assert.equal(p.baseline.passes, true);
    assert.notEqual(p.baseline.output, p.changed.output);
    assert.equal(p.changed.passes, p.name !== 'control');
  }
});
