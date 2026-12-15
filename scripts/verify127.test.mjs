import assert from 'node:assert/strict';
import test from 'node:test';
import { inventory } from './verify127.mjs';

test('S2 transition and band value fail independently while equivalent edits share an effect',()=>{
  const plan=inventory(2);
  const check=(line,from,to,n,y,z)=>plan.verify(JSON.stringify([line,from,to,[n],y,z]));
  const edge=check(137,'<','<=',60,2,1);
  const band=check(138,'1','2',59,1,2);
  assert.equal(edge.status,'verified');
  assert.equal(band.status,'verified');
  assert.equal(check(137,'<','<=',59,1,1).status,'unchanged');
  assert.equal(check(138,'1','2',60,2,2).status,'unchanged');
  assert.notEqual(edge.id,band.id);
  const shifted=check(137,'60','61',60,2,1);
  assert.equal(shifted.status,'verified');
  assert.equal(shifted.id,edge.id);
});

test('The first oversized bucket masks a decrement error, the next exposes it',()=>{
  const plan=inventory(3);
  const check=(n,z)=>plan.verify(JSON.stringify([148,'steps - 1','idx - 1',[n],19,z]));
  assert.equal(check(33554433,19).status,'unchanged');
  assert.equal(check(67108865,20).status,'verified');
  assert.equal(check(67108865,21).status,'wrong changed');
  assert.equal(plan.verify('[147,">=",">",[33554433],19,20]').status,'caught');
  for(const w of plan.witnesses) assert.equal(plan.verify(JSON.stringify(w.example)).status,'verified');
});

test('Moving the limit down one still leaves a strict comparison false at equality',()=>{
  const result=inventory(1).verify('[142,"int64(limit)","int64(limit)-1",[32768,32767],32767,32768]');
  assert.equal(result.status,'wrong changed');
  assert.equal(result.changed,32767);
});

test('Five-point spreads can coexist with lost effects and conflicting tied reports',async()=>{
  const {results}=await import('./verify127-results.mjs');
  const first=results(), last=results(undefined,true);
  assert.equal(first[2].candidate.summary.rawSpread,25);
  assert.deepEqual(last.map(r=>r.candidate.summary.rawSpread),[5,5,5,5]);
  assert.deepEqual(last.map(r=>r.gate.losses.map(xs=>xs.length)),[[0,1],[0,0],[4,1],[1,0]]);
  assert.deepEqual(last.map(r=>r.candidate.summary.rawConflicts.length),[0,1,0,1]);
  assert.deepEqual(last[1].candidate.summary.rejected,['wrong changed']);
  assert.ok([...first,...last].every(r=>!r.passed));
});
