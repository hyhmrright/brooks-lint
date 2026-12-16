import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { check } from '../skills/brooks-test/scripts/check-witness.mjs';
import { request } from './verify134-design.mjs';
import { analyzeBlind } from './portable-panel.mjs';

const load=name=>JSON.parse(readFileSync('evals/codex/verify'+name+'.json','utf8'));
const [pair,rect]=load('150-native');

test('product replay retains optional zero, crossed limits and nonrestricting caps',()=>{
  const {data,verified}=pair;
  const result=check(data);
  assert.deepEqual(result.groups,verified);
  assert.equal(Object.keys(verified).length,6);
  assert.equal(result.baseline.length,5);
  assert.equal(verified['clamp.upper.preserve'][0][3][3],120);
  const previous=Object.keys(verified);
  const controls=[...data.controls,[[20,100,null,120],['literal',[20,100]]]];
  assert.deepEqual(check({...data,controls,previous}).lost,['clamp.upper.preserve']);
  const rename=data.source.replaceAll('measurement','bounds').replaceAll('min_width','low').replaceAll('max_width','high');
  assert.deepEqual(Object.keys(check({...data,source:rename}).groups),previous);
  for(const source of [data.source.replace('min(maximum, width)','maximum'),
    data.source.replace('min_width is not None','min_width'),data.source+'\n    return self']) {
    assert.throws(()=>check({...data,source}),/unsupported/);
  }
});

test('two independent operand substitutions on a shared edge incur one charge',()=>{
  const {data,verified}=rect;
  const result=check(data);
  assert.deepEqual(result.groups,verified);
  assert.equal(result.baseline.length,15);
  assert.deepEqual(Object.values(verified).map(rows=>rows.length),[1,1,2,1,2]);
  assert.equal(result.excluded[0].status,'caught');
  const source=data.source.replace('x < this.x','x <= this.x');
  assert.throws(()=>check({...data,source}),/unsupported/);
  const previous=Object.keys(verified);
  const controls=[...data.controls,[[2,4,0,6,2,4],false]];
  assert.deepEqual(check({...data,controls,previous}).lost,['contains.empty']);
  for (const product of [[],[[[]],[]],[[[]],{range:[0,8192]}],[[[]],[0,1],{range:[1,5000]}]]) {
    assert.throws(()=>check({...data,product}));
  }
});

test('literal block refuses split, merged and dropped decisions even with correct arithmetic',()=>{
  const {source,...config}=rect.data;
  const input=JSON.stringify(config)+'\n'+source+'\n';
  const cli=report=>spawnSync(process.execPath,['skills/brooks-test/scripts/check-witness.mjs','--block'],
    {input:input+(report?'---REPORT---\n'+report:''),encoding:'utf8'});
  const report=groups=>'**Mode:** Test Quality Review\n**Scope:** points\n**Health Score:** '+
    (100-5*groups.length)+'/100\n## Findings\n### Warning\n'+groups.map(ts=>
    '**T5 Coverage Illusion — boundary (Warning)**\nSymptom: '+ts.map(t=>'`'+JSON.stringify(t)+'`').join(' ')+
    '\nSource: book\nConsequence: drift\nRemedy: test').join('\n')+'\n## Summary\nDone';
  const groups=Object.values(rect.verified);
  assert.deepEqual(JSON.parse(cli().stdout).groups,rect.verified);
  assert.equal(JSON.parse(cli(report(groups)).stdout).score,75);
  assert.equal(cli(report(groups.flatMap(ts=>ts.map(t=>[t])))).status,2);
  assert.equal(cli(report([groups.flat()])).status,2);
  assert.equal(cli(report(groups.slice(1))).status,1);
});

const [interval,scaled]=load('152-native');
test('mirrored intervals and clipped percentages match pinned native outcomes',()=>{
  for(const {data,verified} of [interval,scaled]) {
    assert.deepEqual(check(data).groups,verified);
    assert.throws(()=>check({...data,controls:[[data.controls[0][0],999]]}),/baseline mismatch/);
  }
  const reversed=interval.verified['clamp.reversed.lower'];
  assert.deepEqual(reversed.map(t=>t[0]),[59,60]);
  assert.equal(interval.verified['clamp.ordered.interior'][0][0],69);
  assert.throws(()=>check({...interval.data,source:interval.data.source.replace('value < maximum','value > maximum')}),/unsupported/);
  const {data,verified}=scaled;
  assert.equal(verified['parseColorComponent.percentage'].length,2);
  assert.equal(check(data).excluded.length,1);
  assert.throws(()=>check({...data,product:[[[]],['2.5%'],[10]]}),/unsupported/);
  assert.throws(()=>check({...data,source:data.source.replace('match[2]','match[3]')}),/unsupported/);
});

function panel(name,known=false) {
  const data=load(name);
  const checks=analyzeBlind(load(known?'144-projects':'150-projects'),data,undefined,request,{retainIncomplete:true});
  assert.ok(checks.every(c=>!c.arithmeticErrors));
  return {scores:checks.map(c=>c.scores.map(s=>s.computed)),runs:data.runs};
}

test('first transfer comparison retains a failed range before targeted changes',()=>{
  assert.deepEqual(panel('150-baseline').scores,[[70,90,80],[85,85,80]]);
  assert.deepEqual(panel('150-candidate').scores,[[70,60,50],[85,80,85]]);
});

test('Rich and PixiJS reports replay against native controls with exact groups',()=>{
  const trial=panel('151-candidate',true);
  for (const r of trial.runs) {
    const {data,verified}=[pair,rect][r.index];
    const result=check({...data,previous:Object.keys(verified),markdown:r.answer});
    assert.equal(result.score,r.index===0?70:75);
    assert.deepEqual(result.issues,[]);
  }
});

test('targeted repeat checks every final answer against native evidence and score',()=>{
  for (const [name,known,fixtures,scores] of [
    ['152-candidate',false,[interval,scaled],[65,80]],
    ['153-candidate',true,[pair,rect],[70,75]],
  ]) {
    const trial=panel(name,known);
    for (const r of trial.runs) {
      const {data,verified}=fixtures[r.index];
      const result=check({...data,previous:Object.keys(verified),markdown:r.answer});
      assert.deepEqual(result.groups,verified);
      assert.deepEqual(result.issues,[]);
      assert.equal(result.score,scores[r.index]);
    }
  }
});

test('different coordinate names and reversed enumeration preserve decision keys',()=>{
  const {data,verified}=rect;
  const source=data.source.replace('contains(x: number, y: number)','hit(u: number, v: number)')
    .replaceAll('(x >=','(u >=').replaceAll('&& x <','&& u <')
    .replaceAll('(y >=','(v >=').replaceAll('&& y <','&& v <');
  const [prefixes,...axes]=data.product;
  const result=check({...data,source,product:[prefixes.slice().reverse(),...axes]});
  assert.deepEqual(Object.keys(result.groups),Object.keys(verified).map(k=>k.replace('contains','hit')));
  assert.deepEqual(check({...data,product:[prefixes.slice().reverse(),...axes],previous:Object.keys(verified)}).lost,[]);
});
