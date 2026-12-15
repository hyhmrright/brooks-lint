import assert from 'node:assert/strict';
import test from 'node:test';
import { inventory } from './verify125.mjs';
import { assess } from './verify124.mjs';
import { explain } from './verify125-effects.mjs';

test('Every generated or inherited witness reproduces, including distinct positions of identical guards',()=>{
  for (const i of [0,1,2]) {
    const plan=inventory(i);
    assert.equal(new Set(plan.witnesses.map(w=>w.id)).size,[22,4,3][i]);
    for (const w of plan.witnesses) {
      const claim=plan.verify(JSON.stringify(w.example));
      assert.equal(claim.status,'verified');
      assert.equal(claim.id,w.id);
      assert.equal(claim.d,w.d);
    }
  }
  const plan=inventory(0);
  const tuple=[105,'-1','0',[4294967295],-1,0];
  assert.equal(plan.verify(JSON.stringify(tuple)).status,'verified');
  tuple[0]=81;
  assert.equal(plan.verify(JSON.stringify(tuple)).status,'wrong changed');
  tuple[2]='2';
  assert.equal(plan.verify(JSON.stringify(tuple)).status,'unknown');
});

test('Same inputs and same score can mask two distinct wrong returns',()=>{
  const plan=inventory(0);
  const batches=['0','1','-1 + 1'].map(to=>[{
    riskCode:'T5',severity:'warning',
    symptom:'`'+JSON.stringify([81,'-1',to,[4294967296],-1,Number(to==='1')])+'`',
  }]);
  const result=assess(plan,batches);
  const [different,equivalent]=explain(0,plan,result);
  assert.equal(different.rawTie,true);
  assert.equal(different.evidenceTie,true);
  assert.equal(different.different,true);
  assert.deepEqual(different.inputs,{lost:[],added:[]});
  assert.deepEqual(different.outputs,{lost:[['input limit',[4294967296],0]],added:[['input limit',[4294967296],1]]});
  assert.equal(equivalent.different,false);
});

test('Unsigned returns caught by the upstream test cannot earn credit, even at an untested input',()=>{
  const plan=inventory(1);
  assert.equal(plan.verify('[85,"x","0",[1,0],1,0]').status,'caught');
  assert.equal(plan.verify('[87,"y","x",[1,4],4,1]').status,'verified');
  assert.equal(plan.verify('[87,"y","x",[1,1],1,1]').status,'unchanged');
  assert.equal(inventory(2).verify('[33,"n < k","false",[2,3],"panic",1]').status,'verified');
});

test('Blind gate preserves lost stable hits, tied differences and falsified outputs',async()=>{
  const {results}=await import('./verify125-results.mjs');
  const panel=results();
  assert.deepEqual(panel.map(r=>r.passed),[false,false,false]);
  assert.deepEqual(panel.map(r=>r.candidate.summary.rawSpread),[10,0,5]);
  assert.deepEqual(panel.map(r=>r.candidate.summary.stable.length),[4,0,1]);
  assert.deepEqual(panel.map(r=>r.candidate.summary.union.length),[11,3,1]);
  assert.deepEqual(panel[0].gate.losses.map(x=>x.length),[0,2]);
  assert.deepEqual(panel[0].effects[1][1].duties.lost,[['output limit']]);
  assert.equal(panel[0].candidate.summary.rounds.flatMap(r=>r.rejected)[0].changed,4294967294);
  assert.equal(panel[1].candidate.summary.rawConflicts.length,3);
  assert.equal(panel[1].effects[1][0].inputs.added.length,1);
  assert.deepEqual(panel[1].effects[1][1].outputs,{lost:[],added:[]});
  assert.equal(panel[1].extra[1].summary.rounds.flatMap(r=>r.rejected)[0].changed,2);
  assert.equal(panel[2].candidate.summary.rounds.flatMap(r=>r.rejected)[0].changed,'panic');
  assert.deepEqual(panel.map(r=>r.candidate.summary.pending),[4,3,5]);
  assert.deepEqual(panel.map(r=>r.extra[1].summary.pending),[2,3,3]);
});
