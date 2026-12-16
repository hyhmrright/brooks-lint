import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { check, formatOnly } from '../skills/brooks-test/scripts/check-witness.mjs';
import { request } from './verify134-design.mjs';
import { analyzeBlind } from './portable-panel.mjs';
import { transfer } from './verify144-transfer.mjs';

const load=name=>JSON.parse(readFileSync('evals/codex/verify'+name+'.json','utf8'));
const [clip,wrap]=load('144-native');

test('whole numeric functions recover all native groups with controls and source offsets',()=>{
  for (const {data,verified} of [clip,wrap]) {
    const result=check(data);
    assert.deepEqual(result.groups,verified);
    assert.deepEqual(result.issues,[]);
    assert.throws(()=>check({...data,range:[0,8192]}),/inclusive/);
    assert.throws(()=>check({...data,domain:[[0]]}),/inclusive/);
    assert.throws(()=>check({...data,source:data.source+'\nextra()'}),/unsupported/);
    assert.throws(()=>check({...data,controls:[[[0],77]]}),/baseline mismatch/);
  }
  const result=check(wrap.data);
  assert.equal(result.excluded.length,2);
  assert.ok(result.excluded.every(e=>e.status==='caught'));
  assert.equal(result.groups['azimuthToBearing.negative'][0][0],761);
  assert.equal(result.equivalents.length,1);
  assert.deepEqual(check({...wrap.data,previous:['azimuthToBearing.remainder']}).lost,[]);
  const {range,...rest}=wrap.data;
  const sparse=check({...rest,domain:[[-180],[-181],[181]]});
  assert.deepEqual(sparse.equivalents,[]);
  const previous=Object.keys(clip.verified);
  const changed=check({...clip.data,previous,controls:[...clip.data.controls,[[129],129]]});
  assert.deepEqual(changed.lost,['_normalize_integer_rgb.interior']);
});

test('renamed signed clamps, period changes and unsupported syntax',()=>{
  const source='def bound(z: int) -> int:\n    return -8 if z < -8 else 8 if z > 8 else z';
  const data={source,range:[-10,10],first:33,controls:[[[-10],-8],[[0],0],[[10],8]]};
  assert.deepEqual(check(data).groups['bound.interior'][0].slice(3),[[1],1,8]);
  assert.throws(()=>check({...data,source:source.replace('< -8','<= -8')}),/unsupported/);
  const other={source:wrap.data.source.replaceAll('angle','n').replaceAll('360','24').replaceAll('180','12'),
    first:9,range:[-50,50],controls:[[[12],12],[[17],-7],[[41],-7]]};
  assert.deepEqual(check(other).groups['azimuthToBearing.negative'][1].slice(3),[[-36],-12,12]);
  assert.throws(()=>check({...other,source:other.source.replace('% 24','% 25')}),/unsupported/);
});

test('literal Markdown stdin checks the last draft including stray corrections',()=>{
  const text='**Mode:** Test Quality Review\n**Scope:** clamp\n**Health Score:** 85/100\n## Findings\n### Warning\n'+
    Object.values(clip.verified).map(ts=>'**T5 Coverage Illusion — gap (Warning)**\nSymptom: '+
      ts.map(t=>'`'+JSON.stringify(t)+'`').join(' ')+'\nSource: book\nConsequence: regression\nRemedy: test').join('\n')+
    '\n## Summary\nReview.';
  const run=(data,report)=>spawnSync(process.execPath,['skills/brooks-test/scripts/check-witness.mjs','--final'],
    {input:JSON.stringify(data)+'\n'+report,encoding:'utf8'});
  assert.equal(JSON.parse(run(clip.data,text).stdout).score,85);
  assert.equal(JSON.parse(run({},text).stdout).replayed,false);
  assert.equal(run(clip.data,text.replace('[61,','[62,')).status,2);
  assert.equal(run(clip.data,text.replace('85/','90/')).status,1);
  assert.throws(()=>formatOnly(text+' `[-765,"","",[],0,0]`'),/outside Findings/);
  assert.throws(()=>formatOnly(text.replace('Symptom:','Symptom: [-765,"","",[],0,0]')),/inline/);
});

function panel(name,numeric=false) {
  const data=load(name);
  const checks=analyzeBlind(load(numeric?'140-projects':'144-projects'),data,undefined,request,{retainIncomplete:true});
  assert.ok(checks.every(c=>!c.arithmeticErrors));
  return {scores:checks.map(c=>c.scores.map(s=>s.computed)),runs:data.runs};
}

test('initial numeric runs retain the asymmetric wrap diagnoses before vector comparison',()=>{
  const trial=panel('145-candidate',true);
  assert.deepEqual(trial.scores,[[85,85,85],[80,85,85]]);
  for(const r of trial.runs.slice(0,3))assert.equal(check({...clip.data,markdown:r.answer}).score,85);
});

test('numeric repeat checks full reports against both native inventories',()=>{
  const trial=panel('146-candidate',true);
  for (const r of trial.runs) {
    const {data,verified}=[clip,wrap][r.index];
    const result=check({...data,previous:Object.keys(verified),markdown:r.answer});
    assert.equal(result.score,85);
    assert.deepEqual(result.issues,[]);
  }
});

test('holdout retains missing evidence and identical edits with different charges',()=>{
  const base=panel('144-baseline'),first=panel('144-candidate'),second=panel('147-candidate');
  assert.deepEqual(base.scores,[[80,75,75],[80,75,80]]);
  assert.deepEqual(first.scores,[[80,80,80],[80,80,85]]);
  assert.deepEqual(second.scores,[[75,80,80],[80,70,90]]);
  const reviewed=base.runs.map(transfer);
  assert.deepEqual(reviewed.flatMap(r=>r.pending),['` [placeholder]`']);
  assert.ok(reviewed[1].ids.includes('zeroMin') && reviewed[4].ids.includes('empty'));
  for (const trial of [first,second]) {
    const evidence=trial.runs.map(transfer);
    assert.deepEqual(evidence.flatMap(r=>r.pending),[]);
    assert.ok(!evidence[1].ids.includes('zeroMin') && !evidence[4].ids.includes('empty'));
  }
  assert.deepEqual(transfer(second.runs[4]).ids.sort(),transfer(second.runs[5]).ids.sort());
});

test('last repeat retains both numeric inventories but geometry grouping still drifts',()=>{
  for (const r of panel('148-candidate',true).runs) {
    const {data,verified}=[clip,wrap][r.index];
    const result=check({...data,previous:Object.keys(verified),markdown:r.answer});
    assert.equal(result.score,85);
    assert.deepEqual(result.groups,verified);
  }
  const trial=panel('149-candidate');
  assert.deepEqual(trial.scores,[[75,70,75],[80,65,75]]);
  const reviewed=trial.runs.map(transfer);
  assert.deepEqual(reviewed.flatMap(r=>r.pending),[]);
  assert.equal(reviewed.flatMap(r=>r.ids).length,36);
  assert.ok(reviewed.slice(0,3).every(r=>r.ids.includes('zeroMin') && r.ids.includes('defaultMax')));
  assert.ok(!reviewed[2].ids.includes('force'));
  assert.deepEqual(reviewed[4].ids.sort(),reviewed[5].ids.sort());
});
