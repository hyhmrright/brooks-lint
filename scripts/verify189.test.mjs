import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './equivalence-panel.mjs';
import { panel as original } from './verify173-panel.mjs';
import { retry } from './verify173-anchors.mjs';
import * as study from './verify189-panel.mjs';
import * as known from './verify188-panel.mjs';
import { reference as archived } from './verify188-reference.mjs';
import { reference } from './verify189-reference.mjs';
import { results } from './verify189-results.mjs';
import { replayed } from './verify189-candidate.mjs';
import { check } from '../skills/brooks-test/scripts/check-witness.mjs';

test('keep Retry byte-identical and separate calibration evidence from fresh prompts',()=>{
  const blind=replayed(study,true);
  assert.deepEqual(blind.panel('retry173'),original('short173',study.projects));
  for(const p of blind.panel('retry173')) assert.equal(blind.prompt(p,'retry173'),retry.prompt(p));
  for(const p of blind.panel('guard189'))
    assert.doesNotMatch(blind.prompt(p,'guard189'),/Independent observation|TestSetReadme|main\.decide/);
  const [,filter]=replayed(known).panel('guard189');
  assert.deepEqual(Object.values(check(filter.config).groups).flat().map(t=>t[3]),[[0,0],[1,0]]);
  assert.deepEqual(filter.pending,[]);
  const {tests,verdict}=archived(1);
  const probes=filter.config.domain;
  const detects=args=>tests.some((_,j)=>verdict(j,probes.findIndex(a=>a.join()===args.join()))==='detected');
  assert.ok(detects([1,0]) && detects([0,0]));
  assert.equal(detects([0,1]),false);
  assert.deepEqual(blind.panel('guard189')[1].pending,[[0,-1]]);
});

test('retain observable omissions and exact suite vetoes on both projects',()=>{
  assert.equal(new Set(study.screen.screen.map(r=>r[0])).size,721);
  for(const [i,p] of study.panel('prefix186').entries()){
    const {tests,tables,verdict}=reference(i);
    const labels=rows=>rows.map(r=>[r.line,r.failures]);
    assert.deepEqual(labels(tests),labels(study.screen.confirm[i]));
    assert.deepEqual(tests.flatMap((r,k)=>r.failures.length?[k]:[]),i?[1,5]:[10]);
    const survivors=tables.filter((t,j)=>t.some((_,k)=>verdict(j,k)==='detected'));
    assert.equal(new Set(survivors.map(t=>JSON.stringify(t))).size,i?3:8);
    const tuples=Object.values(check(p.config).groups).flat();
    for(const [,a,b,args] of tuples){
      const j=tests.findIndex(t=>t.line===p.config.source.replace(a,()=>b));
      const k=p.config.domain.findIndex(v=>JSON.stringify(v)===JSON.stringify(args));
      assert.ok(j>0 && k>=0);
      assert.equal(verdict(j,k),'detected');
    }
  }
});

const data=load('verify189','ad190de30c055118ec90f25bb7edd71716ed8e995b7e677b72ca737842ddcccc');
const report=results(data);

test('distinguish surviving arguments, remedy-only suggestions and body gains',()=>{
  const {blind,again}=report.comparisons;
  assert.ok(blind.every(p=>p.strict && p.tokens<0 && !p.gains.lost.length));
  assert.deepEqual(blind.map(p=>p.gap),[1,9,0,0,0,0]);
  assert.deepEqual(blind.map(p=>p.refuted),[0,0,0,-1,-1,-1]);
  assert.deepEqual(blind.map(p=>p.gains.namedOnExisting.length),Array(6).fill(1));
  assert.deepEqual(blind.flatMap(p=>p.gains.namedOnNew),[]);
  assert.deepEqual(blind.flatMap(p=>p.gains.newInputs),Array(3).fill('[0,1]'));
  assert.deepEqual(blind.flatMap(p=>p.gains.lostInputs),Array(3).fill('[0,-1]'));
  assert.deepEqual(again.flatMap(p=>p.gains.lostInputs),[]);
  for(const r of report.again.slice(-3)) assert.deepEqual(r.verified.detecting,['[0,0]','[1,0]']);
  // Both arguments exercise the same surviving edit through TriggerNode.
  const {verdict,tables,tests}=reference(1);
  const j=tests.findIndex(t=>t.line?.trim()==='return af == bf || af == 0');
  for(const b of [-1,1]){
    const k=study.projects[1].config.domain.findIndex(v=>v[0]===0 && v[1]===b);
    assert.equal(verdict(j,k),'detected');
    assert.deepEqual([tables[0][k],tables[j][k]],[false,true]);
  }
  for(const r of data.blind.records.slice(-3))
    assert.match(r.answer,/^Remedy: Assert 0 = [-−]1 returns false/m);
  for(const r of data.blind.records.slice(6,9)) assert.match(r.answer,/T1.*\(Suggestion\)/);
});

test('never promote a mixed command or substitute diagnostic reruns',()=>{
  const r=data.delivery.records.at(-1);
  assert.equal(r.mixedReads,1);
  assert.equal(r.delivery.successfulCommands,1);
  assert.deepEqual(r.checks,[]);
  assert.equal(report.delivery.at(-1).strict,false);
  assert.equal(report.comparisons.delivery.at(-1).gains,null);
  assert.equal(report.delivery.at(-1).guard,'verified');
  const copy=structuredClone(data);
  copy.blind.records[6].observations[1].inactive[0]=true;
  assert.throws(()=>results(copy),assert.AssertionError);
});

test('separate diagnostic calibration, raw body, strict delivery and paired costs',()=>{
  assert.deepEqual(report.preview.map(r=>r.score),[97,97,97]);
  for(const r of data.preview.records) assert.equal(r.answer.match(/T5.*\(Suggestion\)/g)?.length,3);
  const panels=Object.keys(report.comparisons);
  const business=panels.flatMap(name=>report[name].slice(-6));
  const pairs=Object.values(report.comparisons).flat();
  assert.equal(business.length,30);
  assert.ok(business.every(r=>r.guard==='verified' && !r.invalid && !r.caught));
  assert.equal(business.filter(r=>r.strict).length,29);
  assert.equal(business.reduce((n,r)=>n+r.verified.named.length,0),108);
  assert.equal(business.reduce((n,r)=>n+(r.strict?r.verified.named.length:0),0),106);
  for(const k of panels){
    const scores=report[k].slice(-6).map(r=>r.score);
    for(const start of [0,3]) assert.equal(new Set(scores.slice(start,start+3)).size,1);
    for(const r of data[k].records.slice(-6)){
      assert.deepEqual(r.reads,{missing:[],brief:true,later:[]});
      assert.equal(r.joint,1);
    }
  }
  for(const [i,r] of data.errors.records.entries())
    assert.match(r.answer,i<3?/T1.*\(Warning\)/:/T1.*\(Suggestion\)/);
  for(const r of data.known.records.slice(0,3)) assert.doesNotMatch(r.answer,/^\*\*\[?T1/m);
  assert.deepEqual(report.errors.map(r=>r.score),[75,75,75,89,89,89]);
  assert.ok(report.isolate.every(r=>r.strict && r.guard==='verified' && r.score===90 && r.joint===1));
  assert.equal(pairs.filter(p=>p.uncached<0 && p.tokens<0).length,9);
  assert.equal(pairs.filter(p=>p.gap>5).length,9);
  assert.equal(pairs.reduce((n,p)=>n+p.refuted,0),-20);
  assert.equal(pairs.filter(p=>p.strict).flatMap(p=>p.gains.namedOnExisting).length,24);
  assert.equal(pairs.filter(p=>p.strict).flatMap(p=>p.gains.namedOnNew).length,8);
});
