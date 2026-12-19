import test from 'node:test';
import assert from 'node:assert/strict';
import * as prior from './verify183-panel.mjs';
import * as study from './verify184-panel.mjs';
import { retry } from './verify173-anchors.mjs';
import { panel as original } from './verify173-panel.mjs';
import { reference } from './verify184-reference.mjs';
import { load } from './equivalence-panel.mjs';
import { results } from './verify184-results.mjs';

test('keep Retry frozen and veto only replayed counterexamples before drafting',()=>{
  assert.deepEqual(study.panel('retry173'),original('short173',study.projects));
  for(const p of study.panel('retry173')) assert.equal(study.prompt(p,'retry173'),retry.prompt(p));
  const removed=(s,i)=>study.prepare(s,i).decision.removed.map(r=>r.edited.trim());
  assert.deepEqual(removed(study,0),['return ii != ij']);
  assert.deepEqual(removed(study,1),[]);
  assert.deepEqual(removed(prior,0),[]);
  assert.deepEqual(removed(prior,1),['return o <= v','return o >= v']);
  const [spec]=study.panel('paths184');
  assert.deepEqual(spec.config.controls,[[[1,2],true],[[2,1],false]]);
  assert.doesNotMatch(study.prompt(spec,'paths184'),/\["<","!="\]/);
  const [,ugo]=study.retention.panel();
  assert.deepEqual(ugo.config.controls,[[[1,1],true],[[1,1.1],false],[[1.1,1],false]]);
  assert.match(ugo.reads['vm_test.go'],/3292,3294p;3449,3516p/);
  assert.equal(Object.values(ugo.config.history).flat().length,2);
  const tests=structuredClone(study.screen.tests);
  tests[0][3].failures=[];
  assert.throws(()=>study.prepare({projects:study.projects,screen:{tests}},0),/Hold draft/);
});

test('require active public differences and original refutations in both projects',()=>{
  assert.equal(study.screen.screen.length,385);
  for(const i of [0,1]){
    const {tests,tables}=reference(i);
    const labels=rows=>rows.map(r=>[r.line,r.failures]);
    assert.deepEqual(labels(tests),labels(study.screen.confirm[i]));
    assert.deepEqual(tables.slice(1).map(row=>row.filter((v,k)=>v!==tables[0][k]).length),
      i?[6,6,1,3,3,16]:[4,4,6,2,2,1,3,16]);
    assert.deepEqual(tests.flatMap((r,k)=>r.failures.length?[k]:[]),i?[6]:[3,8]);
  }
});

test('separate matched gaps from score spread and preserve every retry charge',()=>{
  const data=load('verify184','18d0189a3a4a612f150725727bff4428fd66e7176ac8d9a7d5ac1d29e39f9b01');
  const {rows,comparisons,repeats,historical}=results(data);
  assert.ok(rows.every(r=>r.strict && !r.invalid));
  assert.deepEqual(rows.map(r=>r.score),[85,85,85,90,90,90,85,85,85,85,85,93]);
  assert.deepEqual(comparisons.map(c=>[c.uncached,c.tokens,c.gap,c.refuted]),[
    [-4651,-7113,0,-1],[-775,-47821,0,-1],[984,44514,0,-1],
    [7470,-35231,5,0],[7639,7584,5,0],[679,689,3,0]
  ]);
  for(const c of comparisons){
    assert.deepEqual(c.gains,{newInputs:[],lostInputs:c.i?[]:['[0,-1]'],newlyExposed:[],
      namedOnExisting:[c.i?4:5],namedOnNew:[],lost:[]});
  }
  assert.deepEqual(rows.map(r=>r.joint),[2,2,1,1,1,2,1,1,2,1,1,1]);
  assert.ok(data.paths.records.every(r=>r.reads.brief && !r.reads.missing.length));
  assert.ok(data.retention.records.every(r=>r.reads.brief && !r.reads.missing.length && !r.reads.later.length));
  for(const r of repeats){
    assert.ok(r.strict && !r.invalid && !r.caught && r.joint===1);
    assert.deepEqual([r.score,r.verified.named.length,r.available.length],r.i?[90,2,3]:[85,4,6]);
  }
  assert.deepEqual(historical.map(c=>[c.uncached,c.tokens,c.refuted]),[
    [-5193,33976,0],[469,543,0],[-7844,-6295,0],[-34,-252,-2],[-214,-32695,-2],[-5668,-23584,-2]
  ]);
  for(const c of historical){
    assert.deepEqual(c.gains.lost,[]);
    assert.deepEqual(c.gains.lostInputs,c.i?['[0,-1]']:[]);
  }
  data.paths.records[0].cost.uncached++;
  assert.throws(()=>results(data));
});
