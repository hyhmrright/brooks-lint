import test from 'node:test';
import assert from 'node:assert/strict';
import { contradictsBaseline } from './verified-text-panel.mjs';
import { expanded, bind } from './inventory-match.mjs';
import { duties } from './inventory-design.mjs';
import { adjudicate, compare } from './inventory-contracts.mjs';
import { panel, retain } from './inventory-panel.mjs';

test('source decisions include each literal member once and collapse alternate edits', () => {
  assert.deepEqual(duties('chars = "!!."\nreturn value.slice(0, -1)', 0),
    ['1:character "!"', '1:character "."', '2:suffix length']);
});

test('only scoped survivors with a fixed contract witness can be supported', () => {
  const row = { group: 'punctuation', change: 'delete', failures: 0, delta: { 0: '', 1: '' } };
  const matrix = { inputs: [['!'], ['.']], baseline: ['!', '.'], budget: 1, rows: [row] };
  assert.equal(adjudicate(1, matrix)[0].reason, null);
  matrix.budget++;
  assert.equal(adjudicate(1, matrix)[0].position, 1);
  assert.equal(adjudicate(2, matrix)[0].reason, null);
  const changed = structuredClone(matrix);
  changed.rows[0].delta[1] = '.';
  assert.throws(() => retain(matrix, changed), assert.AssertionError);
  row.failures++;
  assert.deepEqual(adjudicate(1, matrix), []);
});

test('a high score or unscored observations cannot substitute for a repeated diagnosis', () => {
  const decisions = [{ change: 'a', reason: 'contract' }];
  const arm = { accepted: true, evidence: { rounds: [1, 2, 3].map(() => ({ verified: ['a'] })) },
    observations: [1, 2, 3].map(() => ({ observed: ['a'] })), observationConflicts: [],
    blocked: [0, 0, 0], scores: { unresolved: [0, 0, 0] } };
  assert.equal(compare(decisions, arm).accepted, true);
  arm.evidence.rounds[1].verified = [];
  const result = compare(decisions, arm);
  assert.deepEqual(result.stableObserved, ['a']);
  assert.deepEqual(result.stableScored, []);
  assert.equal(result.accepted, false);
  arm.evidence.rounds[1].verified = ['a'];
  assert.equal(compare([...decisions, { change: 'b', reason: null }], arm).accepted, false);
});

test('an incorrect baseline is visible even when the edit falls outside the catalogue', () => {
  const matrix = { inputs: [['!a']], baseline: ['a'] };
  const row = [12, ['!a'], '_a', '!a', 'pattern', 'new'];
  assert.equal(contradictsBaseline(matrix, row), true);
  row[2] = 'a';
  assert.equal(contradictsBaseline(matrix, row), false);
  assert.equal(contradictsBaseline(matrix, [12, ['!a'], 'pattern', 'new', 'a', '!a']), false);
});

test('all arms use the same contract witnesses without overwriting history', () => {
  const { results } = panel();
  assert.deepEqual(results.map(p => p.groups.length), [21, 10, 4]);
  assert.deepEqual(results.map(p => p.arms[2].supported.length), [10, 4, 0]);
  assert.deepEqual(results.map(p => p.arms[2].pending.length), [0, 1, 2]);
  assert.deepEqual(results.map(p => p.arms.map(a =>
    a.supported.filter(c => a.expandedHits.every(h => h.includes(c))).length)),
    [[0, 0, 9], [1, 4, 4], [0, 0, 0]]);
  assert.deepEqual(results[1].arms[2].baselineConflicts.map(r => r.length), [0, 2, 0]);
  for (const { arms, timeline } of results) {
    assert.equal(timeline.length, 9);
    assert.deepEqual(timeline[8].firstSeen, timeline[5].firstSeen);
    for (const arm of arms) {
      arm.rounds.forEach((r, i) => {
        for (const change of [...r.scored, ...r.pendingScored]) assert.ok(arm.expandedHits[i].includes(change));
      });
      assert.equal(arm.accepted, false);
      assert.equal(arm.rounds.length, 3);
      assert.deepEqual(arm.supported, arms[0].supported);
    }
  }
});

test('rebind a class member only with matching baseline, edit and measured output', () => {
  const matrix = panel().matrices[1];
  const row = [12, ['_'], '_', '', '_', ''];
  const json = JSON.stringify(row);
  assert.deepEqual(expanded(1, '`` ' + json + ' `` and `' + json + '`.'), [row, row]);
  assert.equal(bind(matrix, row).status, 'verified');
  for (const invalid of [[12, ['_'], '_', '', '.', ''], [12, ['_'], 'bad', '', '_', ''],
    [12, ['_'], '_', 'bad', '_', ''], [12, ['_'], '_', '', '_', 'x']]) {
    assert.notEqual(bind(matrix, invalid).status, 'verified');
  }
});
