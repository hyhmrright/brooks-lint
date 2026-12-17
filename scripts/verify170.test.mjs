import assert from 'node:assert/strict';
import test from 'node:test';
import { load } from './equivalence-panel.mjs';
import { results } from './verify170-results.mjs';
import { identifiers,wider } from './verify167-panel.mjs';
import { fresh,trial } from './verify169-panel.mjs';
import { isolate } from './verify170-isolate.mjs';
import { check,verifyProposal } from '../skills/brooks-test/scripts/check-witness.mjs';
import { discover } from './verify166-probes.mjs';

test('mixed edits motivate isolated witnesses without changing report groups or score',()=>{
  const panel=trial('block');
  for (const [i,p] of fresh.entries()) {
    const {config}=panel[i];
    const original=check(config);
    const {initial,proofs,audit}=isolate(config,original.groups);
    assert.deepEqual(initial.unresolved,[i?'reject invalid':'accept valid']);
    assert.deepEqual(proofs.map(t=>t[3]),[[i?3:100]]);
    assert.equal(verifyProposal(p.config,proofs[0]).status,'survives');
    assert.deepEqual(audit.unresolved,[]);
    assert.equal(Object.keys(audit.isolated).length,2);
    assert.deepEqual(audit.mixed,initial.mixed);
    assert.deepEqual(check(config),original);
  }
});

test('two independent proofs required when the wider ISSN scope retains only a mixed edit',()=>{
  const c=identifiers[1].config;
  const config={...c,controls:c.controls.concat(wider[1])};
  const {groups}=discover(config,{checksum:true});
  const {initial,proofs,audit}=isolate(config,groups);
  assert.equal(initial.unresolved.length,2);
  assert.deepEqual(proofs.map(t=>t[3]),[[264],[12]]);
  assert.deepEqual(audit.unresolved,[]);
  const wide={...config,controls:config.controls.concat([[[264],true]])};
  assert.throws(()=>isolate(wide,groups));
});

test('unisolated subrules remain pending even when a mixed edit changes their outputs',()=>{
  const c={...fresh[1].config,range:[0,6]};
  const groups={mixed:[[1250,'i % 2 == 0','i % 3 == 0',[2],true,false]]};
  const {audit}=isolate(c,groups,x=>'value '+x);
  assert.ok(audit.unresolved.includes('value 2'));
  assert.ok(!audit.isolated['value 2']);
});

test('freeze every round including HTTPS fallbacks and independent discoveries beyond the probes',()=>{
  const data=load('verify170','e86e1923b8760c23604856860bb38c92e996ad0267fa5061a8a0935c6b232ab3');
  assert.deepEqual(data.block.locks,data.compact170.locks);
  const rows=results(data);
  assert.ok(rows.every(r=>r.strict && !r.invalid));
  for (const [arm,expected] of [
    ['separate',[3,48,12,57,0,2322846,249145,10]],
    ['block',[5,48,0,57,21,1113678,225485,5]],
    ['compact170',[4,48,0,57,21,1164494,198880,0]]
  ]) {
    const batch=rows.filter(r=>r.arm===arm);
    assert.equal(batch.reduce((n,r)=>n+r.referenceLabels,0),25);
    const losses=batch.flatMap(r=>r.missingLabels.map(label=>[r.i,r.round,label]));
    const odd=round=>[3,round,'reject invalid'];
    assert.deepEqual(losses,arm==='separate'?[]:[
      [2,3,'century exception'],odd(1),...(arm==='compact170'?[odd(2)]:[]),odd(3)
    ]);
    const totals=['httpsFallback','expected','missing','paired','lost','tokens','uncached']
      .map(k=>batch.reduce((n,r)=>n+Number(r[k]),0));
    const spread=Math.max(...data[arm].locks.map((_,i)=>{
      const scores=batch.filter(r=>r.i===i).map(r=>r.score);
      return Math.max(...scores)-Math.min(...scores);
    }));
    assert.deepEqual([...totals,spread],expected);
    if (arm!=='separate') {
      assert.ok(batch.every(r=>r.pending===0 && r.proofs===0));
      assert.equal(batch.reduce((n,r)=>n+r.mixed,0),15);
    }
  }
});
