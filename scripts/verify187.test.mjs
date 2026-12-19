import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './equivalence-panel.mjs';
import { panel as original } from './verify173-panel.mjs';
import { retry } from './verify173-anchors.mjs';
import * as study from './verify187-panel.mjs';
import { reference } from './verify187-reference.mjs';
import { results } from './verify187-results.mjs';
import { focused } from './verify187-candidate.mjs';
import { revised,repeat,control } from './verify186-candidate.mjs';
import * as retained from './verify186-panel.mjs';

test('freeze Retry and preserve Setup slices across cohorts',()=>{
  const blind=focused(study,true);
  assert.deepEqual(blind.panel('retry173'),original('short173',study.projects));
  for(const p of blind.panel('retry173')) assert.equal(blind.prompt(p,'retry173'),retry.prompt(p));
  const [order]=blind.panel('focused187');
  assert.deepEqual(order.config.controls,[[[30,25],true],[[2.718,3.14],false]]);
  assert.doesNotMatch(blind.prompt(order,'focused187'),/a != b|b - 0\.5/);
  for(const group of [study,retained,repeat,control]){
    const candidate=focused(group);
    assert.deepEqual(candidate.panel('focused187'),revised(group).panel('setup186'));
    for(const p of candidate.panel('focused187')){
      const prompt=candidate.prompt(p,'focused187');
      assert.match(prompt,/trace ignored errors through assertions/);
      assert.match(prompt,/explicit nonzero settings from omitted fields/);
    }
  }
});

test('veto the exact shifted threshold even when its grid matches a survivor',()=>{
  assert.equal(study.screen.screen.length,720);
  for(const i of [0,1]){
    const {tests,tables,verdict}=reference(i);
    const labels=rows=>rows.map(r=>[r.line,r.failures]);
    assert.deepEqual(labels(tests),labels(study.screen.confirm[i]));
    assert.deepEqual(tables.map(row=>row.filter((v,k)=>v!==tables[0][k]).length),
      i?[0,2,2,3,1,16]:[0,4,4,6,1,2,1,3,2,2,16]);
    assert.deepEqual(tests.flatMap((r,k)=>r.failures.length?[k]:[]),i?[5]:[2,3,10]);
    if(!i){
      assert.deepEqual(tables[1],tables[2]);
      assert.equal(verdict(1,0),'detected');
      assert.equal(verdict(2,0),'refuted');
    }
  }
});

test('retain failed slots, split detector gains and check every cost pair',()=>{
  const data=load('verify187','e356c059390afe2a7e117656a8d9b364c8bee6ffe77dd4db046134b71b554977');
  const {blind,delivery,errors,preview,comparisons,retained,frozen}=results(data);
  assert.ok(preview.every(r=>r.strict && r.score===97 && !r.invalid));
  for(const r of data.preview.records) assert.equal(r.answer.match(/T5.*\(Suggestion\)/g)?.length,3);
  for(const r of data.errors.records.slice(0,3)) assert.match(r.answer,/T1.*\(Warning\)/);
  assert.deepEqual(blind.map(r=>r.score),[80,80,80,95,99,95,80,75,80,90,90,90]);
  assert.deepEqual(delivery.map(r=>r.score),[null,80,80,90,90,90]);
  assert.deepEqual(errors.map(r=>r.score),[75,75,75,90,90,90]);
  assert.ok([...blind,...delivery,...errors].every(r=>r.failure?!r.strict:r.strict && !r.invalid));
  assert.equal(data.delivery.records[0].attempts,1);
  assert.equal(data.delivery.records[0].cost.total,null);
  const count=rows=>rows.reduce((n,r)=>n+(r.verified?.named.length??0),0);
  assert.deepEqual([blind.slice(0,6),blind.slice(6),delivery,errors].map(count),[15,21,16,21]);
  for(const batch of [comparisons,retained,frozen]){
    const valid=batch.filter(r=>r.strict);
    assert.ok(valid.every(r=>!r.gains.lost.length && !r.gains.lostInputs.length && r.refuted<=0));
    assert.deepEqual(valid.flatMap(r=>r.gains.newInputs),Array(3).fill(batch===frozen?'[1,0]':'[0,1]'));
    assert.equal(valid.flatMap(r=>r.gains.namedOnNew).length,3);
    assert.equal(valid.flatMap(r=>r.gains.namedOnExisting).length,batch===frozen?6:batch===retained?2:3);
  }
  assert.deepEqual(comparisons.map(r=>r.refuted),[-2,-2,-2,0,0,0]);
  const pairs=[...comparisons,...retained,...frozen];
  assert.equal(pairs.filter(r=>r.uncached===null).length,1);
  assert.deepEqual(pairs.filter(r=>r.uncached<0 && r.tokens<0).map(r=>[r.uncached,r.tokens]),
    [[-129,-3189],[-5134,-83422]]);
  const attempts=[...data.blind.records.slice(6),...data.delivery.records,...data.errors.records];
  assert.ok(attempts.every(r=>r.reads.brief && !r.reads.missing.length));
  assert.equal(attempts.filter(r=>r.reads.later.length).length,4);
});
