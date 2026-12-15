import assert from 'node:assert/strict';
import test from 'node:test';
import { evidenceScore } from './evidence-score.mjs';
import { holdouts, recheck } from './evidence-holdout.mjs';
import { inventory, panel } from './retain123.mjs';

const plan = inventory(0);
const finding = w => ({riskCode:'T5',severity:'warning',symptom:'`'+JSON.stringify(w.example)+'`'});
const [a,b] = plan.witnesses.map(finding);

test('Equal scores can hide disjoint evidence even when held-out unions agree', () => {
  const folds = holdouts(plan,[[a],[b],[b]]);
  assert.deepEqual(folds.map(f=>f.direct.score),[95,95,95]);
  assert.notEqual(folds[0].direct.identity,folds[1].direct.identity);
  assert.equal(new Set(folds.map(f=>f.cumulative.identity)).size,1);
  assert.deepEqual(folds.map(f=>f.retained.length),[1,1,1]);
  for (const f of folds) {
    assert.deepEqual(f.provenance.find(p=>p.id===plan.witnesses[0].id).rounds,[1]);
    assert.deepEqual(f.provenance.find(p=>p.id===plan.witnesses[1].id).rounds,[2,3]);
  }
});

test('Scope drift, changed identity and silently dropped evidence fail closed', () => {
  const {state} = evidenceScore(plan,[a]);
  assert.throws(()=>recheck(inventory(1),state,[]),/scope changed/);
  assert.throws(()=>recheck({...plan,verify:()=>({status:'unknown'})},state,[]),/identity changed/);
  assert.throws(()=>recheck({...plan,verify:s=>({...plan.verify(s),id:'other'})},state,[]),/identity changed/);
  const pending = recheck(plan,state,[{...a,symptom:'unresolved'}]);
  assert.equal(pending.cumulative.score,null);
  assert.equal(pending.retained.length,1);
});

test('Equivalent edits earn one class and never appear as prior-only when rediscovered', () => {
  const mysql = inventory(1);
  const first = mysql.witnesses[0];
  const other = mysql.witnesses.find(w=>w.id===first.id && w.edit!==first.edit);
  assert.ok(other);
  const folds = holdouts(mysql,[[finding(first)],[finding(other)]]);
  assert.ok(folds.every(f=>!f.retained.length && f.direct.classes.length===1));
});

test('The earlier image panel retains verified classes without crediting new discoveries', async () => {
  const {inventory,bind} = await import('./go122.mjs');
  const {load} = await import('./equivalence-panel.mjs');
  const {parseReport} = await import('./report-parse.mjs');
  const image = inventory(2);
  const data = load('go121-assisted','04170ce42a908d854bab67b9358db0b35d59e6e6077c3d7ee5ce2c4d8cc85de6');
  const batches = data.runs.filter(r=>r.index===2).map(r=>
    parseReport(r.answer,{mode:'test'}).findings.map(f=>bind(image,2,f)));
  const folds = holdouts(image,batches);
  assert.deepEqual(folds.map(f=>f.direct.classes.length),[2,2,4]);
  assert.deepEqual(folds.map(f=>f.retained.length),[2,2,0]);
  assert.ok(folds.every(f=>f.cumulative.classes.length===4 && f.cumulative.score===90));
});

test('Frozen Go reports expose equal-score conflicts and unresolved claims', () => {
  const results = panel();
  assert.deepEqual(results.map(r=>r.check.spread),[5,0]);
  assert.deepEqual(results.map(r=>r.catalog),[7,9]);
  assert.deepEqual(results.map(r=>r.summary.pending),[8,9]);
  assert.ok(results.every(r=>!r.passed && !r.check.arithmeticErrors && !r.summary.rejected.length));
  assert.ok(results.every(r=>r.orders.every(o=>o.spread===null)));
  const mysql = results[1];
  assert.deepEqual(mysql.folds.map(f=>f.retained.length),[0,1,1]);
  assert.equal(mysql.orders.filter(o=>o.missing.some(Boolean)).length,4);
  assert.equal(mysql.summary.rawConflicts.length,3);
  assert.deepEqual(mysql.folds.map(f=>f.direct.classes.length),[5,4,4]);
});
