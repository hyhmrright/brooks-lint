import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { load } from './equivalence-panel.mjs';
import { buildInventory } from './evidence-inventory.mjs';
import { analyzeBlind } from './portable-panel.mjs';
import { assess, canonical } from './verify124.mjs';
import { compare } from './gate115-ledger.mjs';
import { parseReport } from './report-parse.mjs';
import { projects as go } from './verify127-design.mjs';
import { projects as web } from './verify130-design.mjs';
import { inventory as goPlan } from './verify127.mjs';
import { inventory as webPlan } from './verify130.mjs';
import * as fresh from './verify134-design.mjs';

const measured=load('verify134-native','e5da17d8a6e4fcf61bb72e327959aa91a5bd10f1dec7d99c41c18012fabc71d9');
export function inventory(i) {
  const valid=i?Number.isSafeInteger:v=>Array.isArray(v)&&v.every(x=>typeof x==='string');
  return buildInventory(i,measured[i],{...fresh,valid,rejectCaught:true});
}

// Count only completed calculator outputs with actual checks. A script read,
// empty inventory or successful invocation of the scorer proves no replay.
export function usage(events) {
  const outputs=[];
  for(const {type,item} of events) {
    if(type!=='item.completed'||item.type!=='command_execution'||
       !/node\s+\S*check-witness\.mjs/.test(item.command)||item.exit_code!==0) continue;
    for(const line of item.aggregated_output.split('\n')) {
      let value;
      try { value=JSON.parse(line); } catch { continue; }
      if(value?.results?.length && value.results.every(r=>r.status==='survives' && r.checks.length) &&
          value.issues?.length===0) outputs.push(value);
    }
  }
  return {replay:outputs.length>0,preflight:outputs.some(v=>Number.isInteger(v.score))};
}

export function analyze(data,known,dir) {
  const projects=known?[go[1],go[2],web[1]]:fresh.projects;
  assert.equal(data.model,'gpt-6.1-terra');
  const checks=analyzeBlind(projects,data,dir,fresh.request,{retainIncomplete:true});
  return checks.map((check,i)=>{
    const plan=known?(i===2?webPlan(1):goPlan(i+1)):inventory(i);
    const runs=data.runs.filter(r=>r.index===i);
    const calls=dir && runs.map(r=>usage(readFileSync(join(dir,i+'-'+r.round,'events.jsonl'),'utf8')
      .trim().split('\n').map(JSON.parse)));
    const {summary}=assess(plan,runs.map(r=>parseReport(r.answer,{mode:'test'}).findings.map(canonical)));
    return {check,calls,summary,plan};
  });
}

export function results(root) {
  const panels=[
    [false,[[134,'baseline','23164c809842ae293de7ad08604912484130d4d6c5804f8a723475be027e8e33'],
      [134,'candidate','0b8ffc7b52464f9e188f4794ab62f0e2997967a4cec44e1135a9f94d23390798'],[137,'candidate','d9ee38bee07ee31799c101f813008f87a785284d885ac5835047e7eeab7a8bc7'],[138,'candidate','ba837ee206a53d1969ff780cc45c8d72db0d533dee78ab8dc25ed564fa2af04a']]],
    [true,[[135,'candidate','50c9083eb082fbc3c76a42e48814331d4d74af0c950df3218c3c385678821a7e'],[136,'candidate','5dac0272b50d1e4254ef9f6f96fdc3c9576a92bedd135a8972c483952a1dd9c1'],[139,'candidate','e364ab281ba54d6eedfc3a41a5a30481b3d8b8cdefe9714a17bdfc347b7d89d5']]],
  ];
  const seen=new Set();
  return panels.flatMap(([known,arms])=>{
    const reports=arms.map(([n,arm,pin])=>{
      const data=load('verify'+n+'-'+arm,pin);
      for(const r of data.runs) {
        assert.ok(!seen.has(r.trace_sha256));
        seen.add(r.trace_sha256);
      }
      return analyze(data,known,root && join(root,'verify'+n,arm,'blind'));
    });
    return reports[0].map(({plan,summary:baseline},i)=>reports.map((rs,j)=>{
      const {summary:s,check,calls}=rs[i];
      const gate=compare(plan,baseline,s);
      const prior=reports.slice(0,j).map(rs=>rs[i].summary);
      const lostAcrossArms=['union','stable'].map(key=>[...new Set(prior.flatMap(a=>a[key]))]
        .filter(id=>!s[key].includes(id)).length);
      const catalog=new Set(plan.witnesses.map(w=>w.id)).size;
      const complete=check.spread!==null && !check.arithmeticErrors;
      return {panel:arms[j].slice(0,2),...check,calls,catalog,stable:s.stable.length,union:s.union.length,
        pending:s.pending,rejected:s.rejected,ties:s.rawConflicts,
        lostAcrossArms,lost:gate.losses.map(xs=>xs.length),duties:s.rounds.map(r=>r.direct.duties),
        passed:j>0 && !lostAcrossArms.some(Boolean) && complete && reports[0][i].check.spread!==null && gate.passed && s.stable.length===catalog};
    }));
  });
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(results(process.argv[2]),null,2));
