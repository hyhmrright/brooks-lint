import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { check } from '../skills/brooks-test/scripts/check-witness.mjs';
import { deliveryGate } from '../skills/brooks-test/scripts/deliver.mjs';

const load=name=>JSON.parse(readFileSync('evals/codex/verify156-'+name+'.json'));
const [iris]=load('controls');
iris.ast.probes='threshold';
const drafts=load('context-run').runs.map(r=>r.answer);
const gate=deliveryGate(iris);
const extra=tuple=>drafts[1].replace('Both preserve','`'+JSON.stringify(tuple)+'` Both preserve');

test('one threshold groups by required outcome and preserves all three edits',()=>{
  const {groups}=check(iris);
  assert.deepEqual(Object.keys(groups),['accept','reject']);
  assert.equal(groups.accept.length,1);
  assert.equal(groups.reject.length,2);
  assert.deepEqual(drafts.map(d=>gate(d).score),[undefined,90,undefined]);
  assert.equal(gate(drafts[1].replace(/ and `\[45,"min","1".*?\]`/,'')).accepted,false);
  assert.equal(gate(drafts[1].replace('90/100','95/100')).accepted,false);
  assert.deepEqual(check({...iris,history:groups}).issues,[]);
});

test('open threshold proposals need a unique edit, correct direction, controls and outputs',()=>{
  const tuple=[45,'min','min - 2',['a',3],false,true];
  const receipt=gate(extra(tuple));
  assert.equal(receipt.score,90);
  assert.deepEqual(receipt.groups.reject.at(-1),tuple);
  const next={...iris,history:receipt.groups};
  assert.deepEqual(check(next).groups,receipt.groups);
  assert.equal(deliveryGate(next)(drafts[1]).accepted,false);
  assert.equal(deliveryGate(next)(extra(tuple)).score,90);
  const covered=check({...next,controls:[...iris.controls,[['a',3],false]]});
  assert.deepEqual(covered.issues,[]);
  assert.equal(covered.retention.at(-1).status,'caught');
  assert.equal(covered.groups.reject.length,1);
  for(const bad of [
    [45,'min','min - 2',['a',3],true,false],
    [45,'min','min - 2',['a',4],false,true],
    [45,'min','min - 2',['a',1],true,false],
    [45,'min','min + 2',['a',1],true,false],
    [45,'min','min + 1',['a',1],true,false],
    [45,'min','1',['ab',3],false,true],
    [45,'min','f()',['a',2],false,true],
    [45,'>= min','!= min',['a',2],false,true],
  ]) assert.equal(gate(extra(bad)).accepted,false,JSON.stringify(bad));
  assert.match(gate(extra([45,'>= min','!= min',['a',2],false,true])).issues[0],/ambiguous/);
});

test('threshold discovery respects reversed inequalities and actual controls across languages',()=>{
  for (const [language,expr] of [['typescript','s.length'],['python','len(s)'],['go','len(s)']]) {
    const ast={...iris.ast,params:['s','n'],language};
    for(const op of ['<','<=','>','>=']) {
      const config={...iris,ast,source:'return '+expr+' '+op+' n',
        controls:[[['abc',1],op.startsWith('>')]]};
      const {groups}=check(config);
      assert.equal(groups.accept.length+groups.reject.length,3);
      for(const [key,tuples] of Object.entries(groups))
        for(const t of tuples) assert.equal(t[4],key==='accept');
    }
    assert.throws(()=>check({...iris,ast,source:'return '+expr+' + n'}));
  }
});

test('JSON-only hosts get the same draft digest only after a complete source replay',async()=>{
  const {spawnSync}=await import('node:child_process');
  const cli=(input,...args)=>spawnSync(process.execPath,['skills/brooks-test/scripts/check-witness.mjs',...args],
    {input,encoding:'utf8'});
  const {source,...config}=iris;
  const joint=cli(JSON.stringify(config)+'\n'+source+'\n---REPORT---\n'+drafts[1],'--joint');
  assert.equal(joint.status,0);
  const digest=JSON.parse(joint.stdout).sha256;
  assert.equal(digest,gate(drafts[1].trim()).sha256);
  const json=cli(JSON.stringify({...iris,markdown:drafts[1]}));
  assert.equal(json.status,0);
  assert.equal(JSON.parse(json.stdout).sha256,digest);
  for (const result of [cli(JSON.stringify(iris)),cli(JSON.stringify({markdown:drafts[1]}),'--format'),
    cli(JSON.stringify({...iris,markdown:drafts[1].replace('90/100','95/100')}))])
    assert.equal(JSON.parse(result.stdout).sha256,undefined);
});

test('paired Iris receipts preserve all rounds and independently recheck every delivered draft',async()=>{
  const {digest}=await import('./codex-eval.mjs');
  const {request}=await import('./verify134-design.mjs');
  const {study,instructions}=JSON.parse(readFileSync('evals/codex/verify157.json'));
  const traces=new Set();
  const audit=deliveryGate(iris,{audit:true});
  const arms=new Map();
  for(const r of study) {
    assert.equal(r.prompt_sha256,digest(request(load('context')[0])));
    assert.equal(r.commit,load('context')[0].commit);
    assert.ok(r.reads.includes('brooks-test'));
    assert.equal(traces.has(r.trace_sha256),false);
    traces.add(r.trace_sha256);
    const key=r.context+' '+r.model;
    if (!arms.has(key)) arms.set(key,[]);
    arms.get(key).push(r.round);
    const {markdown,...receipt}=audit(r.answer);
    assert.deepEqual(receipt,r.receipt);
    assert.equal(receipt.sha256,digest(r.answer));
    assert.equal(receipt.accepted,true);
    assert.equal(r.score,90);
    const extraTie=r.context==='followup' && r.round===2;
    const examples=receipt.proposals.examples;
    assert.equal(examples.length,extraTie?4:3);
    assert.equal(new Set(examples.map(e=>e.behavior)).size,3);
    if (extraTie) {
      assert.equal(receipt.groups.accept[1][2],'return len(paramValue) >= min + 1');
      assert.equal(examples[0].behavior,examples[1].behavior);
    }
    assert.equal(markdown,r.answer);
    assert.equal(receipt.score,r.score);
    assert.ok(receipt.proposals.examples.every(x=>x.status==='survives'));
    assert.deepEqual(receipt.groups.accept.slice(0,1),check(iris).groups.accept);
    assert.deepEqual(receipt.groups.reject.slice(0,2),check(iris).groups.reject);
  }
  assert.equal(study.filter(r=>r.context!=='followup' && r.interactive).length,6);
  assert.equal(study.filter(r=>r.context==='followup' && r.interactive).length,3);
  assert.equal(arms.size,5);
  for (const rounds of arms.values()) assert.deepEqual(rounds,[1,2,3]);
  assert.equal(instructions.records.length,6);
  for(const r of instructions.records) {
    assert.equal(r.commands,0);
    assert.equal(r.prompt_sha256,digest(instructions.prompt));
    assert.match(r.answer,/release:ci/);
    assert.match(r.answer,/hold/);
  }
});
