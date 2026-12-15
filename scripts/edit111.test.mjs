import assert from 'node:assert/strict';
import test from 'node:test';
import { generate } from './edit111-design.mjs';
import { panel, observations } from './edit111-panel.mjs';
import { inventory, retain, assess, compare } from './edit111-ledger.mjs';

const projects = panel();
const [go,python,ts] = projects.map(p => p.plan);
const span = w => JSON.stringify(w.example);

test('Generate source-derived replacements with exact line and literal matching only', () => {
  const rows = generate(2,'const IS_KEY_RE = /^\\w*$/;');
  assert.equal(rows.length,new Set(rows.map(r => r.changed)).size);
  assert.equal(ts.verify('[1,"*","+",[""],true,false]').status,'verified');
  assert.equal(ts.verify('[1,"*","+ ",[""],true,false]').status,'unknown');
  assert.equal(ts.verify('[1,"*","$&",[""],true,false]').status,'unknown');
  assert.equal(ts.verify('[1,"*","+",["longer"],true,false]').status,'outside');
  assert.equal(ts.verify('[1,"*","+",[""],true,0]').status,'wrong changed');
  assert.equal(ts.verify('[1,"*","+",[""],false,false]').status,'wrong original');
  assert.equal(ts.verify('[1,"*","?",["aaa"],true,false]').status,'caught');
  assert.equal(go.verify('[353,"i := min","i := 1",[0,4,2],21,10]').status,'compile error');
  assert.equal(go.verify('[353,"i += step","i += 2",[0,6,3],9,85]').original,73);
});

test('Every scored edit has a replayable witness and controls cannot enter the ledger', () => {
  assert.deepEqual(projects.map(p => p.plan.witnesses.length),[3,4,16]);
  for (const {plan} of projects) {
    assert.equal(plan.repair[2],100);
    assert.ok(plan.repair[1] > plan.repair[0]);
    for (const w of plan.witnesses) {
      const result = plan.verify(span(w));
      assert.equal(result.status,'verified');
      assert.equal(result.id,w.id);
      assert.ok(![...plan.controls,...plan.invalid,...plan.equivalent].includes(w.id));
    }
  }
  const bad = structuredClone(observations[0]);
  bad.reverse();
  assert.throws(() => inventory(0,bad));
});

test('Recheck retained evidence, reject scope drift and keep round attribution', () => {
  const proposal = span(go.witnesses[0]);
  const first = retain(go,null,[proposal,proposal,'[]']);
  assert.deepEqual(first.provenance[0].rounds,[1]);
  const next = retain(go,first,[]);
  assert.deepEqual(next.provenance,first.provenance);
  assert.throws(() => retain(python,next,[]),/scope/);
  const revised = structuredClone(observations[0]);
  revised[0].caught = true;
  assert.throws(() => retain(inventory(0,revised),next,[]),/scope/);
  next.history[0] = ['[]'];
  assert.deepEqual(retain(go,next,[]).provenance,[]);
});

test('Equal scores with different direct sets fail despite cumulative recovery', () => {
  const findings = python.witnesses.map(w => ({riskCode:'T5',severity:'warning',symptom:'`'+span(w)+'`'}));
  const full = assess(python,[findings,findings,findings]);
  const partial = assess(python,[[findings[0]],[findings.at(-1)],[]]);
  assert.equal(compare(python,full,full,false).accepted,true);
  assert.equal(compare(python,full,partial,false).accepted,false);
  assert.equal(partial.directCollisions.length,3);
  assert.deepEqual(partial.rounds[0].diagnoses.map(d => d.source),['current','automatic']);
  assert.deepEqual(partial.rounds[2].diagnoses.map(d => d.source),['retained','retained']);
  assert.deepEqual(partial.rounds[2].direct,[]);
});

test('Keep the frozen result independent from extended type and regex checks', () => {
  assert.deepEqual(projects.map(p => p.accepted),[false,false,false]);
  assert.deepEqual(projects.map(p => p.guided.spread),[5,5,10]);
  assert.deepEqual(projects.map(p => p.followup.arms[1].spread),[0,0,5]);
  for (const p of projects) {
    assert.deepEqual(p.losses.union,[]);
    assert.deepEqual(p.losses.stable,[]);
    assert.deepEqual(p.guided.stable,p.plan.active);
    assert.notEqual(p.plan.scope,p.followup.plan.scope);
  }
  const claim = projects[1].blind.rounds[0].claims.find(c => c.span.includes('float('));
  const expanded = projects[1].followup.plan;
  assert.equal(claim.status,'unknown');
  assert.equal(expanded.verify(claim.span).status,'verified');
  assert.equal(expanded.verify(claim.span.replace('7.0]','7]')).status,'wrong changed');
  assert.equal(projects[1].followup.arms[1].directCollisions.length,3);
  assert.equal(projects[2].guided.collisions.length,0);
});
