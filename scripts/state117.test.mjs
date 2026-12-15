import assert from 'node:assert/strict';
import test from 'node:test';
import { planFor, replay } from './state117.mjs';

test('Rejection state and exception are checked together',()=>{
  const plan=planFor(1);
  const tuple=plan.witnesses[0].example;
  const verify=t=>plan.verify(JSON.stringify(t)).status;
  assert.equal(verify(tuple),'verified');
  assert.equal(verify([...tuple.slice(0,5),[[],false]]),'wrong changed');
  assert.equal(verify([...tuple.slice(0,5),tuple[4]]),'wrong changed');
  assert.equal(verify([tuple[0],tuple[1],'raise RuntimeError(msg)',...tuple.slice(3)]),'unknown');
});

test('Explicit separator variants share observed behavior only within the grid',()=>{
  const plan=planFor(2);
  const variants=plan.witnesses.filter(w=>w.d===1);
  assert.equal(variants.length,3);
  assert.equal(new Set(variants.map(w=>w.id)).size,1);
  const [line,from,to,[name,separator],before,after]=variants[0].example;
  assert.equal(separator,'_');
  assert.equal(plan.verify(JSON.stringify([line,from,to,[name],before,after])).status,'wrong changed');
});

test('Replay distinguishes intercepted edits from unmatched and verified tuples',()=>{
  const outcomes=replay().map(p=>p.arms.map(arm=>
    ['verified','caught','unknown','unresolved'].map(s=>arm.filter(r=>r.status===s).length)));
  assert.deepEqual(outcomes,[[[2,0,7,0],[3,0,6,0]],[[4,1,5,0],[2,0,7,1]]]);
});
