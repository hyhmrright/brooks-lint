import assert from 'node:assert/strict';
import test from 'node:test';
import { inventory as go } from './verify127.mjs';
import { inventory } from './verify130.mjs';

test('A changed branch at equality need not change the returned minimum',()=>{
  const plan=go(1);
  const check=(to,x,y,z)=>plan.verify(JSON.stringify([142,'int64(limit)',to,[32768,x],y,z]));
  assert.equal(check('int64(limit)-1',32768,32768,32768).status,'unchanged');
  assert.equal(check('int64(limit)-1',32767,32767,32768).status,'wrong changed');
  assert.equal(check('int64(limit)+1',32769,32768,32769).status,'verified');
});

test('Widening the isolated zero case exposes a distinct first-positive failure',()=>{
  const plan=go(2);
  const check=n=>plan.verify(JSON.stringify([133,'n == 0','n <= 1',[n],n,0]));
  assert.equal(check(0).status,'unchanged');
  assert.equal(check(1).status,'verified');
  assert.notEqual(check(1).id,plan.verify('[138,"1","0",[1],1,0]').id);
});

test('A changed helper can still satisfy the public assertion',()=>{
  const {verify}=inventory(0);
  assert.equal(verify('[175,"1","0",[0],1,0]').status,'verified');
  assert.equal(verify('[175,"1","2",[0],1,2]').status,'caught');
  assert.equal(verify('[174,"<","<=",[1],1,1]').status,'unchanged');
});

test('Path order and retained empty components are separately observable',()=>{
  const {verify}=inventory(1);
  assert.equal(verify('[13,"paths","paths.reverse()",["hello/world"],["hello","world"],["world","hello"]]').status,'verified');
  assert.equal(verify('[13,"paths","paths.filter(Boolean)",["//hello"],["","hello"],["hello"]]').status,'caught');
  for(const i of [0,1]) {
    const plan=inventory(i);
    for(const w of plan.witnesses) assert.equal(plan.verify(JSON.stringify(w.example)).status,'verified');
  }
});

test('Retaining more effects does not settle ties or guarantee stable recall',async()=>{
  const {repeats,holdouts}=await import('./verify130-results.mjs');
  const goRuns=repeats(), newRuns=holdouts();
  const s2=goRuns[2];
  assert.equal(s2.baseline.summary.union.length,9);
  assert.equal(s2.candidate.summary.union.length,14);
  assert.deepEqual(s2.gate.losses.map(xs=>xs.length),[0,1]);
  assert.deepEqual(newRuns.map(x=>x.candidate.summary.rawSpread),[5,10]);
  for(const r of [...goRuns,...newRuns]) {
    assert.ok(r.candidate.summary.rawConflicts.length);
    assert.equal(r.passed,false);
  }
});

// Reviewed after collection. Do not extend the frozen catalog with this edit.
test('A split that changes an internal empty component also breaks both Hono controls',()=>{
  const changed=path=>{
    const paths=path.split(/(?<=\w)\/+/);
    if(paths[0]==='') paths.shift();
    return paths;
  };
  assert.deepEqual(changed('hello//world'),['hello','world']);
  assert.deepEqual(changed('/'),['/']);
  assert.deepEqual(changed('/hello'),['/hello']);
});
