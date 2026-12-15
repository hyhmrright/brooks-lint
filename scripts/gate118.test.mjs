import test from 'node:test';
import assert from 'node:assert/strict';
import { domain,oracle } from './gate118-design.mjs';
import { inventory,splitTies,data } from './gate118-ledger.mjs';

test('Equal scores distinguish verified drift from an unresolved change without borrowing history',()=>{
  const rounds=[['a'],['b'],['b']].map(classes=>({direct:{classes},cumulative:{classes:['a','b']}}));
  const ties=splitTies({rounds,rawConflicts:[[1,2],[2,3]]});
  assert.deepEqual(ties,[
    {a:1,b:2,lost:['a'],gained:['b'],verifiedDrift:true},
    {a:2,b:3,lost:[],gained:[],verifiedDrift:false},
  ]);
});

test('Each frozen grid distinguishes caught changes and replays surviving examples',()=>{
  for(const i of [0,1,2]){
    const plan=inventory(i);
    assert.equal(domain(i).length,[225,45,15][i]);
    assert.equal(new Set(plan.witnesses.map(w=>w.id)).size,[3,6,7][i]);
    for(const {id,example} of plan.witnesses) {
      const result=plan.verify(JSON.stringify(example));
      assert.equal(result.status,'verified');
      assert.equal(result.id,id);
      assert.equal(plan.verify(JSON.stringify([...example.slice(0,5),example[4]])).status,'wrong changed');
    }
    const row=data[i].rows.find(r=>r.caught&&r.delta.length);
    const [k,y]=row.delta[0],args=domain(i)[k];
    assert.equal(plan.verify(JSON.stringify([row.line,row.original,row.changed,args,oracle(i,args),y])).status,'caught');
  }
});

test('Boundary oracles preserve signed ties, exact capacity, oversize reset and warning count',()=>{
  assert.equal(oracle(0,[-1,32]),0);
  assert.deepEqual(oracle(1,[68,'A','A']),[['A','A'],68]);
  assert.deepEqual(oracle(1,[35,'A','CCC']),[[],0]);
  assert.deepEqual(oracle(2,[false]),['false',1]);
  assert.deepEqual(oracle(2,['0']),['0',0]);
});

import { panel } from './gate118-panel.mjs';

test('Frozen comparisons keep the missed Vue class, caught division and tied Python drift visible',()=>{
  const projects=panel();
  assert.deepEqual(projects.map(p=>p.passed),[false,false,false]);
  const [go,python,vue]=projects;
  assert.deepEqual(go.candidate.rejected,['caught','caught']);
  assert.equal(go.candidate.rawSpread,6);
  assert.equal(python.candidate.rawSpread,0);
  assert.deepEqual(python.candidate.ties.map(t=>t.verifiedDrift),[false,true,true]);
  assert.equal(vue.losses[0].length,1);
  assert.equal(vue.retentionFailures,1);
  for(const p of projects) assert.deepEqual(p.candidate.scores,[null,null,null]);
});
