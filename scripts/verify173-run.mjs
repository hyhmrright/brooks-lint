// Explicit opt-in only. Prepare all source and prompt locks before any session.
import { mkdirSync,writeFileSync,readFileSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';
import assert from 'node:assert/strict';
import { session } from './run-codex-evals.mjs';
import { originals } from './verify162-panel.mjs';
import { freezeReplay } from '../skills/brooks-test/scripts/joint-gate.mjs';
import { digest } from './codex-eval.mjs';
import * as blind from './verify173-panel.mjs';
import { development,retry } from './verify173-anchors.mjs';

const [, ,root,mode,suite='blind']=process.argv;
const suites={blind,development,retry};
if (suite==='adjacent190') {
  const {adjacent}=await import('./verify190-candidate.mjs');
  suites[suite]=adjacent(await import('./verify189-panel.mjs'));
  const {preflight}=await import('./verify189-reference.mjs');
  preflight(root);
  preflight(join(root,'..','confirm'),true);
}
if (['blind190','recent190','again190','retain190','delivery190','errors190','preview190'].includes(suite)) {
  const {separate}=await import('./verify190-candidate.mjs');
  const {repeat,control}=await import('./verify186-candidate.mjs');
  const version={blind190:190,recent190:189,again190:188,retain190:187,delivery190:186,errors190:185,preview190:184}[suite];
  const study=version===185?repeat:version===184?control:await import(`./verify${version}-panel.mjs`);
  suites[suite]=separate(study,version===190);
  const {preflight}=await import(`./verify${version}-reference.mjs`);
  preflight(root);
  preflight(join(root,'..','confirm'),true);
}
if (suite==='isolate189') {
  const {isolated}=await import('./verify189-candidate.mjs');
  suites[suite]=isolated(await import('./verify186-panel.mjs'));
  const {preflight}=await import('./verify186-reference.mjs');
  preflight(root);
  preflight(join(root,'..','confirm'),true);
}
if (['blind189','again189','retain189','delivery189','errors189','preview189'].includes(suite)) {
  const {replayed}=await import('./verify189-candidate.mjs');
  const {repeat,control}=await import('./verify186-candidate.mjs');
  const version={blind189:189,again189:188,retain189:187,delivery189:186,errors189:185,preview189:184}[suite];
  const study=version===185?repeat:version===184?control:await import(`./verify${version}-panel.mjs`);
  suites[suite]=replayed(study,version===189);
  const {preflight}=await import(`./verify${version}-reference.mjs`);
  preflight(root);
  preflight(join(root,'..','confirm'),true);
}
if (['blind188','retain188','delivery188','errors188','preview188'].includes(suite)) {
  const {concise}=await import('./verify188-candidate.mjs');
  const {repeat,control}=await import('./verify186-candidate.mjs');
  const version={blind188:188,retain188:187,delivery188:186,errors188:185,preview188:184}[suite];
  const study=version===185?repeat:version===184?control:await import(`./verify${version}-panel.mjs`);
  suites[suite]=concise(study,version===188);
  const {preflight}=await import(`./verify${version}-reference.mjs`);
  preflight(root);
  preflight(join(root,'..','confirm'),true);
}
if (suite==='focused') {
  const {focused}=await import('./verify187-candidate.mjs');
  suites[suite]=focused(await import('./verify187-panel.mjs'),true);
  const {preflight}=await import('./verify187-reference.mjs');
  preflight(root);
  preflight(join(root,'..','confirm'),true);
}
if (['delivery187','errors187','preview187'].includes(suite)) {
  const {focused}=await import('./verify187-candidate.mjs');
  const {repeat,control}=await import('./verify186-candidate.mjs');
  const delivery=suite==='delivery187',errors=suite==='errors187';
  suites[suite]=focused(delivery?await import('./verify186-panel.mjs'):errors?repeat:control);
  const {preflight}=delivery?await import('./verify186-reference.mjs'):errors?
    await import('./verify185-reference.mjs'):await import('./verify184-reference.mjs');
  preflight(root);
  preflight(join(root,'..','confirm'),true);
}
if (suite==='holdout') suites.holdout=await import('./verify174-panel.mjs');
if (['setup','retain186','preview186','repeat186','control186'].includes(suite)) {
  const {repeat,control,revised}=await import('./verify186-candidate.mjs');
  const fresh=suite==='setup';
  const retention=suite==='retain186' || suite==='repeat186';
  const study=fresh?await import('./verify186-panel.mjs'):retention?repeat:control;
  suites[suite]=suite==='repeat186' || suite==='control186'?study:revised(study,fresh);
  const {preflight}=fresh?await import('./verify186-reference.mjs'):retention?
    await import('./verify185-reference.mjs'):await import('./verify184-reference.mjs');
  preflight(root);
  preflight(join(root,'..','confirm'),true);
}
if (suite==='compact') {
  suites[suite]=await import('./verify185-panel.mjs');
  const {preflight}=await import('./verify185-reference.mjs');
  preflight(root);
  preflight(join(root,'..','confirm'),true);
}
if (suite==='repeat185') {
  suites[suite]=(await import('./verify185-candidate.mjs')).repeat;
  const {preflight}=await import('./verify184-reference.mjs');
  preflight(root);
  preflight(join(root,'..','confirm'),true);
}
if (suite==='paths' || suite==='retention') {
  const study=await import('./verify184-panel.mjs');
  suites[suite]=suite==='paths'?study:study.retention;
  const {preflight}=suite==='paths'?await import('./verify184-reference.mjs'):await import('./verify183-reference.mjs');
  preflight(root);
  preflight(join(root,'..','confirm'),true);
}
if (suite==='history') {
  suites.history=await import('./verify183-panel.mjs');
  const {preflight}=await import('./verify183-reference.mjs');
  preflight(root);
  preflight(join(root,'..','confirm'),true);
}
if (suite==='batch') {
  suites.batch=await import('./verify182-panel.mjs');
  const {preflight}=await import('./verify182-reference.mjs');
  preflight(root,false,true);
  preflight(join(root,'..','confirm'),true,true);
}
if (suite==='callers') {
  suites.callers=await import('./verify181-panel.mjs');
  const {preflight}=await import('./verify181-reference.mjs');
  preflight(root);
  preflight(join(root,'..','confirm'),true);
}
if (suite==='structures') {
  suites.structures=await import('./verify179-panel.mjs');
  const {preflight}=await import('./verify179-results.mjs');
  preflight(root);
  preflight(join(root,'..','confirm'));
}
if (suite==='within') {
  suites.within=await import('./verify178-panel.mjs');
  const {preflight}=await import('./verify178-results.mjs');
  preflight(root);
  preflight(join(root,'..','confirm'));
}
if (suite==='mixed') {
  suites.mixed=await import('./verify177-panel.mjs');
  const {preflight}=await import('./verify177-results.mjs');
  preflight(root);
}
if (suite==='screened') {
  suites.screened=await import('./verify176-panel.mjs');
  const {preflight}=await import('./verify176-results.mjs');
  preflight(root);
}
if (suite==='business') {
  suites.business=await import('./verify175-panel.mjs');
  suites.business.controls(JSON.parse(readFileSync(join(root,'stacks','results.json'))));
}
assert.ok(Object.hasOwn(suites,suite));
const {arms,panel,prompt}=suites[suite];
assert.ok(root && ['freeze','live'].includes(mode));
const jobs=[];
const manifest=arms.map(arm=>panel(arm).map((p,i)=>{
  const files=originals(root,p);
  const text=prompt(p,arm);
  for (let round=1;round<=3;round++)
    jobs.push({arm,i,round,files,text});
  return {repo:p.repo,commit:p.commit,files:p.files,lock:freezeReplay(p.config),prompt:digest(text)};
}));
const file=join(root,suite==='blind'?'manifest.json':suite+'.json');
if (mode==='freeze') writeFileSync(file,JSON.stringify(manifest,null,2),{flag:'wx'});
else {
  assert.deepEqual(manifest,JSON.parse(readFileSync(file)));
  const options={codex:'codex',model:'gpt-6.3-astra',reasoning:'low',timeout:480000,
    auth:join(process.env.CODEX_HOME||join(homedir(),'.codex'),'auth.json')};
  for (const arm of arms) mkdirSync(join(root,arm));
  for (const round of suite==='retry'?[0]:[1,2,3]) {
    const batch=jobs.filter(j=>!round || j.round===round);
    if (round%2===0) batch.reverse();
    const results=await Promise.allSettled(batch.map(async({arm,i,round,files,text})=>{
      const destination=join(root,arm,i+'-'+round);
      mkdirSync(destination);
      await session({c:{files},arm:'with',prompt:text,options,destination});
      console.log(arm,i,round,'completed');
    }));
    for (const result of results) if (result.status==='rejected') {
      console.error(result.reason);
      process.exitCode=1;
    }
    if (results.every(r=>r.status==='rejected')) break;
  }
}
