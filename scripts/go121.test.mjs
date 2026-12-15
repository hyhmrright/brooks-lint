import test from 'node:test';
import assert from 'node:assert/strict';
import { sensitivity, panel } from './go121.mjs';
import { goPlan, observations } from './rounds119.mjs';

const plan = goPlan(observations);
const witness = {riskCode:'T5', severity:'warning',
  symptom:'`' + JSON.stringify(plan.witnesses[0].example) + '`'};

test('A late discovery can hide direct losses when only one ordering is checked', () => {
  const results = sensitivity(plan, [[], [], [witness]]);
  assert.equal(new Set(results.map(r => r.order.join())).size, 6);
  assert.deepEqual(results[0].missing, [0,0,0]);
  assert.deepEqual(results.at(-1).missing, [0,1,1]);
  assert.deepEqual(results.at(-1).scores, [95,95,95]);
  assert.ok(results.every(r => r.finalClasses.length === 1 && !r.invalidated.some(Boolean)));
});

test('An unresolved round has no cumulative spread in any order', () => {
  const pending = {...witness, symptom:'unverified'};
  assert.ok(sensitivity(plan, [[pending],[witness],[witness]]).every(r => r.spread === null));
});

test('Stable direct subsets cannot erase historical misses or settle pending scores', () => {
  const results = panel();
  assert.deepEqual(results.map(r => r.candidate.rawSpread), [10,9,10]);
  assert.ok(results.every(r => !r.passed && !r.complete));
  const image = results[2];
  assert.equal(image.candidate.stable.length, 2);
  assert.equal(image.historicalLosses.length, 2);
  assert.ok(image.candidate.orders.every(o => !o.missing.some(Boolean) && o.spread === null));
});
