import { load } from './equivalence-panel.mjs';
import { results } from './verify164-results.mjs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';
import { classify,auditRange,plan } from '../skills/brooks-test/scripts/range-plan.mjs';
import { expanded } from './verify163-panel.mjs';
import { check } from '../skills/brooks-test/scripts/check-witness.mjs';

test('distinct edits and overlapping witnesses do not prove independent charges',()=>{
  assert.deepEqual(classify([[1],[1],[2,1],[2]]),{edits:4,distinct:3,minimal:2,independent:2,cover:[1,2]});
  assert.equal(classify([[1,2],[2,3]]).independent,null);
  assert.equal(classify([[1,2],[2,1],[2,3],[2]]).independent,1);
  assert.throws(()=>classify([[]]));
});

test('century rejection is shared across branches while ordinary leap acceptance is separate',()=>{
  const {config}=expanded[0];
  const {groups}=check(config);
  assert.deepEqual(auditRange(config,groups),{groups:4,edits:9,distinct:3,minimal:2,independent:2,cover:[1908,1900]});
  const first=Object.values(groups)[0][0];
  assert.throws(()=>auditRange(config,{a:[[...first.slice(0,4),false,true]]}),/wrong output/);
});

test('compact findings preserve exact source edits and supplemental grouping',()=>{
  const {config}=expanded[0];
  const extra=[164,'400','100',[1900],false,true];
  const request={...config,history:{extra:[extra]}};
  const {findings,audit}=plan(request);
  const raw=Object.values(check(request).groups);
  const edits=rows=>rows.map(group=>group.map(([line,from,to,...rest])=>
    [line,config.source.replace(from,()=>to),...rest]));
  assert.deepEqual(edits(findings),edits(raw));
  assert.equal(audit.edits,10);
  assert.ok(JSON.stringify(findings).length<JSON.stringify(raw).length);
  assert.throws(()=>plan({...config,markdown:'draft'}));
  assert.throws(()=>auditRange({...config,range:[0,512]},{}));
  assert.throws(()=>auditRange({...config,caller:['$out']},{}));
});

test('range discovery runs through the checkout skill symlink',()=>{
  const script=fileURLToPath(new URL('../.agents/skills/brooks-test/scripts/range-plan.mjs',import.meta.url));
  const {config}=expanded[0];
  const out=execFileSync(process.execPath,[script],{input:JSON.stringify(config)});
  assert.deepEqual(JSON.parse(out),JSON.parse(JSON.stringify(plan(config))));
});

test('a minimum cover can cross groups without proving semantic independence',()=>{
  assert.deepEqual(classify([[1,2],[2,3]]).cover,[2]);
  const triangle=classify([[1,2],[2,3],[1,3]]);
  assert.equal(triangle.cover.length,2);
  assert.equal(triangle.independent,null);
  assert.equal(classify(Array.from({length:13},(_,i)=>[0,i+1])).cover,null);
  assert.deepEqual(classify([]).cover,[]);
});

test('frozen scope and experimental repeats keep every round and rejected draft',()=>{
  const {paired,other}=results(load('verify164','ff742135a059c735987413e1d570287d46fcc96cda788e832a538ae2dfb0e2e4'));
  for (const [arm,strict,tokens,uncached] of [['scope',25,5731283,601601],['plan',23,5464200,610264]]) {
    const dev=paired.filter(r=>r.arm===arm);
    const extra=other.filter(r=>(r.arm==='first'?'scope':r.arm)===arm);
    const sum=(rows,k)=>rows.reduce((n,x)=>n+Number(x[k]),0);
    assert.equal(sum(dev,'pairedReference'),62);
    assert.equal(sum(dev,'pairedLosses'),0);
    assert.deepEqual(['strict','tokens','uncached','invalid','examples'].map(k=>sum([...dev,...extra],k)),
      [strict,tokens,uncached,0,156]);
    assert.equal(dev[4].scores,'100/100/100');
    assert.ok(extra.filter(x=>x.repo==='encode/django-rest-framework').every(x=>x.score===100 && !x.examples));
  }
  assert.deepEqual(other.filter(r=>r.arm==='first').map(r=>r.cover.length),[3,2,2]);
  assert.deepEqual(other.filter(r=>r.arm==='scope' && r.i===0).map(r=>[r.strict,r.score]),
    [[false,80],[false,85],[true,80]]);
});
