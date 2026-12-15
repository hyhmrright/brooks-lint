import assert from 'node:assert/strict';
import { load } from './equivalence-panel.mjs';
import { evaluate } from './typed112-ledger.mjs';
import { history } from './typed112-history.mjs';
import { collisions } from './verified-text-panel.mjs';
import { scoreTestReport } from './score-test-report.mjs';
import { parseReport } from './report-parse.mjs';
import { projects, labels, domain, oracle, rules } from './poly114-design.mjs';

export const data=load('poly114-data','d90dcbfa1e60f9a06843c3584d2f11875b8584707478405c3791983e0035d91f');
import { buildInventory } from './evidence-inventory.mjs';
const minus=(a,b)=>a.filter(x=>!b.includes(x));

export function inventory(i,observations=data[i]) {
  const inputs=domain(i);
  const valid=(v,k)=>i===0 ? typeof v==='boolean' : i===1 ? Number.isInteger(v)||v==='ValueError' :
    Array.isArray(v)&&v.length===inputs[k][0].length&&v.every(x=>x===null||Number.isInteger(x));
  return buildInventory(i,observations,{projects,rules,labels,domain,oracle,valid});
}

export function analyze(plan,reports) {
  const scores=reports.map(text=>scoreTestReport(text));
  const batches=scores.map(s=>parseReport(s.report,{mode:'test'}).findings);
  const arm=evaluate(plan,batches);
  const trail=history(plan,arm);
  const identities=arm.rounds.map((r,j)=>{
    assert.equal(r.raw,scores[j].score);
    return {identities:[...r.identities,...r.hits].sort()};
  });
  const computed=scores.map(s=>s.score);
  const spread=xs=>Math.max(...xs)-Math.min(...xs);
  return {...arm,trail,corrections:scores.map(s=>[s.reported,s.score]),
    reportedSpread:spread(scores.map(s=>s.reported)),computedSpread:spread(computed),
    computedCollisions:collisions(identities,computed),
    complete:trail.every(batch=>batch.every(w=>w.source==='current')),
    unresolved:arm.total-arm.verified-arm.rejected};
}

export function compare(plan,blind,guided) {
  const losses=Object.fromEntries(['union','stable','classes','stableClasses','exact'].map(k=>[k,minus(blind[k],guided[k])]));
  const passed=guided.complete && guided.same && guided.sameClasses && !guided.unresolved &&
    !guided.rounds.some(r=>r.pending) && guided.rejected===0 && guided.rejected<=blind.rejected &&
    guided.computedSpread<=5 && guided.spread<=5 && !guided.computedCollisions.length &&
    Object.values(losses).every(xs=>!xs.length) && plan.active.length>0;
  return {losses,passed};
}
