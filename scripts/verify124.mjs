import assert from 'node:assert/strict';
import { load } from './equivalence-panel.mjs';
import * as design from './verify124-design.mjs';
import { buildInventory } from './evidence-inventory.mjs';
import { summarizeBatches,compare } from './gate115-ledger.mjs';
import { sensitivity } from './go121.mjs';
import { parseReport } from './report-parse.mjs';
import { analyzeBlind } from './portable-panel.mjs';

const native = load('verify124-native','74416f3960af88e179bdc476916752a1f5e6fcab7660c3163941c1ee63090cbd');
export function inventory(i,extension) {
  const valid = v => i ? Array.isArray(v) && v.length===2 && Number.isInteger(v[0]) &&
    v[0]>=0 && v[0]<=0xffffffff && typeof v[1]==='string' && /^(0|[1-9]\d*)$/.test(v[1]) &&
    BigInt(v[1])<2n**128n : Number.isSafeInteger(v);
  const rules=extension ? design.rules.map((r,j)=>r.concat(extension.supplement[j])) : design.rules;
  const rows=extension ? native[i].rows.concat(extension.observations[i].rows) : native[i].rows;
  return buildInventory(i,{rows},{...design,rules,valid,rejectCaught:true});
}

// Only normalize decimal line numbers. A second array is evidence too.
export function canonical(f) {
  if (f.riskCode!=='T5') return f;
  return {...f,symptom:f.symptom.replace(/`(\s*\[[^\n`]+)`/g,(span,s)=>{
    let a;
    try { a=JSON.parse(s); } catch { return span; }
    if (Array.isArray(a) && a.length===6 && typeof a[0]==='string' &&
        /^[1-9]\d*$/.test(a[0]) && Number.isSafeInteger(Number(a[0]))) {
      a[0]=Number(a[0]);
      return '`'+JSON.stringify(a)+'`';
    }
    return span;
  })};
}

export function assess(plan,batches) {
  const summary=summarizeBatches(plan,batches);
  const sets=summary.rounds.map(r=>r.direct.classes);
  const differences=sets.flatMap((a,j)=>sets.slice(0,j).map((b,k)=>({
    rounds:[k+1,j+1],lost:b.filter(x=>!a.includes(x)),added:a.filter(x=>!b.includes(x)),
    rawTie:summary.raw[k]===summary.raw[j],
    evidenceTie:summary.scores[k]!==null && summary.scores[k]===summary.scores[j],
    different:summary.rounds[k].direct.identity!==summary.rounds[j].direct.identity,
  })));
  return {summary,differences,orders:sensitivity(plan,batches)};
}

export function experiment(data,dir) {
  const arms=[design.baseline,design.request].map((prompt,j)=>{
    assert.equal(data[j].model,'gpt-6.1-terra');
    return analyzeBlind(design.projects,data[j],dir && dir[j],prompt,{retainIncomplete:true});
  });
  assert.equal(new Set(data.flatMap(a=>a.runs.map(r=>r.trace_sha256))).size,12);
  return design.projects.map(({repo},i)=>{
    const plan=inventory(i);
    const catalog=new Set(plan.witnesses.map(w=>w.id)).size;
    const checks=arms.map(a=>a[i]);
    if (checks.some(c=>c.spread===null)) return {repo,checks,catalog,passed:false};
    const [baseline,candidate]=data.map(a=>assess(plan,a.runs.filter(r=>r.index===i)
      .map(r=>parseReport(r.answer,{mode:'test'}).findings.map(canonical))));
    const gate=compare(plan,baseline.summary,candidate.summary);
    const passed=gate.passed && !checks.some(c=>c.arithmeticErrors) &&
      candidate.summary.stable.length===catalog && candidate.orders.every(o=>
        o.consistent && o.spread!==null && o.spread<=5 &&
        !o.missing.some(Boolean) && !o.invalidated.some(Boolean));
    return {repo,checks,catalog,baseline,candidate,gate,passed};
  });
}
