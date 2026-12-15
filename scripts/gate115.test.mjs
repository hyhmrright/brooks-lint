import assert from 'node:assert/strict';
import test from 'node:test';
import { evidenceScore } from './evidence-score.mjs';
import { data, inventory, compare } from './gate115-ledger.mjs';

const claim=(...spans)=>({riskCode:'T5',severity:'warning',
  symptom:spans.map(s=>'`'+JSON.stringify(s)+'`').join(' ')});

test('Replay every survivor, intercept all caught edits even with out-of-domain arguments',()=>{
  const counts=data.map(({rows},i)=>{
    const plan=inventory(i);
    const controls=rows.filter(r=>r.caught).map(r=>[r.line,r.original,r.changed,[],null,null]);
    const valid=plan.witnesses.map(w=>w.example);
    const result=evidenceScore(plan,[claim(...controls,...valid)]);
    assert.equal(result.direct.score,85);
    assert.equal(result.pending.length,0);
    assert.deepEqual(result.rejected.map(c=>c.status),controls.map(()=>'caught'));
    assert.equal(result.state.history[0].length,valid.length);
    assert.deepEqual(result.cumulative,result.direct);
    assert.equal(evidenceScore(plan,[claim(...controls)]).direct.score,100);
    return [controls.length,valid.length,result.direct.classes.length];
  });
  assert.deepEqual(counts,[[6,5,5],[4,9,7],[11,5,4]]);
});

test('Unrecognized edits stay pending and changing the output class breaks the tie',()=>{
  const plan=inventory(1);
  const [a,b,c]=plan.witnesses.map(w=>w.example);
  const score=s=>evidenceScore(plan,[claim(s)]).direct;
  assert.deepEqual(score(a),score(b));
  assert.equal(score(a).score,score(c).score);
  assert.notEqual(score(a).identity,score(c).identity);
  assert.equal(score(Object.assign([...a],{2:'unknown'})).score,null);
  assert.deepEqual(score(Object.assign([...a],{0:a[0]+1})),score(a));
  assert.equal(score(Object.assign([...a],{0:a[0]+2})).score,null);
});

test('Neither carried diagnoses nor a flat score can hide a missing direct class',()=>{
  const plan=inventory(2);
  const full=evidenceScore(plan,plan.witnesses.map(w=>claim(w.example)));
  const partial=evidenceScore(plan,plan.witnesses.slice(1).map(w=>claim(w.example)),full.state);
  assert.deepEqual(partial.cumulative,full.direct);
  const arm={rounds:[full,full,full],union:full.direct.classes,stable:full.direct.classes,
    rejected:[],pending:0,consistent:true,rawSpread:0,spread:0,rawConflicts:[],conflicts:[]};
  assert.ok(compare(plan,arm,arm).passed);
  for(const change of [{consistent:false},{stable:partial.direct.classes},{pending:1},
    {rejected:['caught']},{rawSpread:6},{spread:null},{conflicts:[[1,3]]}])
    assert.ok(!compare(plan,arm,{...arm,...change}).passed);
});

import { panel } from './gate115-panel.mjs';

test('A flat but incomplete Python review and exchanged classes cannot pass the blind gate',()=>{
  const results=panel();
  assert.deepEqual(results.map(p=>[p.passed,p.baseline.rawSpread,p.candidate.rawSpread,
    p.losses[0].length,p.losses[1].length,p.candidate.pending,p.candidate.stable.length]),
    [[false,20,10,1,0,7,2],[false,0,0,0,0,0,4],[false,5,10,1,1,14,1]]);
  assert.deepEqual(results[1].missing,[2]);
  assert.deepEqual(results[1].candidate.scores,[90,90,90]);
  assert.deepEqual(results[2].baseline.rawConflicts,[[1,3]]);
  assert.deepEqual(results[2].queues[1].find(r=>r.reason==='outside').occurrences.length,2);
  assert.ok(results[0].queues[1].some(r=>r.reason==='invalid'));
  assert.ok(results.every(p=>!p.candidate.rejected.length&&!p.baseline.rejected.length));
});
