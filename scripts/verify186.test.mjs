import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './equivalence-panel.mjs';
import { panel as original } from './verify173-panel.mjs';
import { retry } from './verify173-anchors.mjs';
import * as study from './verify186-panel.mjs';
import { reference } from './verify186-reference.mjs';
import { results } from './verify186-results.mjs';
import { revised,repeat,control } from './verify186-candidate.mjs';

test('preserve Retry, share a setup prefix and include omitted argument handling',()=>{
  const blind=revised(study,true);
  assert.deepEqual(blind.panel('retry173'),original('short173',study.projects));
  for(const p of blind.panel('retry173')) assert.equal(blind.prompt(p,'retry173'),retry.prompt(p));
  const [toggo,proto]=blind.panel('setup186');
  assert.deepEqual(toggo.config.controls,[[[25,18],true],[[25,30],false]]);
  assert.doesNotMatch(blind.prompt(toggo,'setup186'),/ctxNum != condNum/);
  assert.deepEqual(toggo.pending,[]);
  assert.deepEqual(proto.pending,[]);
  const prompts=[blind,revised(repeat),revised(control)].flatMap(s=>s.panel('setup186').map(p=>s.prompt(p,'setup186')));
  const end='Deliver successful draft verbatim.\n';
  assert.ok(prompts.every(s=>s.includes(end)));
  assert.equal(new Set(prompts.map(s=>s.split(end)[0])).size,1);
  assert.match(prompts[2],/function.go \| sed -n '1,20p;49,259p'/);
  assert.match(prompts[3],/internal\/stack\/stack.go \| sed -n '1,45p'/);
  assert.match(prompts[4],/properties.go \| sed -n '1,116p'/);
  assert.doesNotMatch(prompts[4].split(end)[1],/Suggestion|Warning/);
});

test('both copies confirm omissions and assertion failures on active public paths',()=>{
  assert.equal(study.screen.screen.length,674);
  for(const i of [0,1]){
    const {tests,tables}=reference(i);
    const labels=rows=>rows.map(r=>[r.line,r.failures]);
    assert.deepEqual(labels(tests),labels(study.screen.confirm[i]));
    assert.deepEqual(tables.map(row=>row.filter((v,k)=>v!==tables[0][k]).length),
      i?[0,1,2,3,9]:[0,4,4,6,1,2,1,3,2,2,16]);
    assert.deepEqual(tests.flatMap((r,k)=>r.failures.length?[k]:[]),i?[4]:[3,10]);
  }
});

test('keep failed turns, separate body gains and charge every measured retry',()=>{
  const data=load('verify186','2da1275c2e0a7d4b87869325c6bc65196802614ba8e14fbab57a007a4666729f');
  const {pilot,blind,retention,preview,comparisons,historical,frozen}=results(data);
  assert.deepEqual(pilot.map(r=>r.score),[75,80,80,90,90,90]);
  assert.deepEqual(blind.map(r=>r.score),[80,80,80,95,95,95,null,80,80,90,90,90]);
  assert.deepEqual(retention.map(r=>r.score),[79,null,80,90,90,90]);
  assert.ok(preview.every(r=>r.strict && r.score===97 && !r.invalid));
  for(const r of data.preview.records){
    assert.equal(r.answer.match(/T5.*\(Suggestion\)/g)?.length,3);
  }
  const final=[...data.blind.records,...data.retention.records,...data.preview.records];
  assert.ok(final.every(r=>r.reads.brief && !r.reads.missing.length && !r.reads.later.length));
  assert.deepEqual(final.filter(r=>r.failure).map(r=>[r.attempts,r.cost.total]),[[2,null],[1,null]]);
  assert.ok([...blind,...retention].every(r=>r.failure?!r.strict:r.strict && !r.invalid));
  const count=rows=>rows.reduce((n,r)=>n+(r.verified?.named.length??0),0);
  assert.deepEqual([blind.slice(0,6),blind.slice(6),pilot,retention].map(count),[15,16,21,17]);
  for(const c of comparisons.filter(c=>c.strict)){
    assert.deepEqual(c.gains,{newInputs:c.i?['[0,1]']:[],lostInputs:[],newlyExposed:c.i?[2]:[],
      namedOnExisting:c.i?[]:[7],namedOnNew:c.i?[2]:[],lost:[]});
    assert.equal(c.refuted,c.i?0:-1);
  }
  for(const c of historical.filter(c=>c.strict)) assert.ok(Object.values(c.gains).every(a=>!a.length));
  const deltas=cs=>cs.map(c=>[c.uncached,c.tokens,c.gap]);
  assert.deepEqual(deltas(comparisons),[
    [null,null,null],[-59,-806,0],[4045,-49924,0],
    [-6611,-85089,5],[2160,-29501,5],[1776,-67108,5]
  ]);
  assert.deepEqual(deltas(frozen),[
    [1047,94344,5],[null,null,null],[691,-95869,5],
    [4135,-53813,5],[12524,-37587,5],[-147,-743,5]
  ]);
});
