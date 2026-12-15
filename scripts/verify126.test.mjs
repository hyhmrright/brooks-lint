import assert from 'node:assert/strict';
import test from 'node:test';
import { inventory } from './verify126.mjs';

test('A strict cutoff at the calculated estimate does not reject equality',()=>{
  const plan=inventory(0);
  const claim=plan.verify('[104,"> 0xffffffff","> 0xfffffffe",[3681400511],4294967294,-1]');
  assert.equal(claim.status,'wrong changed');
  assert.equal(claim.changed,4294967294);
  assert.equal(plan.verify('[105,"-1","0",[3681400512],-1,0]').status,'verified');
});

test('A changed branch can return the same minimum, and a truncated length is already tested',()=>{
  const plan=inventory(1);
  assert.equal(plan.verify('[142,">",">=",[1,1],1,1]').status,'unchanged');
  assert.equal(plan.verify('[142,"int64(length)","int64(uint32(length))",[1,4294967296],1,0]').status,'caught');
  assert.equal(plan.verify('[143,"limit","uint32(uint16(limit))",[65536,4294967295],65536,0]').status,'verified');
});

test('Shared expectations can mask an edit, but an independent expected value still catches it',()=>{
  const plan=inventory(2);
  assert.equal(plan.verify('[137,"<","<=",[60],2,1]').status,'verified');
  assert.equal(plan.verify('[137,"<","<=",[59],1,1]').status,'unchanged');
  assert.equal(plan.verify('[146,"5","4",[16777216],5,4]').status,'caught');
  for(const i of [0,1,2]) {
    const p=inventory(i);
    for(const w of p.witnesses) assert.equal(p.verify(JSON.stringify(w.example)).status,'verified');
  }
});

test('Matching totals do not certify recall or identical boundary diagnoses',async()=>{
  const { results }=await import('./verify126-results.mjs');
  const panel=results();
  assert.deepEqual(panel.map(r=>r.passed),[false,false,false]);
  assert.deepEqual(panel.map(r=>r.candidate.summary.rawSpread),[5,0,20]);
  assert.deepEqual(panel.map(r=>r.gate.losses.map(xs=>xs.length)),[[2,1],[1,1],[0,0]]);
  assert.deepEqual(panel.map(r=>r.candidate.summary.pending),[2,5,3]);
  for(const r of panel) {
    const ties=r.candidate.differences.filter(d=>d.rawTie);
    assert.ok(ties.length && ties.every(d=>d.lost.length || d.added.length));
  }
});
