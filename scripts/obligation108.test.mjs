import assert from 'node:assert/strict';
import test from 'node:test';
import { inventory, assess, compare } from './obligation108-ledger.mjs';
import { panel, observations } from './obligation108-panel.mjs';

const projects = panel();

test('Expanding evidence changes per-edit scores while every public obligation keeps its identity', () => {
  for (const {plan,expanded} of projects) {
    assert.deepEqual(plan.identities,expanded.identities);
    assert.ok(expanded.perEdit < plan.perEdit);
    assert.equal(plan.repair[0],expanded.repair[0]);
    for (const ledger of [plan,expanded]) {
      assert.ok(ledger.repair[1] > ledger.repair[0]);
      assert.equal(ledger.repair[2],100);
      for (const {example,id} of ledger.evidence) {
        assert.ok(ledger.verify(JSON.stringify(example)).hits.includes(id));
        assert.ok(!ledger.controls.includes(id) && !ledger.unchanged.includes(id));
      }
    }
  }
});

test('A right answer, wrong changed output, wrong site and boolean coercion cannot earn credit', () => {
  const {verify} = projects[1].plan;
  assert.equal(verify('[58,["0"],0,10]').status,'verified');
  assert.equal(verify('[58,["0"],0,false]').status,'output mismatch');
  assert.equal(verify('[58,["0"],false,10]').status,'wrong original');
  assert.equal(verify('[58,[0],0,10]').status,'outside');
  assert.equal(verify('[57,["0"],0,10]').status,'unmatched');
  assert.equal(verify('[58,["0"],0]').status,'invalid');
  const bad = structuredClone(observations[1]);
  bad[0].differences.push([0,[1]]);
  assert.throws(() => inventory(1,bad));
});

test('Independent rounds keep cumulative hits and expose equal-score duty swaps', () => {
  const {plan} = projects[0];
  const examples = plan.evidence.map(e => ({riskCode:'T5',severity:'warning',symptom:'`'+JSON.stringify(e.example)+'`'}));
  const full = assess(plan,[examples,examples,examples]);
  const partial = assess(plan,examples.map(e => [e]));
  assert.equal(compare(plan,full,full,false).accepted,true);
  assert.equal(compare(plan,full,partial,false).accepted,false);
  assert.deepEqual(partial.union,full.union);
  assert.deepEqual(partial.rounds[2].retained,partial.rounds[1].hits.concat(partial.rounds[0].hits).sort());
  assert.equal(partial.directCollisions.length,3);
  assert.equal(partial.same,false);
  const mixed = assess(plan,Array(3).fill([{...examples[0],symptom:examples[0].symptom+' `[bad]`'}]));
  assert.equal(mixed.rounds[0].pending,1);
});

test('Native proposal replay vetoes a matching output when existing assertions catch that edit', () => {
  const claims = projects.flatMap(p => p.reviewed.flat());
  assert.equal(claims.length,79);
  assert.equal(claims.filter(c => c.verified).length,74);
  assert.equal(claims.filter(c => c.caught).length,3);
  const alias = claims.filter(c => c.matched && !c.verified);
  assert.deepEqual(alias.map(c => c.span),['[18,[300],300,60]']);
  assert.equal(alias[0].caught,true);
  assert.deepEqual(projects[2].followup[1].rounds[0].rejected,[alias[0].span]);
  assert.equal(projects[1].followup[1].rounds[1].controls.length,1);
});

test('Post-collection analysis never overrides the frozen decision', () => {
  assert.deepEqual(projects.map(p => p.accepted),[false,false,false]);
  assert.deepEqual(projects.map(p => p.guided.spread),[10,15,5]);
  assert.deepEqual(projects.map(p => p.followup[1].spread),[0,0,5]);
  assert.deepEqual(projects[0].losses.dutyUnion,[0]);
  assert.deepEqual(projects[1].losses.dutyStable,[2,3]);
  assert.equal(projects[1].followup[1].directCollisions.length,2);
});

test('Carry verified duties without crediting them as fresh discoveries', () => {
  const {rounds} = projects[2].followup[1];
  assert.deepEqual(rounds.map(r => r.score),[79,84,84]);
  assert.deepEqual(rounds.map(r => r.cumulativeScore),[79,79,79]);
  assert.deepEqual(rounds[2].direct,[1]);
  assert.deepEqual(rounds[2].retained,[0,2,3]);
  assert.deepEqual(projects[2].followup[0].rounds[0].retained,[]);
});
