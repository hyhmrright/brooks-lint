import { analyzeBlind } from './portable-panel.mjs';
import { request } from './verify134-design.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { check } from '../skills/brooks-test/scripts/check-witness.mjs';
import { deliveryGate } from '../skills/brooks-test/scripts/deliver.mjs';

const load=name=>JSON.parse(readFileSync('evals/codex/verify156-'+name+'.json'));
const [go,py,ts]=load('controls');
const report=tuples=>[
  '**Mode:** Test Quality Review','**Scope:** helper','**Health Score:** 95/100',
  '## Findings','### Warning','**T5 Coverage Illusion (Warning)**',
  'Symptom: '+tuples.map(t=>'`'+JSON.stringify(t)+'`').join(' '),
  'Source: book','Consequence: drift','Remedy: test','## Summary','Done',
].join('\n');

test('typed joint replay accepts a unique shorter edit and a different distinguishing input',()=>{
  const gate=deliveryGate(go);
  const tuple=[45,'>=','>',['abc',3],true,false];
  const draft=report([tuple]);
  assert.equal(gate(draft).markdown,draft);
  for (const bad of [
    [45,'>=','>',['abcd',4],true,false],
    [45,'>=','>',['a',1],false,true],
    [45,'>=','>',['ab',1],true,false],
    [45,'>=','!=',['a',1],true,false],
    [45,'m','n',['a',1],true,false],
    [46,...tuple.slice(1)],
  ]) assert.equal(gate(report([bad])).accepted,false);
});

test('typed replay requires a bijection even with reordered evidence',()=>{
  const gate=deliveryGate(py);
  const [a,b]=Object.values(check(py).groups)[0];
  assert.equal(gate(report([b,a])).accepted,true);
  assert.equal(gate(report([b])).accepted,false);
  assert.equal(gate(report([a,[...a.slice(0,3),[0,-1,1],0,-1]])).accepted,false);
});

test('proposal audit explains rejection without approving partial or extra evidence',()=>{
  const gate=deliveryGate(go,{audit:true});
  const valid=[45,'>=','!=',['a',1],true,false];
  const wrong=[45,'>=','>',['abc',3],false,true];
  const draft=report([valid,wrong,[90,...valid.slice(1)]]).replace('## Summary','`[45,"bad"]oops`\n## Summary');
  const result=gate(draft);
  assert.equal(result.accepted,false);
  assert.equal(result.markdown,undefined);
  assert.deepEqual(result.proposals.examples.map(x=>x.status),['survives','wrong output','unverified','malformed']);
  assert.deepEqual(result.proposals.examples[1].outputs,[true,false]);
  assert.equal(gate(report(Array(65).fill(valid))).proposals.truncated,true);
});


test('frozen cross-project drafts retain missing scores, rejection and valid proposals separately',()=>{
  const receipts=load('receipts');
  const seen=new Set();
  const expected={
    baseline:[[95,null,null],[85,85,85],[85,85,85]],
    candidate:[[85,85,null],[85,85,85],[85,80,80]],
  };
  for (const arm of Object.keys(expected)) {
    const data=load(arm);
    const projects=load('projects');
    const panel=analyzeBlind(projects,data,undefined,request,{retainIncomplete:true});
    assert.deepEqual(panel.map(p=>p.scores.map(s=>s.computed)),expected[arm]);
    let examples=0;
    const traces=receipts.filter(t=>t.arm===arm);
    assert.equal(traces.length,9);
    for(const [i,r] of data.runs.entries()) {
      const trace=traces[i];
      assert.deepEqual([trace.index,trace.round,trace.trace,trace.answer,trace.score],
        [r.index,r.round,r.trace_sha256,r.receipt.sha256,expected[arm][r.index][r.round-1]]);
      assert.equal(trace.interactive,false);
      assert.ok(!seen.has(trace.trace));
      seen.add(trace.trace);
      const gate=deliveryGate([go,py,ts][r.index],{audit:true});
      const {sha256,proposals,...result}=gate(r.answer);
      assert.deepEqual({...result,sha256:trace.answer},r.receipt);
      assert.equal(result.accepted,false);
      assert.equal(proposals.truncated,false);
      assert.ok(proposals.examples.every(x=>x.status==='survives'));
      examples+=proposals.examples.length;
    }
    assert.equal(examples,arm==='candidate'?32:27);
  }
});
test('restoring the caller exposes identical finite behavior sets charged as one, two or three warnings',()=>{
  const data=load('context-run');
  const [panel]=analyzeBlind(load('context'),data,undefined,request);
  assert.deepEqual(panel.scores.map(s=>s.computed),[95,90,85]);
  const traces=load('receipts').filter(t=>t.arm==='context-run');
  const gate=deliveryGate(go,{audit:true});
  const sets=data.runs.map((r,i)=>{
    const result=gate(r.answer);
    assert.equal(result.accepted,false);
    assert.equal(traces[i].trace,r.trace_sha256);
    assert.equal(traces[i].answer,r.receipt.sha256);
    const ids=result.proposals.examples.map(x=>x.behavior).sort();
    assert.ok(ids.every(x=>x?.length===64));
    assert.equal(new Set(ids).size,3);
    return ids;
  });
  assert.deepEqual(sets[0],sets[1]);
  assert.deepEqual(sets[1],sets[2]);
});
