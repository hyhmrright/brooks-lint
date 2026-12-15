import { panel } from './typed112-panel.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { inventory, evaluate, compare, data } from './typed112-ledger.mjs';
import { retain } from './edit111-ledger.mjs';
import { observations } from './edit111-panel.mjs';
import { catalog } from './edit111-execute.mjs';
import { history } from './typed112-history.mjs';
import { anchored } from './typed112-recheck.mjs';

const [words,clamp,control] = [0,1,2].map(i=>inventory(i));
const span = w=>JSON.stringify(w.example);
const finding = w=>({severity:'warning',riskCode:'T5',symptom:'`'+span(w)+'`'});

test('Typed observations partition caught, equivalent and distinct survivors',()=>{
  assert.deepEqual(data.map(p=>[p.skipped,p.rows.filter(r=>r.caught).length,
    p.rows.filter(r=>!r.caught&&!r.delta.length).length]),[[0,5,0],[1,7,1],[0,4,0]]);
  for (const p of [words,clamp,control]) {
    for (const w of p.witnesses) assert.equal(p.verify(span(w)).status,'verified');
  }
  const clean = evaluate(control,[[],[],[]]);
  assert.equal(compare(control,clean,clean,false).accepted,true);
  const r=data[2].rows[0];
  const caught=control.verify(JSON.stringify([r.line,r.original,r.changed,[1,0],1,0]));
  assert.equal(caught.status,'caught');
  assert.ok(caught.rejected);
});

test('Equal scores fail on different behavior despite identical duty and first example',()=>{
  const [a,b]=words.witnesses.map(finding);
  const arm=evaluate(words,[[a],[b],[a]]);
  assert.equal(arm.spread,0);
  assert.equal(arm.same,true);
  assert.deepEqual(arm.classCollisions,[[1,2],[2,3]]);
  assert.equal(compare(words,arm,arm,false).accepted,false);
  const stable=evaluate(words,[[a],[a],[a]]);
  assert.equal(compare(words,arm,stable,false).losses.classes.length,1);
});

test('Equivalent replacements keep provenance without duplicate charges or recall loss',()=>{
  const examples=words.witnesses.slice(-3);
  const mixed=evaluate(words,examples.map(w=>[finding(w)]));
  const repeat=evaluate(words,examples.map(()=>[finding(examples[0])]));
  assert.equal(mixed.classes.length,1);
  assert.equal(mixed.exact.length,3);
  assert.deepEqual(mixed.provenance[0].rounds,[1,2,3]);
  assert.equal(compare(words,mixed,repeat,false).accepted,true);
  const history=retain(words,null,examples.map(span));
  assert.throws(()=>retain(clamp,history,[]),/scope/);
  assert.equal(retain(words,history,[]).provenance.length,1);
});

test('Wrong output, unknown text and domain misses cannot enter verified history',()=>{
  const tuple=clamp.witnesses[0].example;
  const bad=[{5:99},{2:'arbitrary()'},{3:[7]}].map(p=>JSON.stringify(Object.assign([...tuple],p)));
  assert.deepEqual(bad.map(s=>clamp.verify(s).status),['wrong changed','unknown','outside']);
  assert.equal(retain(clamp,null,bad).provenance.length,0);
  const changed=structuredClone(data[0]);
  changed.rows[0].delta.reverse();
  assert.throws(()=>inventory(0,changed));
});

test('Historical Python parentheses preserve full finite behavior within each axis',()=>{
  const rows=observations[1].flatMap((o,j)=>o.caught||!o.differences.length?[]:
    [[catalog[1][j].d,o.differences,o.outputs]]);
  assert.equal(rows.length,4);
  assert.deepEqual(rows[0],rows[1]);
  assert.deepEqual(rows[2],rows[3]);
  assert.notDeepEqual(rows[0][1],rows[2][1]);
});


test('Class history exposes missing evidence at unchanged scores without crediting automatic hits',()=>{
  const [a,b]=words.witnesses.map(finding);
  const arm=evaluate(words,[[a],[b],[a,b]]);
  const view=history(words,arm);
  assert.deepEqual(view.map(row=>row.slice(0,2).map(e=>e.source)),
    [['current','automatic'],['retained','current'],['current','current']]);
  assert.deepEqual(view[2][0].rounds,[1,3]);
  assert.equal(view[2].filter(e=>e.source==='automatic').length,3);
  assert.equal(view[2].at(-1).edits.length,3);
});

test('A quoted message alone cannot collapse unrelated findings',()=>{
  const f={riskCode:'T1',severity:'suggestion',symptom:'All cases emit the same `incorrect interleave result`.'};
  assert.ok(anchored(2,f));
  assert.ok(!anchored(1,f));
  assert.ok(!anchored(2,{...f,riskCode:'T5'}));
  assert.ok(!anchored(2,{...f,severity:'warning'}));
  assert.ok(!anchored(2,{...f,symptom:'The message is `incorrect interleave result`.'}));
  assert.ok(!anchored(2,{...f,symptom:'These are not the same `incorrect interleave result`.'}));
});

test('The frozen comparison keeps behavior drift visible even with constant scores',()=>{
  const results=panel();
  assert.deepEqual(results.map(p=>p.accepted),[false,false,false]);
  assert.deepEqual(results.map(p=>p.guided.classCollisions.length),[2,2,0]);
  assert.deepEqual(results.map(p=>p.losses.stableClasses.length),[0,1,0]);
  assert.deepEqual(results.map(p=>p.blind.rejected+p.guided.rejected),[3,0,0]);
  for (const p of results) {
    assert.equal(p.blind.spread,0);
    assert.equal(p.guided.spread,0);
    assert.equal(p.losses.union.length,0);
    assert.ok(p.checks.slice(0,2).every(c=>c.arithmeticErrors===0 && c.spread!==null));
  }
});

test('Exhaustive repeat preserves all classes but exposes arithmetic and unmatched T1 wording',()=>{
  const results=panel();
  assert.deepEqual(results.map(p=>p.secondary),[false,true,false]);
  assert.deepEqual(results.map(p=>p.checks[2].arithmeticErrors),[1,0,0]);
  assert.deepEqual(results.map(p=>p.repeats[2].arm.verified),[21,9,0]);
  assert.deepEqual(results[2].repeats[2].unresolved,[1,0,0]);
  for (const {repeats} of results) {
    const r=repeats[2];
    assert.ok(r.all && r.arm.sameClasses && !r.arm.rejected);
    assert.ok(r.history.flat().every(e=>e.source==='current'));
  }
});
