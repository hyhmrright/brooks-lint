import test from 'node:test';
import assert from 'node:assert/strict';
import { followUp,goPlan,normalize,observations,replay } from './rounds119.mjs';
import { evidenceScore } from './evidence-score.mjs';

const plan=goPlan(observations);
const finding=symptom=>normalize({riskCode:'T5',severity:'warning',symptom});

test('Canonical string lines recover exact matches without accepting ambiguous or incomplete evidence',()=>{
  const claim=line=>'`'+JSON.stringify([line,'1<<5','31',[1,32],1,0])+'`';
  const score=text=>evidenceScore(plan,[finding(text)]).direct.score;
  assert.equal(score('`[1,32]` '+claim('61')),95);
  assert.equal(score('`[1,32]`'),null);
  for(const line of ['061','61.0',' 61','1e2','9007199254740993']) assert.equal(score(claim(line)),null);
  assert.equal(score(claim(61)+' `[61,"broken"]`'),null);
});

test('Go spillover stays visible even when three negative-rounding edits have equal deltas',()=>{
  const [go,python,vue]=replay(observations);
  assert.deepEqual(go[1].map(r=>r.direct.score),[95,90,94]);
  assert.deepEqual(go[1].map(r=>r.direct.classes.length),[3,4,2]);
  assert.deepEqual(go[1][2].rejected,['caught','caught']);
  assert.equal(go[1][2].followUp.length,2);
  assert.equal(python[0][1].followUp.length,1);
  assert.equal(vue[1][2].followUp.length,1);
  for(const arm of [go,python,vue].flat()) for(const r of arm) {
    for(const f of r.followUp) {
      assert.equal(f.status,'recheck');
      assert.ok(!r.direct.classes.includes(f.id));
      assert.ok(r.cumulative.classes.includes(f.id));
    }
  }
});

test('A stale or missing representative never enters the recheck queue as valid evidence',()=>{
  const id=plan.witnesses[0].id;
  const result=followUp({...plan,verify:()=>({status:'verified',id:'other'})},{missing:[id,'absent']});
  assert.deepEqual(result.map(r=>r.status),['invalidated','unavailable']);
});
