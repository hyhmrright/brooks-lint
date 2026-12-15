import assert from 'node:assert/strict';
import { load } from './equivalence-panel.mjs';
import * as design from './verify125-design.mjs';
import { projects as previous } from './verify124-design.mjs';
import { buildInventory } from './evidence-inventory.mjs';
import { assess,canonical } from './verify124.mjs';
import { adapt } from './verify124-supplement.mjs';
import { compare } from './gate115-ledger.mjs';
import { parseReport } from './report-parse.mjs';
import { analyzeBlind } from './portable-panel.mjs';

const generated=load('verify125-native','afa11018268b0a5f9af2e0af8f6d931fe63424426cfd7dec2cee2dfc076464a5');
const old=load('verify124-native','74416f3960af88e179bdc476916752a1f5e6fcab7660c3163941c1ee63090cbd');
const supplement=load('verify124-supplement','aa42fce338de47847970148274573032599509904a2281be390420f3b5dff413');

export function inventory(i,additional=[]) {
  const rows=generated[i].rows.concat(additional);
  if (!i) {
    assert.deepEqual(previous[0],design.projects[0]);
    for (const r of [...old[0].rows,...supplement[0].rows]) {
      const match=rows.find(x=>x.line===r.line&&x.changed===r.changed);
      const normalized={...r,type:'integer'};
      if (match) assert.deepEqual(match,normalized);
      else rows.push(normalized);
    }
  }
  const valid=v=>Number.isSafeInteger(v)||(i===2&&v==='panic');
  return buildInventory(i,{rows},{...design,rules:design.projects.map(()=>['typed-v1']),valid,rejectCaught:true});
}

export function experiment(data,dir) {
  const arms=[design.baseline,design.request].map((prompt,j)=>{
    assert.equal(data[j].model,'gpt-6.1-terra');
    return analyzeBlind(design.projects,data[j],dir && dir[j],prompt,{retainIncomplete:true});
  });
  assert.equal(new Set(data.flatMap(a=>a.runs.map(r=>r.trace_sha256))).size,18);
  return design.projects.map(({repo},i)=>{
    const plan=inventory(i);
    const catalog=new Set(plan.witnesses.map(w=>w.id)).size;
    const checks=arms.map(a=>a[i]);
    if (checks.some(c=>c.spread===null)) return {repo,checks,catalog,passed:false};
    const [baseline,candidate]=evaluate(data,i,plan);
    const gate=compare(plan,baseline.summary,candidate.summary);
    const passed=gate.passed && !checks.some(c=>c.arithmeticErrors) &&
      candidate.summary.stable.length===catalog && candidate.orders.every(o=>
        o.consistent && o.spread!==null && o.spread<=5 &&
        !o.missing.some(Boolean) && !o.invalidated.some(Boolean));
    return {repo,checks,catalog,baseline,candidate,gate,passed};
  });
}

export function evaluate(data,i,plan) {
  return data.map(a=>assess(plan,a.runs.filter(r=>r.index===i)
    .map(r=>parseReport(r.answer,{mode:'test'}).findings.map(f=>i?canonical(f):adapt(0,canonical(f))))));
}
