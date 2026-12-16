import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inventory, usage, results } from './verify134-results.mjs';

test('finite controls distinguish surviving and caught edits on both new scopes',()=>{
  for(const i of [0,1]) {
    const plan=inventory(i);
    assert.equal(plan.active.length,i?5:3);
    for(const w of plan.witnesses)
      assert.equal(plan.verify(JSON.stringify(w.example)).status,'verified');
  }
  assert.equal(inventory(0).verify('[360,"0","1",[1,"AB"],["A","B"],["B"]]').status,'caught');
  assert.equal(inventory(1).verify(JSON.stringify([73,'Math.floor(1.1 * minLength) + 1','100',[0,'xsmall'],1,100])).status,'caught');
});

test('reading instructions or scoring alone does not count as successful replay',()=>{
  const event=(command,results,exit_code=0)=>({type:'item.completed',item:{type:'command_execution',
    command,exit_code,aggregated_output:JSON.stringify({results,issues:[],score:95})}});
  const cmd='node scripts/check-witness.mjs';
  const rows=[{status:'survives',checks:[[[0,0],[0,0]]]}];
  assert.deepEqual(usage([event('cat scripts/check-witness.mjs',rows),event(cmd,[]),event(cmd,rows,1)]),
    {replay:false,preflight:false});
  assert.deepEqual(usage([event(cmd,rows)]),{replay:true,preflight:true});
});

test('a small spread cannot settle a comparison with unresolved evidence',()=>{
  const panels=results();
  assert.deepEqual(panels.map(xs=>xs.length),[4,4,3,3,3]);
  assert.equal(panels[1][0].spread,25);
  assert.equal(panels[1][2].spread,40);
  const s2=panels[3][1];
  assert.equal(s2.spread,0);
  assert.ok(s2.pending && s2.ties.length);
  assert.equal(s2.passed,false);
  for(const row of panels.flat()) {
    if(row.pending || row.rejected.length || row.ties.length || row.spread===null ||
       row.spread>5 || row.lostAcrossArms.some(Boolean)) assert.equal(row.passed,false);
  }
});
