import assert from 'node:assert/strict';
import test from 'node:test';
import { load } from './equivalence-panel.mjs';
import { screen,projects } from './verify181-panel.mjs';
import { reference } from './verify181-reference.mjs';
import { audit,results,pairs } from './verify181-results.mjs';

test('freeze distinct upstreams and keep interrupted screening outside the panel',()=>{
  assert.deepEqual(load('verify181-projects','f757c100aa7d1291b5db83f095b457c2d2272c255a5f3c313772535cda86fb16'),projects);
  assert.equal(new Set(screen.screen.map(r=>r.repo)).size,172);
  assert.ok(screen.screen.every(r=>r.decision));
  assert.deepEqual(screen.screen.filter(r=>r.decision==='included').map(r=>[r.repo,r.commit]).sort(),
    projects.map(p=>[p.repo,p.commit]).sort());
  assert.ok(screen.pilot['pilot/suite-0/3.log'].terminated);
  const files=projects.flatMap(p=>Object.keys(p.files));
  assert.equal(files.filter(f=>f.endsWith('_test.go')).length,148);
});

test('require sibling refutations and surviving output changes in each repository',()=>{
  for(const i of [0,1]){
    const ref=reference(i);
    assert.equal(ref.available,i?5:1);
    assert.equal(ref.tests.filter(r=>r.failures.length).length,i?2:1);
    const noDiff=structuredClone(screen.clients[i]);
    noDiff.outputs.fill(noDiff.outputs[0]);
    assert.throws(()=>reference(i,noDiff));
    const wrongCaller=structuredClone(screen.clients[i]);
    wrongCaller.stacks[0].frames=['main.main',wrongCaller.stacks[0].frames.at(-1)];
    assert.throws(()=>reference(i,wrongCaller));
    const masked=structuredClone(screen.clients[i]);
    masked.outputs[1][0]='false 0 0 true';
    assert.throws(()=>reference(i,masked));
  }
});

test('a refuted edit can still supply a detecting input without naming an omission',()=>{
  const tuple='\x60[113,"==",">=",[0,-1],false,true]\x60';
  const row=audit('## Findings\n'+tuple+'\n## Summary\n\x60[113,"== r","== r || l == 0",[0,1],false,true]\x60',0);
  assert.deepEqual(row,{caught:[1],named:[],points:['[0,-1]'],exposed:[2],detecting:['[0,-1]']});
});

test('separate effective inputs from additional named omissions and keep every retry',()=>{
  const rows=results(load('verify181','a24c527a6363fa32bd9e961e447e2ecfa217f6cb501dd7d6b0472c9b2219127d'));
  const paired=pairs(rows);
  assert.ok(paired.every(p=>p.strict && p.gap===5 && p.refuted===0));
  assert.deepEqual(paired.map(p=>[p.tokens,p.uncached]),[
    [46701,-14321],[52172,-8038],[20085,-8379],[31828,-5670],[23041,-3075],[-3526,-6349]
  ]);
  for(const {i,gains} of paired) assert.deepEqual(gains,{
    newInputs:i?[]:['[0,1]'],lostInputs:[],newlyExposed:[],namedOnExisting:[i?4:2],namedOnNew:[],lost:[]
  });
  for(const [k,group] of [rows.slice(0,6),rows.slice(6)].entries()){
    const sum=key=>group.reduce((s,r)=>s+r[key],0);
    assert.deepEqual(['caught','surviving','available','joint','tokens','uncached'].map(sum),
      k?[9,9,18,11,744755,76970]:[9,3,18,6,574454,122802]);
  }
  rows[0].strict=false;
  assert.equal(pairs(rows)[0].gains,null);
});
