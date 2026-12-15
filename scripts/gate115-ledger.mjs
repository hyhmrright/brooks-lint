import { load } from './equivalence-panel.mjs';
import { buildInventory } from './evidence-inventory.mjs';
import { adjacentEvidence, evidenceRounds } from './evidence-score.mjs';
import { parseReport } from './report-parse.mjs';
import { scoreFindings } from '../skills/brooks-health/scripts/score-dashboard.mjs';
import { projects,rules,labels,domain,oracle } from './gate115-design.mjs';

export const data=load('gate115-data','d1567958b2a06d0816ad0b4d19c38ca3d22cd72517bbbb73b528fccaa3724d8d');
export function inventory(i) {
  const valid=v=>[
    ()=>Array.isArray(v)&&v.length===2&&(Number.isFinite(v[0])||v[0]==='NaN')&&typeof v[1]==='boolean',
    ()=>v===null||v==='ValueError',
    ()=>Array.isArray(v)&&v.every(x=>typeof x==='string'),
  ][i]();
  return adjacentEvidence(buildInventory(i,data[i],{projects,rules,labels,domain,oracle,valid,rejectCaught:true}));
}

const unique=xs=>[...new Set(xs)].sort();
const spread=xs=>xs.includes(null)?null:Math.max(...xs)-Math.min(...xs);
const minus=(a,b)=>a.filter(x=>!b.includes(x));
export function summarize(plan,reports) {
  const parsed=reports.map(text=>parseReport(text,{mode:'test'}));
  if(parsed.length!==3||parsed.some(r=>!r.valid||r.findings.some(f=>!/^T[1-6]$/.test(f.riskCode)))) return null;
  return summarizeBatches(plan,parsed.map(r=>r.findings));
}

export function summarizeBatches(plan,batches) {
  const rounds=evidenceRounds(plan,batches);
  const raw=batches.map(fs=>scoreFindings(fs).score);
  const direct=rounds.map(r=>r.direct);
  const scores=direct.map(r=>r.score);
  const sets=direct.map(r=>r.classes);
  const union=unique(sets.flat());
  const stable=union.filter(c=>sets.every(xs=>xs.includes(c)));
  const collisions=values=>values.flatMap((v,j)=>v===null?[]:values.slice(0,j).flatMap((w,k)=>
    v===w&&direct[j].identity!==direct[k].identity?[[k+1,j+1]]:[]));
  return {raw,scores,rawSpread:spread(raw),spread:spread(scores),rawConflicts:collisions(raw),
    conflicts:collisions(scores),consistent:unique(direct.map(r=>r.identity)).length===1,
    rejected:rounds.flatMap(r=>r.rejected.map(c=>c.status)),
    pending:rounds.reduce((n,r)=>n+r.pending.length,0),union,stable,rounds};
}

export function compare(plan,baseline,candidate) {
  if(!baseline||!candidate) return {passed:false,reason:'incomplete reports'};
  const losses=['union','stable'].map(k=>minus(baseline[k],candidate[k]));
  const missing=minus(plan.active,candidate.rounds[0].direct.duties);
  const passed=plan.active.length>0&&!missing.length&&losses.every(xs=>!xs.length)&&
    candidate.consistent&&!candidate.pending&&!candidate.rejected.length&&
    candidate.rawSpread<=5&&candidate.spread!==null&&candidate.spread<=5&&
    !candidate.rawConflicts.length&&!candidate.conflicts.length;
  return {passed,losses,missing};
}
