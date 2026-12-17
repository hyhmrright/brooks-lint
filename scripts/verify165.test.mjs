import assert from 'node:assert/strict';
import test from 'node:test';
import { load } from './equivalence-panel.mjs';
import { results,followup } from './verify165-results.mjs';
import { republican } from './verify165-panel.mjs';
import { ranges } from './verify164-panel.mjs';
import { check } from '../skills/brooks-test/scripts/check-witness.mjs';
import { reviewOverlap } from '../skills/brooks-test/scripts/range-plan.mjs';

test('the host preserves all path keys and traces a shared correction to every edit',()=>{
  const {config}=republican[1];
  const {groups}=check(config);
  const ids=Object.keys(groups);
  assert.equal(ids.length,2);
  assert.deepEqual(reviewOverlap(config,groups),{
    needsReview:true,
    pairs:[{groups:ids,input:128,complete:true}],
    assertions:[{input:128,hits:[{id:ids[0],edits:[0,1,2,3,4]},{id:ids[1],edits:[0]}]}]
  });
  assert.deepEqual(groups,check(config).groups);
});

test('partial overlap and disjoint corrections are distinct even at the same cover size',()=>{
  const {config}=ranges[0];
  const [ordinary,century,both]=Object.values(check(config).groups);
  const separate=reviewOverlap(config,{ordinary,century});
  assert.equal(separate.needsReview,false);
  assert.deepEqual(separate.pairs,[]);
  const partial=reviewOverlap(config,{ordinary,combined:[...century,...both]});
  assert.equal(partial.needsReview,true);
  assert.equal(partial.assertions.length,separate.assertions.length);
  assert.deepEqual(partial.pairs,[{groups:['ordinary','combined'],input:1908,complete:false}]);
  assert.throws(()=>reviewOverlap(config,{empty:[]}));
});

test('both arms retain every historical round and expose drift even with strict receipts',()=>{
  const data=load('verify165','7286648c7add0c544dff55003a5f2364d0b57e40cb4d565430f71b39c5ae1113');
  const {paired,extra}=results(data);
  const boundary=followup(load('verify165-boundary','52d14255b075311898a2d6d46c79540308f722298b782cc6457712a43b1c29fc'),data);
  assert.ok(boundary.every(r=>r.strict && !r.invalid));
  assert.deepEqual(boundary.map(r=>r.score),[55,55,55,70,70,70]);
  assert.deepEqual(boundary.map(r=>r.lost),[5,5,4,4,4,2]);
  const sum=(rows,k)=>rows.reduce((n,r)=>n+Number(r[k]),0);
  for (const [arm,strict,tokens,uncached,examples] of [
    ['ledger',22,8351732,775388,243],['separate',33,5314369,679847,263]
  ]) {
    const dev=paired.filter(r=>r.arm===arm);
    const more=extra.filter(r=>r.arm===arm);
    assert.equal(sum(dev,'pairedReference'),62);
    assert.equal(sum(dev,'pairedLosses'),0);
    assert.deepEqual(['strict','tokens','uncached','examples','invalid'].map(k=>sum([...dev,...more],k)),
      [strict,tokens,uncached,examples,0]);
    assert.equal(dev[4].scores,'100/100/100');
    assert.ok(more.filter(r=>r.repo==='encode/django-rest-framework').every(r=>r.score===100 && !r.examples));
    assert.ok(more.filter(r=>!r.strict).every(r=>!r.overlap));
    if (arm==='separate') {
      assert.equal(sum([...dev,...more.slice(0,12)],'tokens'),4214620);
      assert.deepEqual(more.slice(-3).map(r=>r.score),[75,70,65]);
      assert.ok(more.slice(-6).every(r=>r.overlap.needsReview));
    }
  }
});
