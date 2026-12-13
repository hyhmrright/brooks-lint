import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { candidates, group } from '../skills/brooks-test/scripts/group-reviews.mjs';
import { scopeHash, reconcile } from '../skills/brooks-test/scripts/review-ledger.mjs';
import { compare, assess, replay } from './transfer-reviews.mjs';

const sha = n => n.toString(16).padStart(64, '0');
const scope = { source: sha(10), tests: sha(11), preset: 'balanced' };
const finding = evidence => ({ evidence, riskCode: 'T5', severity: 'warning' });
const input = { scope, rounds: ['stale state after reset', 'reset retains prior state', 'initial state wrong']
  .map((s, i) => ({ trace: sha(i), scopeHash: scopeHash(scope), findings: [finding(s)] })) };
const { items, batch } = candidates(input);
const votes = () => [3, 4, 5].map(n => ({ trace: sha(n), batch,
  groups: [[0, 1], [2]].map(indices => ({ ids: indices.map(i => items[i].id), uncertain: false,
    reason: indices.length === 2 ? 'same reset call and stale value' : 'separate constructor' })) }));

test('Unanimous semantic membership joins paraphrases and preserves independent controls', () => {
  const ballots = votes();
  ballots[1].groups[0].ids.reverse();
  const result = group(input, ballots);
  assert.deepEqual(assess(result, [['reset'], ['reset'], ['init']]),
    { findings: 3, pending: 0, supported: 1, extra: 0, missed: 0 });
  assert.equal(reconcile(result).queue.length, 2);
  assert.equal(reconcile(result).score, null);
});

test('Overlapping votes cannot chain distinct obligations or yield a final score', () => {
  const ballots = votes();
  const [left, right] = ballots[0].groups;
  right.ids.push(left.ids.pop());
  const result = group(input, ballots);
  assert.equal(result.groupingPending.length, 3);
  const { queue } = reconcile(result);
  assert.equal(queue.length, 3);
  result.checks = [6, 7, 8].map(n => ({ scopeHash: scopeHash(scope), trace: sha(n),
    rows: queue.map(({ key, revision }) => ({ key, revision, status: 'warning', evidence: 'observed' })) }));
  assert.equal(reconcile(result).score, null);
  assert.equal(reconcile(result).observedRange, null);
  result.checks[0].trace = ballots[1].trace;
  assert.throws(() => reconcile(result), /repeated trace/);
});

test('Ambiguity, stale inputs, missing members and reused partitions fail closed', () => {
  const ballots = votes();
  ballots[0].groups[0].uncertain = true;
  assert.equal(group(input, ballots).groupingPending.length, 2);
  for (const change of [
    b => b.groups.pop(),
    b => b.groups[1].ids.push(items[0].id),
    b => b.groups[1].ids.push(sha(90)),
    b => { b.trace = sha(1); },
    b => { b.trace = sha(4); },
    b => { b.batch = sha(77); },
  ]) {
    const bad = votes();
    change(bad[0]);
    assert.throws(() => group(input, bad));
  }
  const revised = structuredClone(input);
  revised.rounds[0].findings[0].evidence += ' changed';
  assert.throws(() => group(revised, ballots), /Stale/);
});

test('Zero scores preserve the actual gaps and deductions across all presets', () => {
  for (const [preset, weight] of [['balanced', 5], ['strict', 8], ['legacy-friendly', 3]]) {
    const scoped = { ...scope, preset };
    const rounds = [35, 36, 41].map((n, i) => ({ trace: sha(i), scopeHash: scopeHash(scoped),
      findings: Array.from({ length: n }, (_, j) => ({ ...finding('e'), claims: [{ obligation: String(j), evidence: 'e' }] })) }));
    const initial = reconcile({ scope: scoped, rounds });
    assert.deepEqual(initial.raw, [0, 0, 0]);
    assert.equal(initial.saturation.spread, weight * 6);
    const checks = [4, 5, 6].map(n => ({ trace: sha(n), scopeHash: initial.scopeHash,
      rows: initial.queue.map(({ key, revision }) => ({ key, revision, status: 'warning', evidence: 'e' })) }));
    const result = reconcile({ scope: scoped, rounds, checks });
    assert.equal(result.score, 0);
    assert.deepEqual(result.saturation.final, { deduction: weight * 41, beyondFloor: weight * 41 - 100 });
    checks[1].rows[0].status = 'dismissed';
    const disputed = reconcile({ scope: scoped, rounds, checks });
    assert.equal(disputed.score, null);
    assert.deepEqual(disputed.observedRange, [0, 0]);
    assert.deepEqual(disputed.saturation.deductionRange, [weight * 40, weight * 41]);
    if (preset === 'balanced') {
      const comparison = compare(rounds, rounds.map(r => r.findings.map(f => f.claims[0].obligation)));
      assert.equal(comparison.pairs[2].gap, 0);
      assert.equal(comparison.pairs[2].deductionGap, 30);
    }
  }
});

test('Discovery overlap retains singletons and distinguishes missing evidence from perfect agreement', () => {
  const result = reconcile(group(input, votes()));
  assert.equal(result.discovery.meanOverlap, 1 / 3);
  assert.equal(result.discovery.singletons.length, 1);
  assert.deepEqual(result.discovery.unanimous, []);
  const disputed = votes();
  disputed[0].groups[0].uncertain = true;
  assert.equal(reconcile(group(input, disputed)).discovery, null);
  const empty = input.rounds.map(r => ({ ...r, findings: [] }));
  assert.equal(reconcile({ scope, rounds: empty }).discovery.meanOverlap, null);
});

test('Mixed risks and changed review scope cannot share a group', () => {
  const mixed = structuredClone(input);
  mixed.rounds[0].findings[0].riskCode = 'T3';
  const changed = candidates(mixed);
  const partitions = votes().map(v => ({ ...v, batch: changed.batch }));
  for (const v of partitions) v.groups[0].ids[0] = changed.items[0].id;
  assert.throws(() => group(mixed, partitions), /Mixed risks/);
  assert.throws(() => candidates({ ...input, scope: { ...scope, preset: 'strict' } }), /Invalid discovery/);
});

test('A challenged group keeps unanimous subgroups without clearing the outer dispute', () => {
  const ballots = votes();
  for (const b of ballots) b.groups[0].ids.push(...b.groups.pop().ids);
  const result = group(input, [...ballots, { ...votes()[0], trace: sha(9) }], true);
  const history = reconcile(result);
  assert.equal(history.ledger.length, 2);
  assert.equal(history.groupingPending.length, 3);
  assert.equal(history.score, null);
});

test('Archived cross-language discovery and blinded grouping reproduce the measured tradeoff', () => {
  const [base, revised, votes, challenge, labels] = ['base', 'new', 'partitions', 'challenge', 'reference']
    .map(name => JSON.parse(readFileSync(new URL('../evals/codex/transfer-' + name + '.json', import.meta.url))));
  const rows = replay([base, revised], votes, challenge, labels);
  for (const row of rows) assert.deepEqual(row.pooled.map(p => p.pairs), [15, 45, 10]);
  const sum = fn => rows.reduce((n, r) => n + fn(r), 0);
  assert.equal(sum(r => r.groups.findings), 189);
  assert.equal(sum(r => r.groups.extra), 2);
  assert.equal(sum(r => r.whole.supported), 188);
  assert.equal(sum(r => r.challenged.extra), 0);
  assert.equal(sum(r => r.challenged.supported), 229);
  assert.equal(sum(r => r.challenged.missed), 95);
  assert.equal(sum(r => r.challenged.pending), 76);
  assert.equal(sum(r => r.base.corrections.length + r.revised.corrections.length), 8);
  const gap = key => sum(r => r[key].pairs.reduce((n, p) => n + p.gap, 0));
  assert.equal(gap('base'), 112);
  assert.equal(gap('revised'), 128);
  challenge.runs[0].prompt_sha256 = sha(99);
  assert.throws(() => replay([base, revised], votes, challenge, labels));
});
