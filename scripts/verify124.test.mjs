import assert from 'node:assert/strict';
import test from 'node:test';
import { evidenceScore } from './evidence-score.mjs';
import { inventory } from './retain123.mjs';
import { bind,replay } from './verify124-replay.mjs';
import { assess,canonical } from './verify124.mjs';

const plan=inventory(1);
const first='[620,"append(b,","append(b[:0],",[[42],0],[42,0],[0]]';
const example=s=>({riskCode:'T5',severity:'warning',symptom:'`'+first+'` '+s});

test('Only a second witness verified against the same edit can settle a continuation',()=>{
  const second='`[[42],250]` changes from `[42,250]` to `[250]`';
  const f=example(second);
  assert.equal(evidenceScore(plan,[f]).direct.score,null);
  const verified=evidenceScore(plan,[bind(plan,f)]);
  assert.equal(verified.direct.score,95);
  assert.equal(verified.direct.classes.length,1);
  assert.equal(verified.state.history[0].length,2);
  for (const bad of [second.replace('[250]','[249]'),second.replace('changes from','changes to'),
    second.replace('[[42],250]','[[42],251]'),second+' `[1,2]`',second+' `[broken`']) {
    assert.equal(evidenceScore(plan,[bind(plan,example(bad))]).direct.score,null);
  }
  const unknown=example(second);
  unknown.symptom=unknown.symptom.replace('620','999');
  assert.deepEqual(bind(plan,unknown),unknown);
  assert.equal(evidenceScore(plan,[canonical(example('`[0,1]`'))]).direct.score,null);
});

test('Equal warning totals expose losses and additions despite retained history',()=>{
  const [a,b]=[620,623].map(line=>plan.witnesses.find(w=>w.example[0]===line));
  const batches=[a,b,b].map(w=>[{...example(''),symptom:'`'+JSON.stringify(w.example)+'`'}]);
  const {differences,summary}=assess(plan,batches);
  assert.deepEqual(differences[0],{rounds:[1,2],lost:[a.id],added:[b.id],
    rawTie:true,evidenceTie:true,different:true});
  assert.deepEqual(summary.conflicts,[[1,2],[1,3]]);
  assert.equal(differences[2].different,false);
});

test('Retrospective replay preserves verified hits and catches the hash shift',()=>{
  const results=replay();
  assert.deepEqual(results.map(r=>r.before.summary.pending),[8,9]);
  assert.deepEqual(results.map(r=>r.after.summary.pending),[2,0]);
  assert.deepEqual(results.map(r=>r.after.summary.rejected),[['caught'],[]]);
  const mysql=results[1].after.summary;
  assert.deepEqual(mysql.scores,[90,90,90]);
  assert.equal(mysql.conflicts.length,3);
  assert.equal(mysql.stable.length,4);
  assert.equal(mysql.union.length,7);
});

test('The frozen comparison blocks a recall loss and a tied but inconsistent KSUID pair',async()=>{
  const {results}=await import('./verify124-results.mjs');
  const {blind,retrospective}=results();
  assert.deepEqual(blind.map(r=>r.catalog),[14,8]);
  assert.deepEqual(blind.map(r=>r.passed),[false,false]);
  assert.deepEqual(blind.map(r=>r.checks.map(c=>c.spread)),[[10,25],[6,5]]);
  assert.deepEqual(blind.map(r=>r.candidate.summary.pending),[13,14]);
  assert.deepEqual(blind[0].candidate.summary.rejected,['wrong changed']);
  assert.equal(blind[0].baseline.summary.stable.length,1);
  assert.equal(blind[0].candidate.summary.stable.length,0);
  assert.deepEqual(blind[1].candidate.summary.rawConflicts,[[1,3]]);
  assert.ok(retrospective.every(pair=>pair.every(r=>r.summary.union.length>0)));
});

test('Supplementary normalization preserves changed context and ambiguous wrappers for review',async()=>{
  const {adapt}=await import('./verify124-supplement.mjs');
  const tuple=[80,'n := uint64(srcLen)\n\tif n > 0xffffffff {','n := uint64(srcLen)\n\tif n > 0xffff {',[65537],76491,-1];
  const finding=()=>({...example(''),symptom:'`'+JSON.stringify(tuple)+'`'});
  assert.equal(JSON.parse(adapt(0,finding()).symptom.slice(1,-1))[1],'if n > 0xffffffff {');
  tuple[2]=tuple[2].replace('srcLen','srcLen+1');
  assert.deepEqual(adapt(0,finding()),finding());
  tuple[3]=[[[0,'1']]];
  assert.deepEqual(adapt(1,finding()),finding());
});

test('Native checks falsify plausible outputs even for surviving KSUID edits',async()=>{
  const {results}=await import('./verify124-results.mjs');
  const {retrospective}=results();
  assert.deepEqual(retrospective.map(pair=>pair.map(r=>r.summary.pending)),[[0,0],[5,0]]);
  const ksuid=retrospective[1][1].summary;
  assert.equal(ksuid.rejected.length,9);
  assert.deepEqual(ksuid.rounds[0].rejected[0].changed,[0,'2']);
  assert.deepEqual(ksuid.conflicts,[[2,3]]);
  assert.deepEqual(ksuid.rawConflicts,[[1,3]]);
});
