import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './equivalence-panel.mjs';
import { panel as original } from './verify173-panel.mjs';
import { retry } from './verify173-anchors.mjs';
import * as study from './verify190-panel.mjs';
import { reference } from './verify190-reference.mjs';
import { results } from './verify190-results.mjs';
import { separate } from './verify190-candidate.mjs';
import { check } from '../skills/brooks-test/scripts/check-witness.mjs';

test('keep Retry byte-identical and separate calibration evidence from fresh prompts',()=>{
  const blind=separate(study,true);
  assert.deepEqual(blind.panel('retry173'),original('short173',study.projects));
  for(const p of blind.panel('retry173')) assert.equal(blind.prompt(p,'retry173'),retry.prompt(p));
  for(const p of blind.panel('separate190'))
    assert.doesNotMatch(blind.prompt(p,'separate190'),/Independent observation|ledger:closed|workload\/replicas|main\.decide/);
});

test('retain observable omissions and exact suite vetoes on both projects',()=>{
  assert.equal(new Set(study.screen.screen.map(r=>r[0])).size,579);
  for(const [i,p] of study.panel('prefix186').entries()){
    const {tests,tables,verdict}=reference(i);
    const labels=rows=>rows.map(r=>[r.line,r.failures]);
    assert.deepEqual(labels(tests),labels(study.screen.confirm[i]));
    assert.deepEqual(tests.flatMap((r,k)=>r.failures.length?[k]:[]),i?[7]:[6]);
    const survivors=tables.filter((t,j)=>t.some((_,k)=>verdict(j,k)==='detected'));
    assert.equal(new Set(survivors.map(t=>JSON.stringify(t))).size,5);
    const tuples=Object.values(check(p.config).groups).flat();
    for(const [,a,b,args] of tuples){
      const j=tests.findIndex(t=>t.line===p.config.source.replace(a,()=>b));
      const k=p.config.domain.findIndex(v=>JSON.stringify(v)===JSON.stringify(args));
      assert.ok(j>0 && k>=0);
      assert.equal(verdict(j,k),'detected');
    }
  }
});

const data=load('verify190','3c4a596cff2a3fabe5a51dfd44df1828b10062b66fc2f41011f0b324fa6904ca');
const report=results(data);

test('keep supplemental inputs separate from primary vector recall',()=>{
  for(const row of report.recent.slice(3)){
    assert.equal(row.supplement,'verified');
    assert.deepEqual(row.restored,[0,-1]);
    assert.equal(row.verified.named.length,2);
    assert.ok(!row.verified.detecting.includes('[0,-1]'));
  }
  const copy=structuredClone(data);
  copy.recent.records[3].extra[1].active[0]=true;
  assert.throws(()=>results(copy),assert.AssertionError);
});

test('fresh gains on both projects use existing inputs and do not clear the cost gate',()=>{
  for(const r of report.blind) assert.ok(r.strict && !r.invalid && !r.caught);
  for(const p of report.comparisons.blind){
    assert.equal(p.gap,5);
    assert.equal(p.gains.namedOnExisting.length,1);
    for(const key of ['newInputs','lostInputs','namedOnNew','lost'])
      assert.deepEqual(p.gains[key],[]);
  }
  assert.equal(report.comparisons.blind.filter(p=>p.tokens<0 && p.uncached<0).length,2);
});

test('keep all receipts and numbered first reads while exposing missed cost and score gates',()=>{
  const keys=Object.keys(report.comparisons);
  const business=keys.flatMap(key=>report[key].slice(-6));
  const records=keys.flatMap(key=>data[key].records.slice(-6));
  assert.equal(business.length,36);
  assert.ok(business.every(r=>r.strict && !r.invalid && !r.caught && r.guard==='verified'));
  assert.ok(records.every(r=>r.reads.brief && !r.reads.missing.length && !r.mixedReads));
  assert.equal(records.filter(r=>r.reads.later.length).length,19);
  assert.equal(records.reduce((n,r)=>n+r.joint,0),38);
  assert.equal(business.reduce((n,r)=>n+r.verified.named.length,0),132);
  assert.equal(business.reduce((n,r)=>n+r.available.length,0),183);
  const pairs=Object.values(report.comparisons).flat();
  assert.ok(pairs.every(p=>p.strict && p.refuted<=0));
  assert.equal(pairs.reduce((n,p)=>n+p.refuted,0),-20);
  assert.equal(pairs.filter(p=>p.uncached<0 && p.tokens<0).length,7);
  assert.equal(pairs.filter(p=>p.gap>5).length,9);
  assert.equal(Math.max(...pairs.map(p=>p.gap)),10);
  assert.equal(pairs.flatMap(p=>p.gains.namedOnExisting).length,30);
  assert.equal(pairs.flatMap(p=>p.gains.namedOnNew).length,9);
  assert.equal(pairs.flatMap(p=>p.gains.newInputs).length,14);
  assert.deepEqual(pairs.flatMap(p=>p.gains.lostInputs),Array(3).fill('[0,-1]'));
  assert.deepEqual(pairs.flatMap(p=>p.gains.lost),[]);
  for(const key of keys) for(const start of [0,3]){
    const rows=report[key].slice(-6).slice(start,start+3);
    assert.equal(new Set(rows.map(r=>r.score)).size,1);
  }
});

test('keep postflight and optional controls outside the business denominator',()=>{
  assert.deepEqual(report.preview.map(r=>r.score),[97,97,97]);
  assert.deepEqual(report.errors.map(r=>r.score),[75,75,75,89,89,89]);
  assert.ok(report.diagnostic.every(r=>r.strict && r.guard==='verified'));
  assert.ok(data.diagnostic.records.every(r=>!r.reads.later.length && !r.reads.missing.length));
  assert.deepEqual(report.diagnostic.map(r=>r.verified),report.recent.map(r=>r.verified));
  assert.equal(report.diagnostic.filter((r,i)=>r.tokens<report.recent[i].tokens &&
    r.uncached<report.recent[i].uncached).length,1);
});
