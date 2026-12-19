import * as structures from './verify179-panel.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { retry } from './verify173-anchors.mjs';
import * as prior from './verify182-panel.mjs';
import * as study from './verify183-panel.mjs';
import { reference } from './verify183-reference.mjs';
import { load } from './equivalence-panel.mjs';
import { results } from './verify183-results.mjs';

test('remove reviewed sibling counterexamples before rendering history and anchors',()=>{
  const merge=study.screened(prior,0),lua=study.screened(prior,1);
  assert.deepEqual(merge.decisions.map(d=>d.status),['refuted','eligible','eligible']);
  assert.deepEqual(lua.decisions.map(d=>d.status),['eligible','refuted']);
  const draft=study.prompt(merge.project,'screen183');
  assert.doesNotMatch(draft,/lf != 0/);
  assert.match(draft,/lf == 0/);
  assert.match(draft,/rf == 0/);
  assert.doesNotMatch(study.prompt(lua.project,'screen183'),/v == 0/);
  assert.match(retry.prompt(prior.panel('retry173')[0]),/lf != 0/);
});

test('preserve Retry and keep the confirmation clients out of history selection',()=>{
  assert.equal(study.screen.screen.length,194);
  for(const [i,p] of study.panel('retry173').entries()){
    assert.equal(study.prompt(p,'retry173'),retry.prompt(p));
    const clean={projects:study.projects,screen:{tests:study.screen.tests}};
    const {project,decisions}=study.screened(clean,i);
    assert.deepEqual(project,study.panel('screen183')[i]);
    assert.equal(decisions[0].status,'eligible');
    assert.deepEqual(Object.values(p.config.history).flat(),[decisions[0].tuple]);
    assert.equal(Object.values(project.config.history).flat().length,2);
    const {tests,tables}=reference(i);
    const labels=rows=>rows.map(r=>[r.line,r.failures]);
    assert.deepEqual(labels(tests),labels(study.screen.confirm[i]));
    assert.deepEqual(tables.slice(1).map(row=>row.filter((v,k)=>v!==tables[0][k]).length),
      i?[6,6,1,3,3]:[5,5,10,3,2,1,4,25]);
  }
});

test('remove the first history edit in both earlier business structures',()=>{
  for(const i of [0,1]){
    const {project,decisions}=study.screened(structures,i);
    assert.deepEqual(decisions.map(d=>d.status),['refuted','eligible','eligible']);
    const history=Object.values(project.config.history).flat();
    assert.equal(history.length,2);
    assert.ok(!history.some(t=>t[2]===decisions[0].tuple[2]));
    assert.ok(!study.prompt(project,'screen183').includes(decisions[0].tuple[2]));
  }
});

test('keep the missing baseline, deduplicate public behavior and retain retry costs',()=>{
  const data=load('verify183','c82ee92c447598f17f18295df16587d79b1c4cac5a4c86689ec73c76ec840ef1');
  const {rows,comparisons}=results(data);
  assert.deepEqual(rows.filter(r=>!r.strict).map(r=>[r.arm,r.i,r.round]),[['retry173',0,2]]);
  assert.ok(rows.filter(r=>r.strict).every(r=>!r.recovered && !r.invalid));
  assert.deepEqual(comparisons.map(c=>[c.uncached,c.tokens,c.gap]),[
    [-329,-21964,0],[null,null,null],[2348,-17251,0],[1278,23858,5],[-2792,59963,5],[676,23767,5]
  ]);
  for(const c of comparisons.filter(c=>c.strict)){
    assert.equal(c.refuted,0);
    assert.deepEqual(c.gains,{newInputs:[],lostInputs:[],newlyExposed:[],
      namedOnExisting:[c.i?4:5],namedOnNew:[],lost:[]});
  }
  assert.deepEqual(rows.slice(6).map(r=>[r.verified.named.length,r.available.length,r.caught,r.joint]),
    [...Array(3).fill([4,6,0,1]),...Array(3).fill([2,3,2,1])]);
  data.records[0].cost.total++;
  assert.throws(()=>results(data));
});
