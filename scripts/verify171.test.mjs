import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './equivalence-panel.mjs';
import { isolation } from './verify170-panel.mjs';
import { audit } from './verify171-audit.mjs';
import { compare } from './verify171-results.mjs';

const totals=rows=>['strict','invalid','probes','missing','paired','rawLost','lost',
  'labels','rawAbsent','absent','tokens','uncached'].map(k=>rows.reduce((n,r)=>n+Number(r[k]),0));

test('host recovers paired evidence without editing or certifying the original answers',()=>{
  const data=load('verify170','e86e1923b8760c23604856860bb38c92e996ad0267fa5061a8a0935c6b232ab3');
  const original=structuredClone(data.compact170);
  const rows=compare(data,true).filter(r=>r.arm==='compact170');
  assert.deepEqual(totals(rows),[12,0,48,0,57,21,0,25,4,0,1164494,198880]);
  assert.deepEqual(data.compact170,original);
  const {config}=isolation('compact170')[0];
  assert.throws(()=>audit(config,original.locks[0],{...original.records[0],checks:[]}),/strict/);
});

test('fresh sessions retain all rounds, including behaviors missed by both assisted arms',()=>{
  const rows=compare(load('verify171','cf56be4c734133d2b9029b45e20d9ec7d052ff021ce4e75c3a2bde263b9bf40d'));
  for (const [arm,scores,expected] of [
    ['separate',[85,85,85,65,65,80],[6,0,27,5,39,0,0,12,0,0,1125579,132184]],
    ['block',[90,90,90,80,80,80],[6,0,27,0,39,17,12,12,3,0,552933,114365]],
    ['lean171',[90,90,90,85,85,85],[6,0,27,0,39,20,11,12,0,0,503156,109492]]
  ]) {
    const batch=rows.filter(r=>r.arm===arm);
    assert.deepEqual(batch.map(r=>r.score),scores);
    assert.deepEqual(totals(batch),expected);
  }
});
