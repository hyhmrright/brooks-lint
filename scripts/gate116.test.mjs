import assert from 'node:assert/strict';
import test from 'node:test';
import { evidenceRounds, evidenceScore } from './evidence-score.mjs';
import { data, inventory, spaced, tokens, transitions } from './gate116-ledger.mjs';
import { replay, replayPlan } from './gate116-replay.mjs';

const finding=t=>({riskCode:'T5',severity:'warning',symptom:'`'+JSON.stringify(t)+'`'});

test('Replay recognizes spacing without admitting a different token, output or source',()=>{
  const go=replayPlan(0);
  const tuple=[11,'math.Round(input*precision)','math.Floor(input*precision+0.5)',[-1.5,0],[-2,false],[-1,false]];
  const check=t=>go.verify(JSON.stringify(t));
  const result=check(tuple);
  assert.equal(result.status,'verified');
  assert.equal(check({...tuple,length:6}).status,'invalid');
  const change=(i,v)=>check(tuple.map((x,j)=>j===i?v:x));
  assert.equal(change(2,'math.Floor(input*precision + 0.5)').id,result.id);
  assert.equal(change(2,'math.Floor(input*precision + 0. 5)').status,'unknown');
  assert.equal(change(1,'math.Round(input *precision)').status,'unknown');
  assert.equal(change(5,[-2,false]).status,'wrong changed');
  assert.notEqual(tokens('x++'),tokens('x+ +'));
  assert.notEqual(tokens('a b'),tokens('ab'));
  assert.notEqual(tokens('"a b"'),tokens('"ab"'));
  assert.notEqual(tokens('  x'),tokens(' x'));
  for(const expression of ['a/*x*/b','x // y','a\u00a0b','x `a`','"unclosed']) assert.equal(tokens(expression),null);
});

test('Omitted inputs are observed separately and are never filled by argument coercion',()=>{
  const ts=replayPlan(2);
  const tuple=[151,"direction === 'start'","direction !== 'end'",['top',true,'none'],['right','left'],['left','right']];
  const verify=t=>ts.verify(JSON.stringify(t));
  assert.equal(verify(tuple).status,'verified');
  tuple[3].push(null);
  assert.equal(verify(tuple).status,'outside');
  const r=data[2].rows[0];
  const caught=[r.line,r.original,r.changed.replace('split(', 'split( '),[],null,null];
  assert.equal(inventory(2).verify(JSON.stringify(caught)).status,'caught');
  assert.deepEqual(replay().map(arms=>arms.map(r=>r.pending)),[[6,7],[7,12]]);
});

test('No ambiguous spacing match or unverified history can raise recall',()=>{
  const plan=inventory(0);
  const [{example:a},{example:b}]=plan.witnesses;
  const row=data[0].rows[0];
  const alias=[...a];
  alias[2]=alias[2].replace(' && ','&&');
  const span=JSON.stringify(alias);
  assert.equal(plan.verify(span).status,'verified');
  const deny=spaced({scope:'test',verify:s=>s===span?{status:'unknown'}:plan.verify(s)},[row,row]);
  assert.equal(deny.verify(span).status,'unknown');
  const batches=[a,b,alias].map(t=>[finding(t)]);
  const rounds=evidenceRounds(plan,batches);
  const [,loss,returning]=transitions(rounds);
  assert.deepEqual(loss.missing,rounds[0].direct.classes);
  assert.deepEqual(loss.carried,loss.missing);
  assert.deepEqual(returning.recovered,loss.missing);
  assert.deepEqual(returning.missing,rounds[1].direct.classes);
  assert.deepEqual(returning.newClasses,[]);
  assert.equal(rounds[0].direct.score,rounds[1].direct.score);
  assert.notEqual(rounds[0].direct.identity,rounds[1].direct.identity);
  const first=evidenceScore(plan,batches[0]);
  assert.throws(()=>evidenceScore(inventory(1),[],first.state),/scope changed/);
  const invalidated=evidenceScore({...plan,verify:()=>({status:'unknown'})},[],first.state);
  assert.deepEqual(transitions([first,invalidated])[1].invalidated,first.direct.classes);
  assert.deepEqual(invalidated.cumulative.classes,[]);
});

test('Every frozen edit is intercepted, unchanged, or produces a replayable witness',()=>{
  assert.deepEqual(data.map(({rows},i)=>{
    const plan=inventory(i);
    for(const w of plan.witnesses) assert.equal(plan.verify(JSON.stringify(w.example)).id,w.id);
    return [rows.filter(r=>r.caught).length,rows.filter(r=>!r.caught&&!r.delta.length).length,plan.witnesses.length];
  }),[[2,0,8],[9,0,2],[5,1,4]]);
});

import { panel } from './gate116-panel.mjs';
import { supplemental } from './gate116-interval.mjs';

test('A five-point spread cannot override an unresolved witness or a lost class',()=>{
  const results=panel();
  assert.deepEqual(results.map(p=>[p.classes,p.candidate.rawSpread,p.candidate.pending,
    p.candidate.stable.length,p.losses[1].length,p.passed]),[
    [8,0,6,2,0,false],[2,5,8,0,1,false],[4,5,10,0,0,false],
  ]);
  assert.ok(results.every(p=>p.candidate.scores.every(s=>s===null)&&p.candidate.rawConflicts.length));
  const [,lost,returned]=results[1].candidate.history;
  assert.deepEqual(lost.missing,returned.recovered);
  assert.equal(lost.missing.length,1);
});

test('Opposite strict comparisons match inequality only after replay and tautologies stay distinct',()=>{
  const [control,candidate]=supplemental();
  assert.deepEqual(control.scores,[90,90,90]);
  assert.deepEqual(control.conflicts,[[1,2],[1,3]]);
  assert.deepEqual(candidate.scores,[null,90,90]);
  assert.equal(candidate.pending,2);
  assert.deepEqual(control.rounds[1].direct,control.rounds[2].direct);
});
