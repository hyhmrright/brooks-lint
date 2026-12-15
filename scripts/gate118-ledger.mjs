import { load } from './equivalence-panel.mjs';
import { buildInventory } from './evidence-inventory.mjs';
import { adjacentEvidence } from './evidence-score.mjs';
import { spaced, summarize as previous, compare } from './gate116-ledger.mjs';
import { projects,rules,labels,domain,oracle } from './gate118-design.mjs';
export { compare };
export const data=load('gate118-data','345c6e9e8bb3169af318bbbadb2e4ecc9b774e8e4182f4395ca1c5c255c85e29');

export function inventory(i) {
  const valid=v=>i===0?Number.isInteger(v):Array.isArray(v)&&v.length===2&&Number.isInteger(v[1])&&
    (i===1?Array.isArray(v[0])&&v[0].every(s=>typeof s==='string'):typeof v[0]==='string');
  return adjacentEvidence(spaced(buildInventory(i,data[i],
    {projects,rules,labels,domain,oracle,valid,rejectCaught:true}),data[i].rows));
}

// Compare only directly observed classes. No carry-forward and no inference
// that identical verified subsets resolve the outstanding claims.
export function splitTies({rounds,rawConflicts}) {
  return rawConflicts.map(([a,b])=>{
    const left=rounds[a-1].direct.classes,right=rounds[b-1].direct.classes;
    const lost=left.filter(x=>!right.includes(x));
    const gained=right.filter(x=>!left.includes(x));
    return {a,b,lost,gained,verifiedDrift:Boolean(lost.length||gained.length)};
  });
}
export function summarize(plan,reports) {
  const result=previous(plan,reports);
  return result&&{...result,ties:splitTies(result)};
}
