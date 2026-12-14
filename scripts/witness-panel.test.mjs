import assert from 'node:assert/strict';
import test from 'node:test';
import { observations, panel } from './witness-panel.mjs';
import { inventory, assess, compare } from './witness-ledger.mjs';

const plan = inventory(2, observations[2]);
const finding = (symptom, severity = 'warning') => ({riskCode:'T5', symptom, severity});
const high = finding('`[15,[4,1,3],3]`');
const equal = finding('`[15,[0,1,1],1]`');

test('Identical corrective sets merge different outputs but overlapping sets stay separate', () => {
  assert.notEqual(observations[2][0].example, observations[2][1].example);
  assert.deepEqual(plan.groups, [[0,1],[2]]);
  assert.deepEqual(plan.repair, [90,100,100]);
  assert.deepEqual(plan.controls, [3]);
  assert.deepEqual(plan.unchanged, [4]);
  assert.deepEqual(inventory(1, observations[1]).groups, [[0],[1],[3,4]]);
  const bad = structuredClone(observations[2]);
  bad[0].delta.push(-1);
  assert.throws(() => inventory(2,bad));
});

test('No credit for wrong expectations, caught controls, line drift or invalid inputs', () => {
  for (const [s,status] of [
    ['[15,[4,1,3],4]', 'wrong'], ['[15,[0,1,3],1]', 'caught only'],
    ['[14,[4,1,3],3]', 'unmatched'], ['[15,[11,1,3],3]', 'outside'], ['[15,]', 'invalid'],
  ]) assert.deepEqual(plan.probe(s), {status});
});

test('Cumulative hits preserve earlier evidence without concealing lost stable hits', () => {
  const full = assess(plan, Array(3).fill([high,equal]));
  const intermittent = assess(plan, [[high],[equal],[]]);
  assert.deepEqual(intermittent.rounds.map(r => r.union), [[0,1],[0,1,2],[0,1,2]]);
  assert.equal(compare(plan,full,full,false).accepted, true);
  assert.equal(compare(plan,full,full,true).accepted, false);
  assert.equal(compare(plan,full,intermittent,false).accepted, false);
  assert.deepEqual(compare(plan,full,intermittent,false).stableLost, [0,1,2]);
});

test('Pending identities expose equal scores, mixed claims and critical findings stay active', () => {
  const result = assess(plan, [[finding(high.symptom + ' `[15,]`')],[finding('other')],[finding(high.symptom,'critical')]]);
  assert.deepEqual(result.collisions, [[1,2]]);
  assert.deepEqual(result.rounds.map(r => r.adjusted), [85,85,75]);
  assert.equal(result.same, false);
});

test('Frozen cross-language decisions stay separate from exploratory repairs', () => {
  const projects = panel();
  assert.deepEqual(projects.map(p => p.accepted), [false,false,false]);
  assert.deepEqual(projects.map(p => p.guided.spread), [6,10,25]);
  assert.deepEqual(projects.map(p => p.lost), [[],[],[]]);
  assert.deepEqual(projects.map(p => p.stableLost), [[0,1],[],[]]);
  assert.deepEqual(projects.map(p => p.absent), [[],[3,4],[]]);
  assert.deepEqual(projects[0].guided.rounds[1].retained, [0,1]);
  assert.equal(projects[2].blind.collisions.length, 3);
  assert.equal(projects[2].plan.minimum.length, 1);
  for (const p of projects) {
    assert.ok(p.followup.plan.groups.length > p.plan.groups.length);
    assert.equal(p.followup.arms[1].spread, 0);
    assert.ok(p.followup.arms[1].rounds.some(r => r.multiple));
  }
});
