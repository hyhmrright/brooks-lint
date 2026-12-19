import assert from 'node:assert/strict';
import { load } from './equivalence-panel.mjs';
import { retry } from './verify173-anchors.mjs';
import { prompt as batch } from './verify182-panel.mjs';
import * as prior from './verify183-panel.mjs';
import { baseline,projects } from './verify184-inputs.mjs';
import { check } from '../skills/brooks-test/scripts/check-witness.mjs';
import { freezeReplay } from '../skills/brooks-test/scripts/joint-gate.mjs';
import { screenPaths } from './path-screen.mjs';

export { projects };
export const screen=load('verify184-screen','3ffb50e261c25d032d8ef554582cbec99827f0dc4c1af12dab2b52c74c17b817');
export const arms=['retry173','paths184'];

export function prepare(study,i,sibling,limit){
  const p=study.projects[i];
  const initial=prior.screened(study,i,limit).project.config;
  const config=structuredClone(initial);
  const reads={...p.reads};
  let scope=p.scope;
  if(p.repo==='go-openapi/spec'){
    config.controls.push([[2,1],false]);
    scope+=' plus TestSchemaPropertiesMarshalJSON x-order assertion (both possible map orders)';
    reads['properties.go']+=';94,116p';
    reads['properties_test.go']+=';142p;150,164p';
  }
  if(p.repo==='ozanh/ugo'){
    config.ast.types=['float','float'];
    config.controls.push([[1,1.1],false],[[1.1,1],false]);
    scope+=' plus line 1355 forward and reverse equality (unoptimized#12 and #13)';
    reads['vm_test.go']='1350,1356p;1385,1393p;3292,3294p;3449,3516p';
    reads['vm.go']='45,64p;129,157p;170,191p;270,291p';
  }
  if(sibling){
    config.controls.push(sibling.control);
    scope+=' plus '+sibling.scope;
    Object.assign(reads,sibling.reads);
  }
  const site={repo:p.repo,revision:p.commit,file:Object.keys(p.files)[0],line:config.first,source:config.source};
  const runs=study.screen.tests[i];
  const evidence=runs.slice(1).map(r=>({...site,edited:r.line,
    baselinePassed:runs[0].line===null && !runs[0].failures.length,
    suite:r.failures.length?'assertion-failed':'passed',assertion:r.failures[0]}));
  const tuples=c=>Object.values(check(c).groups).flat();
  const decision=screenPaths(site,tuples(initial),tuples(config),evidence);
  assert.ok(decision.ready,'Hold draft pending review of generated paths');
  freezeReplay(config);
  const {source,...header}=config;
  const format=p.format+' Verify controls and use this input for both calls. Input='+JSON.stringify(header)+'\n'+source;
  return {decision,project:{...p,reads,scope,config,format}};
}
export function panel(arm){
  assert.ok(arms.includes(arm));
  return arm==='retry173'?baseline:projects.map((_,i)=>prepare({projects,screen},i).project);
}
export function prompt(p,arm){
  assert.ok(arms.includes(arm));
  return arm==='retry173'?retry.prompt(p):batch(p,'batch182');
}
export const retention={projects:prior.projects,arms:['paths184'],prompt,
  panel:()=>prior.projects.map((_,i)=>prepare(prior,i).project)};
