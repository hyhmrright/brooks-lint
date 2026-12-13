import assert from 'node:assert/strict';
import { test } from 'node:test';
import { controls, progression, verify } from './witness-history.mjs';
import { evaluate, replay } from './retention-panel.mjs';
import { examples } from '../skills/brooks-test/scripts/obligation-evidence.mjs';

const project = { repo: 'owner/repo', commit: 'snapshot', entry: 'fn' };
const record = { ...project, args: [1], group: 'a', change: 'edit', original: true, changed: false };
const row = { group: 'a', change: 'edit', failures: 0, delta: { 1: false } };
const matrix = { inputs: [[2], [1]], baseline: [true, true], rows: [{ ...row, change: 'other' }, row] };

test('history matches by scope, change, inputs and both outcomes across reordering', () => {
  const status = (r, m = matrix) => verify(project, [r], m).checks[0].status;
  assert.equal(status(record), 'reproduced');
  for (const field of ['repo', 'commit', 'entry']) assert.equal(status({ ...record, [field]: 'other' }), 'scope drift');
  for (const field of ['group', 'change', 'args']) assert.equal(status({ ...record, [field]: 'absent' }), 'missing');
  assert.equal(status({ ...record, original: false }), 'baseline drift');
  assert.equal(status({ ...record, changed: true }), 'outcome drift');
  assert.equal(status(record, { ...matrix, rows: [{ ...row, delta: {} }] }), 'outcome drift');
  assert.equal(status(record, { ...matrix, rows: [{ ...row, failures: 1 }] }), 'blocked');
  assert.throws(() => status(record, { ...matrix, rows: [row, row] }));
  assert.throws(() => status(record, { ...matrix, inputs: [[1], [1]] }));
});

test('prior and current hits stay separate and a strengthened suite retires the edit', () => {
  const archive = verify(project, [record], matrix).checks;
  const rounds = [{ hits: [0] }, { hits: [] }];
  const track = progression(project, matrix, rounds, archive);
  assert.deepEqual(track.missingFromDiscovery, [1]);
  assert.deepEqual(track.steps[1].carried, [1, 0]);
  assert.deepEqual(rounds[1].hits, []);
  const blocked = { ...matrix, rows: [{ ...row, failures: 1 }] };
  assert.equal(progression(project, blocked, [], archive).retained.length, 0);
  assert.deepEqual(controls(project, blocked), { edits: 1, attempts: 1, accepted: 0 });
});

test('old witnesses reproduce individually including own symbol absence', () => {
  const { results } = replay();
  assert.deepEqual(results.map(r => [r.edits, r.retained, r.witnesses, r.exceptions.length]),
    [[20, 20, 62, 0], [13, 13, 23, 0], [6, 6, 7, 0], [4, 4, 4, 0]]);
});

test('typed examples reject unsafe placement, malformed boundaries and ambiguous zeros', () => {
  const parse = (entry, span) => examples(entry, { riskCode: 'T5', symptom: '`' + span + '`' })[0];
  assert.ok(parse('symbolObject', '[["rooted",false,null,"inherited"],false,true]'));
  assert.equal(parse('symbolObject', '[["plain",true,null,"inherited"],false,true]'), null);
  assert.equal(parse('symbolObject', '[["foreign",true,null,"inherited"],false,true]'), null);
  assert.ok(parse('roundTo', '[[-0.1,0,"towardZero"],0,"-0"]'));
  assert.equal(parse('roundTo', '[[-0,0,"up"],0,1]'), null);
  assert.equal(parse('roundTo', '[[0,7,"up"],0,1]'), null);
  assert.equal(parse('ApproxEqual', '[[0,1,0,1e999],false,true]'), null);
});

test('blind scores remain separate from replays and report-informed edits', () => {
  const { results } = evaluate();
  assert.deepEqual(results.map(r => [r.hits.length, r.open.length, r.raw, r.combined, r.withinTarget]), [
    [8, 15, 21, 5, true], [7, 7, 0, 5, true], [2, 7, 25, 20, false],
  ]);
  assert.deepEqual(results.map(r => r.controls.attempts), [4, 60, 105]);
  for (const r of results) {
    assert.equal(r.controls.accepted, 0);
    assert.equal(r.quality.wrongBaseline, 0);
    assert.equal(r.arithmeticErrors, 0);
    assert.deepEqual(r.track.unavailable, []);
  }
  assert.deepEqual(results[0].comparison.lost, [9]);
  assert.deepEqual(results[0].track.missingFromDiscovery, [9]);
  assert.ok(results[0].track.retained.includes(9));
  assert.equal(results[1].quality.blockedOnly, 5);
  assert.equal(results[1].track.steps[2].carried.length, 1);
  const follow = results[2].followUp;
  assert.deepEqual(follow.rounds.map(r => r.deduction), [105, 95, 105]);
  assert.equal(follow.combined, 5);
  assert.equal(follow.deductionSpread, 10);
  assert.equal(follow.atFloor, true);
  assert.equal(follow.withinTarget, false);
});

test('Defu distinguishes absence, inherited falsy iterators and inherited module tags', () => {
  const [m] = evaluate().matrices;
  function check(args, group, expected) {
    const k = m.inputs.findIndex(v => JSON.stringify(v) === JSON.stringify(args));
    assert.equal(m.baseline[k], expected);
    assert.ok(m.rows.some(r => r.group === group && !r.failures && r.delta[k] === !expected));
  }
  check(['rooted', false, null, 'inherited'], 'iterator inheritance', false);
  check(['rooted', null, 'Module', 'inherited'], 'module exception', true);
  check(['foreign', null, null, 'own'], 'prototype depth', true);
});
