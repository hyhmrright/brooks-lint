import assert from 'node:assert/strict';
import test from 'node:test';
import { load } from './equivalence-panel.mjs';
import { panel as previous } from './verify181-panel.mjs';
import { retry } from './verify173-anchors.mjs';
import { screen,panel,prompt } from './verify182-panel.mjs';
import { reference } from './verify182-reference.mjs';
import { results,pairs } from './verify182-results.mjs';
import { prepareDelivery,freezeReplay } from '../skills/brooks-test/scripts/joint-gate.mjs';

test('batch retains Retry controls and separates provisional wording from the fixed mode',()=>{
  for(const [i,p] of panel('batch182').entries()){
    const old=panel('retry173')[i];
    assert.deepEqual(p,old);
    assert.equal(prompt(old,'retry173'),retry.prompt(old));
    const draft=prompt(p,'batch182');
    assert.match(draft,/^\*\*Mode:\*\* Test Quality Review\n\*\*Scope:\*\* SCOPE\n\*\*Health Score:\*\* N\/100$/m);
    assert.ok(!retry.prompt(p).includes('**Mode:** Test Quality Review\n'));
    for(const file of Object.keys(p.reads)) assert.equal(draft.split('nl -ba '+file+' |').length,2);
    if(i) assert.match(draft,/nl -ba runtime\/thread.go/);
  }
});

test('both projects have reachable output changes and original sibling assertions',()=>{
  assert.equal(screen.screen.length,327);
  for(const i of [0,1]){
    const ref=reference(i);
    assert.equal(ref.available,i?1:2);
    assert.equal(ref.tests.filter(t=>t.failures.length).length,i?2:3);
    const masked=structuredClone(screen.clients[i]);
    masked.outputs.fill(masked.outputs[0]);
    assert.throws(()=>reference(i,masked));
    const missing=structuredClone(screen.clients[i]);
    missing.stacks[0].frames.splice(1,missing.stacks[0].frames.length-2);
    assert.throws(()=>reference(i,missing));
  }
});

test('the unchanged gate rejects both observed Mode suffixes on a valid draft',()=>{
  const data=load('verify181','a24c527a6363fa32bd9e961e447e2ecfa217f6cb501dd7d6b0472c9b2219127d');
  const plush=previous('retry173')[0].config;
  const draft=data.records.find(r=>r.arm==='retry173' && r.i===0).answer;
  for(const suffix of [' (balanced)',' (balanced, provisional)']){
    assert.ok(draft.includes('**Mode:** Test Quality Review\n'));
    const bad=draft.replace('**Mode:** Test Quality Review','**Mode:** Test Quality Review'+suffix);
    const gate=prepareDelivery(plush,freezeReplay(plush));
    assert.equal(gate(bad).accepted,false);
    assert.equal(gate(draft).accepted,true);
  }
});

test('retain failed turns, strict receipt failures and every paired cost delta',()=>{
  const data=load('verify182','7e369ae4e78b699ceb075d39d3c03b156c2add9bac1329d33dc1745d1f6e92d2');
  const rows=results(data);
  assert.deepEqual([0,6,12].map(k=>rows.slice(k,k+6).filter(r=>r.strict).length),[4,6,5]);
  assert.deepEqual(rows.filter(r=>r.failure).map(r=>[r.arm,r.round,r.tokens]),[
    ['exact172',1,null],['batch182',3,null]
  ]);
  const retry=pairs(rows,1);
  assert.deepEqual(retry.map(p=>[p.tokens,p.uncached]),[
    [-592,-187],[-34926,4610],[-38220,-2395],[20050,-4618],[-17059,5421],[null,null]
  ]);
  assert.ok(retry.slice(0,5).every(p=>p.strict && !p.gap && !p.refuted &&
    Object.values(p.gains).every(a=>!a.length)));
  const exact=pairs(rows);
  assert.deepEqual(exact.map(p=>p.refuted),[1,1,1,null,0,null]);
  assert.deepEqual(exact.map(p=>p.gains?.namedOnExisting??null),[[],null,[],null,[],null]);
  assert.deepEqual(exact[4].gains.newInputs,['[0,-1]']);
  assert.deepEqual(exact[4].gains.namedOnNew,[2]);
  assert.ok(rows.filter(r=>r.strict).every(r=>!r.invalid && !r.recovered));
  data.records[12].cost.total--;
  assert.throws(()=>results(data));
});
