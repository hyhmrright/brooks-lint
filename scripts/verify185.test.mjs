import test from 'node:test';
import assert from 'node:assert/strict';
import * as study from './verify185-panel.mjs';
import { repeat } from './verify185-candidate.mjs';
import { retry } from './verify173-anchors.mjs';
import { panel as original } from './verify173-panel.mjs';
import { reference } from './verify185-reference.mjs';
import { load } from './equivalence-panel.mjs';
import { results } from './verify185-results.mjs';

test('freeze Retry and retain displaced inputs without restoring the vetoed comparator',()=>{
  assert.deepEqual(study.panel('retry173'),original('short173',study.projects));
  for(const p of study.panel('retry173')) assert.equal(study.prompt(p,'retry173'),retry.prompt(p));
  const [,yql]=study.panel('compact185');
  assert.deepEqual(yql.config.controls.at(-1),[[2,10],false]);
  assert.deepEqual(yql.pending,[]);
  assert.deepEqual(yql.config.history['paths:.reject.F'].map(t=>t.slice(2,4)),[
    ['return actual > expect || actual == 0',[0,1]],
    ['return actual > expect || expect == 0',[0,0]]
  ]);
  assert.doesNotMatch(study.prompt(yql,'compact185'),/\[">","!="\]/);
  const [spec]=repeat.panel();
  assert.deepEqual(spec.config.history['paths:.reject.F'][0][3],[0,-1]);
});

test('require original assertion failures, active effects and masked controls per project',()=>{
  assert.equal(study.screen.screen.length,630);
  for(const i of [0,1]){
    const {tests,tables}=reference(i);
    const labels=rows=>rows.map(r=>[r.line,r.failures]);
    assert.deepEqual(labels(tests),labels(study.screen.confirm[i]));
    assert.deepEqual(tables.slice(1).map(row=>row.filter((v,k)=>v!==tables[0][k]).length),
      i?[6,3,2,2,12]:[4,4,3,2,2,3,1,16]);
    assert.deepEqual(tests.flatMap((r,k)=>r.failures.length?[k]:[]),i?[1,5]:[8]);
  }
});

test('distinguish existing-input gains from a new detector and charge all turns',()=>{
  const data=load('verify185','7f5559dcdaf4375b3bf3eb5d481a05af09331dde47d0118b030095f9f625ad9a');
  const {rows,comparisons,repeats,historical,frozen}=results(data);
  assert.ok([...rows,...repeats].every(r=>r.strict && !r.invalid));
  assert.ok([...data.compact.records,...data.retention.records].every(r=>r.reads.brief && !r.reads.missing.length));
  assert.deepEqual(rows.map(r=>r.score),[84,83,85,95,95,95,80,80,80,90,90,90]);
  assert.deepEqual(rows.map(r=>r.joint),[2,1,2,1,2,1,1,1,1,1,1,1]);
  for(const c of comparisons){
    assert.deepEqual(c.gains,{newInputs:c.i?['[1,0]']:[],lostInputs:[],newlyExposed:c.i?[3]:[],
      namedOnExisting:[c.i?4:5],namedOnNew:c.i?[3]:[],lost:[]});
    assert.equal(c.refuted,c.i?-1:0);
  }
  const deltas=cs=>cs.map(c=>[c.uncached,c.tokens,c.gap]);
  assert.deepEqual(deltas(comparisons),[
    [1618,-49519,4],[-972,-41609,3],[2242,-70595,5],
    [5918,-29001,5],[4932,-35949,5],[471,910,5]
  ]);
  assert.deepEqual(deltas(frozen),[
    [-469,-23041,0],[3713,-67468,0],[120,40127,0],
    [2240,-77125,5],[4301,-20235,5],[4452,-22177,5]
  ]);
  for(const r of repeats) assert.deepEqual([r.score,r.joint,r.caught,r.verified.named.length],[85,1,0,r.i?4:3]);
  assert.ok(historical.every(c=>!c.gains.lost.length && !c.gains.lostInputs.length));
  assert.ok(frozen.every(c=>!c.gains.lostInputs.length && c.gains.namedOnExisting.length===1));
  assert.equal(historical.at(-1).gap,8);
});
