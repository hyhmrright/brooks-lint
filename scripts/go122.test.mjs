import test from 'node:test';
import assert from 'node:assert/strict';
import { bind, inventory, migrate, panel } from './go122.mjs';
import { evidenceScore } from './evidence-score.mjs';

test('Equivalent masks share a class, while split operators and wrong outputs do not verify', () => {
  const plan = inventory(2);
  const check = (edit,z=0) => plan.verify(JSON.stringify([61,'int64(y)',edit,[64,1],1,z]));
  const inside = check('int64(y&^1)');
  const outside = check('(int64(y)&^1)');
  assert.equal(inside.status,'verified');
  assert.equal(outside.status,'verified');
  assert.equal(inside.id,outside.id);
  assert.notEqual(inside.edit,outside.edit);
  assert.equal(check('int64(y & ^1)').status,'unknown');
  assert.equal(check('int64(y&^1)',2).status,'wrong changed');
});

test('Abbreviated outputs must match a replay of the preceding verified edit', () => {
  const plan = inventory(0);
  const edit = '`[11,"math.Round","math.RoundToEven",[2.5,0],[3,false],[2,false]]`';
  const pair = ' [-2.5,0] changes from `[-3,false]` to `[-2,false]`';
  const score = symptom => evidenceScore(plan,[bind(plan,0,{riskCode:'T5',severity:'warning',symptom})]);
  assert.equal(score(edit + pair).direct.score,95);
  assert.equal(score(pair).direct.score,null);
  assert.equal(score(edit + pair.replace('-2,false','-1,false')).direct.score,null);
  assert.equal(score(edit + pair.replace('-2.5','-25')).direct.score,null);
});

test('An edit that fails compilation cannot borrow a previous valid claim', () => {
  const plan = inventory(1);
  const finding = bind(plan,1,{riskCode:'T5',severity:'warning',
    symptom:'`[246,"now.After(beginTime)","!now.Equal(beginTime)",[1,2,4],false,true]` ' +
      '`[246,"now.After(beginTime)","true",[1,2,4],false,true]` `[2,3,4]`'});
  const result = evidenceScore(plan,[finding]);
  assert.equal(result.direct.classes.length,1);
  assert.equal(result.direct.score,null);
  assert.deepEqual(result.rejected.map(r => r.status),['build failed']);
});

test('A changed scope must revalidate historical representatives', () => {
  const old = inventory(0);
  assert.throws(() => migrate(old,inventory(1),[old.witnesses[0].id]),assert.AssertionError);
});

test('Replaying both historical arms reveals losses even within a five-point spread', () => {
  const results = panel();
  assert.deepEqual(results.map(p => p.historical.length),[5,2,5]);
  assert.deepEqual(results.map(p => p.arms.map(a => a.pending)),[[0,3],[0,2],[0,0]]);
  assert.deepEqual(results.map(p => p.arms.map(a => a.followUp.length)),[[1,2],[0,0],[1,2]]);
  assert.deepEqual(results[0].arms[0].verifiedConflicts,[[2,3]]);
  assert.deepEqual(results[1].arms[1].verifiedConflicts,[[1,2]]);
  const image = results[2].arms[1];
  assert.equal(image.spread,5);
  assert.deepEqual(image.missedByRound.map(r => r.length),[3,3,2]);
  assert.equal(image.orders.filter(o => o.missing.some(Boolean)).length,4);
  assert.ok(image.followUp.every(r => r.status === 'recheck'));
});
