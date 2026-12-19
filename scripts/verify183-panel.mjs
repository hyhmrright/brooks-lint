import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as original from './verify173-panel.mjs';
import { retry } from './verify173-anchors.mjs';
import { check } from '../skills/brooks-test/scripts/check-witness.mjs';
import { freezeReplay } from '../skills/brooks-test/scripts/joint-gate.mjs';
import { screenHistory } from './history-screen.mjs';
import { digest } from './codex-eval.mjs';
import { prompt as batch } from './verify182-panel.mjs';

export { stacksFrom } from './verify175-panel.mjs';
export const arms=['retry173','screen183'];
const pins=readFileSync(new URL('../evals/codex/verify183-projects.json',import.meta.url),'utf8');
assert.equal(digest(pins),'4417cf77f9c30a6660b5084ea65c4ccb3aaf62a1acd5307c124ef49a6bc6e924');
export const projects=JSON.parse(pins);
const raw=readFileSync(new URL('../evals/codex/verify183-screen.json',import.meta.url),'utf8');
assert.equal(digest(raw),'f8e04367a4f4c5aadba5c1dfef07557b5965775e5b2688d08067ab0bbeb8ebf6');
export const screen=JSON.parse(raw);

// Only use the reviewed suite ledger. The second copy and public outputs
// are reserved for independent preflight and post-delivery adjudication.
export function screened({projects,screen},i,limit=2){
  const p=projects[i],runs=screen.tests[i];
  const {first:line,source}=p.config;
  const site={repo:p.repo,revision:p.commit,file:Object.keys(p.files)[0],line,source};
  const {baseline,vectors}=original.inventory(p.config);
  const candidates=[...vectors.values()].slice(baseline);
  const evidence=runs.slice(1).map(r=>({...site,edited:r.line,baselinePassed:
    runs[0].line===null && !runs[0].failures.length,
    suite:r.failures.length?'assertion-failed':'passed',assertion:r.failures[0]}));
  const decisions=screenHistory(site,candidates,evidence);
  const extra=decisions.filter(r=>r.status==='eligible').slice(0,limit).map(r=>r.tuple);
  const config={...p.config};
  if(extra.length){
    const {groups}=check({...config,history:{extra}});
    config.history={};
    for(const tuple of extra){
      const id=Object.keys(groups).find(k=>groups[k].some(t=>JSON.stringify(t)===JSON.stringify(tuple)));
      assert.ok(id);
      (config.history[id]??=[]).push(tuple);
    }
  }
  freezeReplay(config);
  const {source:body,...header}=config;
  const format=p.format+' Verify controls and use this input for both calls. Input='+JSON.stringify(header)+'\n'+body;
  return {decisions,project:{...p,format,config}};
}

export function panel(arm){
  assert.ok(arms.includes(arm));
  if(arm==='retry173') return original.panel('short173',projects);
  return projects.map((_,i)=>screened({projects,screen},i).project);
}
export function prompt(p,arm){
  assert.ok(arms.includes(arm));
  return arm==='retry173'?retry.prompt(p):batch(p,'batch182');
}
