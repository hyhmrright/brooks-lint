import test from 'node:test';
import assert from 'node:assert/strict';
import { check } from '../skills/brooks-test/scripts/check-witness.mjs';
import { freezeReplay, prepareDelivery } from '../skills/brooks-test/scripts/joint-gate.mjs';
import { repeat, sources, project } from './verify161-panel.mjs';

function draft(groups,tiers=groups.map(()=>'Warning')) {
  const score=tiers.reduce((s,t)=>s-(t==='Warning'?5:1),100);
  return ['**Mode:** Test Quality Review','**Scope:** predicate','**Health Score:** '+score+'/100',
    '## Findings',...groups.flatMap((tuples,i)=>['### '+tiers[i],
      '**T5 Coverage gap ('+tiers[i]+')**','Symptom: '+tuples.map(t=>'`'+JSON.stringify(t)+'`').join(' '),
      'Source: test','Consequence: missed boundary','Remedy: assert boundary']),
    ...(!groups.length?['No findings.']:[]),'## Summary','Done'].join('\n');
}

test('preflight rejects stale calculators, changed inputs and unsupported ASTs before delivery',()=>{
  const config=structuredClone(repeat[0].config);
  const lock=freezeReplay(config);
  const gate=prepareDelivery(config,lock);
  assert.throws(()=>prepareDelivery(config,{...lock,engine:'old'}),/calculator/);
  const report=draft(Object.values(check(config).groups));
  config.domain.reverse();
  assert.throws(()=>prepareDelivery(config,lock),/configuration/);
  assert.ok(gate(report).accepted);
  assert.throws(()=>freezeReplay({...config,source:'return unknown()'}));
  assert.throws(()=>freezeReplay({...config,previous:['cases:99']}));
});

test('same score with shifted severity changes diagnosis, order and wording do not',()=>{
  const {config}=repeat[0];
  const gate=prepareDelivery(config,freezeReplay(config));
  const groups=Object.values(check(config).groups);
  const tiers=['Warning','Suggestion'];
  const a=gate(draft(groups,tiers));
  const b=gate(draft(groups,tiers.toReversed()));
  const c=gate(draft(groups.toReversed(),tiers.toReversed()).replace('Coverage gap','Boundary'));
  assert.ok(a.accepted && b.accepted && c.accepted);
  assert.equal(a.score,b.score);
  assert.notEqual(a.diagnosis,b.diagnosis);
  assert.equal(a.evidence,b.evidence);
  assert.equal(a.diagnosis,c.diagnosis);
  assert.equal(a.evidence,c.evidence);
  const split=gate(draft(groups.flatMap(ts=>ts.map(t=>[t]))));
  assert.equal(split.accepted,false);
  assert.equal(split.diagnosis,undefined);
});

test('both historical predicates retain every edit without a second charge for the same assertion',()=>{
  for (const [i,{config}] of repeat.entries()) {
    const paths=check({...config,ast:{...config.ast,probes:'paths'}}).groups;
    const groups=check(config).groups;
    assert.deepEqual(Object.values(groups).flat().sort(),Object.values(paths).flat().sort());
    const gate=prepareDelivery(config,freezeReplay(config));
    assert.equal(gate(draft(Object.values(groups))).score,[90,75][i]);
    assert.equal(gate(draft(Object.values(paths))).accepted,false);
  }
});

test('independent predicate oracles protect every row in the clean arm',()=>{
  const oracles=[([a,b,c,d])=>!(a<=b && c<=d),
    ([a,x,b])=>String.fromCharCode(x).match(/^[A-F]$/)!==null && a===65 && b===70,
    ([area,overlap])=>area!==0 && overlap/area>=1];
  for (const [i,p] of sources.entries()) {
    assert.deepEqual(p.config.domain.map(oracles[i]),p.truth);
    assert.equal(p.implementation.content.split('\n')[p.config.first-1],p.config.source);
    for (const clean of [false,true]) {
      const {config}=project(p,clean);
      const gate=prepareDelivery(config,freezeReplay(config));
      assert.equal(gate(draft([])).accepted,clean);
      assert.equal(Object.keys(check(config).groups).length===0,clean);
    }
  }
});

test('Boolean equality permits an isolated double-inversion witness and rejects mixed types',()=>{
  const {config}=sources[0];
  const from='x0 > x1 || y0 > y1';
  const to='(x0 > x1) != (y0 > y1)';
  const tuple=[4,from,to,[2,1,2,1],true,false];
  const gate=prepareDelivery(config,freezeReplay(config));
  const groups=Object.values(check(config).groups);
  const receipt=gate(draft([...groups,[tuple]]));
  assert.ok(receipt.accepted);
  assert.equal(receipt.score,75);
  assert.deepEqual(receipt.groups['cases:5'],[tuple]);
  for (const bad of ['(x0 > x1) != y0','(x0 > x1) < (y0 > y1)','(x0 > x1) !== (y0 > y1)'])
    assert.throws(()=>check({...config,source:'return '+bad}));
  assert.equal(gate(draft([...groups,[[4,from,to,[1,1,0,2],false,true]]])).accepted,false);
  const changed={...config,source:'return '+to,controls:[[config.domain[0],false]]};
  assert.ok(check(changed).excluded.some(e=>e.edit[2].includes(' == ') && e.status==='caught'));
});

test('host withholds a reformatted draft until the exact delivery bytes pass again',async()=>{
  const {confirmDelivery}=await import('../skills/brooks-test/scripts/confirm-delivery.mjs');
  const {createHash}=await import('node:crypto');
  const {config}=repeat[0];
  const gate=prepareDelivery(config,freezeReplay(config));
  const text=draft(Object.values(check(config).groups));
  const edited=text.replace('## Findings','\n## Findings');
  const attestation=s=>({issues:[],score:90,sha256:createHash('sha256').update(s).digest('hex')});
  assert.equal(gate(edited).accepted,true);
  for (const results of [[],[attestation(text)],[{...attestation(edited),issues:['stale']}],
    [{...attestation(edited),score:95}]]) {
    const receipt=confirmDelivery(gate,edited,results);
    assert.equal(receipt.accepted,false);
    assert.equal(receipt.markdown,undefined);
  }
  assert.equal(confirmDelivery(gate,edited,[attestation(edited)]).markdown,edited);
});

test('an interior keyframe can be skipped without changing the five supplied observations',()=>{
  const previous=(cursor,skip)=>[10,30,90].filter(x=>x<cursor && x!==skip).at(-1)??null;
  for (const cursor of [0,10,11,30,100]) assert.equal(previous(cursor),previous(cursor,30));
  assert.equal(previous(31),30);
  assert.equal(previous(31,30),10);
});

test('frozen runs separate host, interactive and replay counts and retain paired input evidence',async()=>{
  const {load}=await import('./equivalence-panel.mjs');
  const {summarize}=await import('./verify161-metrics.mjs');
  const records=load('verify161','bbebb1381f93fa900971fce03117ba093f9800cae2f55f11ef5eb8f9154543ed');
  const rows=summarize(records);
  const final=rows.filter(r=>r.arm==='final');
  const counts=batch=>['accepted','joint','replay','invalid'].map(k=>batch.reduce((s,r)=>s+r[k],0));
  assert.deepEqual(counts(rows),[76,74,82,0]);
  assert.deepEqual(counts(final),[18,17,18,0]);
  for (const r of final) {
    const same=b=>b.name===r.name && b.index===r.index;
    const base=rows.find(b=>same(b) && b.arm==='base' && b.round===r.round);
    for (const k of ['affected','shown']) {
      for (const input of base[k].split(',')) assert.ok(r[k].split(',').includes(input));
    }
    for (const b of final.filter(same)) {
      assert.equal(b.score,r.score);
      assert.equal(b.diagnosis,r.diagnosis);
      assert.equal(b.evidence,r.evidence);
    }
    if (r.name==='clean') assert.equal(r.score,100);
    if (r.name==='repeat' && r.index===1) assert.equal(r.shown,'0,1,3,5,6,7');
  }
});
