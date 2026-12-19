import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './equivalence-panel.mjs';
import { panel as original } from './verify173-panel.mjs';
import { retry } from './verify173-anchors.mjs';
import * as study from './verify188-panel.mjs';
import * as known from './verify187-panel.mjs';
import { reference } from './verify188-reference.mjs';
import { results } from './verify188-results.mjs';
import { concise } from './verify188-candidate.mjs';
import { check } from '../skills/brooks-test/scripts/check-witness.mjs';

test('keep Retry byte-identical and separate calibration evidence from fresh prompts',()=>{
  const blind=concise(study,true);
  assert.deepEqual(blind.panel('retry173'),original('short173',study.projects));
  for(const p of blind.panel('retry173')) assert.equal(blind.prompt(p,'retry173'),retry.prompt(p));
  for(const p of blind.panel('concise188'))
    assert.doesNotMatch(blind.prompt(p,'concise188'),/Independent observation|TestConvert|main\.decide/);
  const [order]=concise(known).panel('concise188');
  assert.equal(order.reads['query/ast.go'],'85,88p');
  assert.match(concise(known).prompt(order,'concise188'),/six top-level/);
});

test('retain observable omissions and exact suite vetoes on both projects',()=>{
  assert.equal(new Set(study.screen.screen.map(r=>r[0])).size,633);
  for(const [i,p] of study.panel('prefix186').entries()){
    const {tests,tables,verdict}=reference(i);
    const labels=rows=>rows.map(r=>[r.line,r.failures]);
    assert.deepEqual(labels(tests),labels(study.screen.confirm[i]));
    assert.deepEqual(tests.flatMap((r,k)=>r.failures.length?[k]:[]),i?[2,5]:[3,10]);
    const survivors=tables.filter((t,j)=>t.some((_,k)=>verdict(j,k)==='detected'));
    assert.equal(new Set(survivors.map(t=>JSON.stringify(t))).size,i?3:7);
    const tuples=Object.values(check(p.config).groups).flat();
    for(const [,a,b,args] of tuples){
      const j=tests.findIndex(t=>t.line===p.config.source.replace(a,()=>b));
      const k=p.config.domain.findIndex(v=>JSON.stringify(v)===JSON.stringify(args));
      assert.ok(j>0 && k>=0);
      assert.equal(verdict(j,k),'detected');
    }
  }
});

const data=load('verify188','d7660c87c2e0139733286d1bb775a82457202e0a001bd4ab46aa7d065d718a8e');
const report=results(data);

test('separate suite vetoes from useful arguments and retain every scheduled pair',()=>{
  assert.ok(report.preview.every(r=>r.strict && !r.invalid && r.score===97));
  for(const r of data.preview.records) assert.equal(r.answer.match(/T5.*\(Suggestion\)/g)?.length,3);
  const {blind,known,comparisons,repeat}=report;
  assert.deepEqual(blind.map(r=>r.score),[80,80,80,95,95,85,80,80,80,95,95,95]);
  assert.deepEqual(known.map(r=>r.score),[80,80,80,90,90,90]);
  for(const r of data.known.records.slice(0,3)) assert.doesNotMatch(r.answer,/\*\*T1 /);
  assert.deepEqual(comparisons.map(p=>p.refuted),[-1,-1,-1,0,0,-2]);
  assert.deepEqual(comparisons.map(p=>p.gap),[0,0,0,0,0,10]);
  assert.deepEqual(comparisons.flatMap(p=>p.gains.lostInputs),['[1,0]']);
  assert.deepEqual(comparisons.flatMap(p=>p.gains.newInputs),[]);
  assert.deepEqual(comparisons.flatMap(p=>p.gains.namedOnExisting),[7,7,7,3,3,3]);
  assert.deepEqual(repeat.flatMap(p=>p.gains.newInputs),Array(3).fill('[0,1]'));
  const lower=batch=>batch.filter(p=>p.tokens<0 && p.uncached<0).length;
  assert.deepEqual([comparisons,repeat].map(lower),[3,2]);
  assert.ok([...blind,...known].every(r=>r.strict && !r.invalid));
});

test('replay assisted severity controls, first reads and complete business costs',()=>{
  const batches=['blind','known','delivery','errors'];
  const records=batches.flatMap(k=>data[k].records.slice(-6));
  assert.equal(records.length,24);
  for(const r of records){
    assert.deepEqual(r.delivery,{failed:false,attempts:1,successfulCommands:1,finals:1,delivered:true});
    assert.deepEqual(r.reads,{missing:[],brief:true,later:[]});
  }
  for(const k of batches){
    const rows=report[k].slice(-6);
    assert.ok(rows.every(r=>r.strict && !r.invalid && !r.caught));
    assert.equal(rows.reduce((n,r)=>n+r.verified.named.length,0),21);
  }
  for(const r of data.errors.records.slice(0,3)) assert.match(r.answer,/T1.*\(Warning\)/);
  assert.deepEqual(report.errors.map(r=>r.score),[75,75,75,90,90,89]);
  const pairs=[report.comparisons,report.repeat,report.retained,report.frozen].flat();
  assert.ok(pairs.every(r=>r.strict && r.tokens<0 && r.refuted<=0 && !r.gains.lost.length));
  assert.equal(pairs.reduce((n,r)=>n-r.refuted,0),17);
  assert.equal(pairs.filter(r=>r.uncached<0).length,8);
  assert.equal(pairs.filter(r=>r.gap>5).length,6);
});
