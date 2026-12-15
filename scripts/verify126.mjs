import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { load } from './equivalence-panel.mjs';
import { buildInventory } from './evidence-inventory.mjs';
import { inventory as previous,evaluate } from './verify125.mjs';
import { projects as prior } from './verify125-design.mjs';
import { compare } from './gate115-ledger.mjs';
import { analyzeBlind } from './portable-panel.mjs';
import * as design from './verify126-design.mjs';

const native=load('verify126-native','8ea29a4a085383efa20ec337ee846b6a16d75ed236a8208e16ad94275a1a42e4');
export function inventory(i) {
  if(i===0) {
    assert.deepEqual(design.projects[0],prior[0]);
    return previous(0);
  }
  return buildInventory(i,native[i],{...design,valid:Number.isSafeInteger,rejectCaught:true});
}

export function experiment(data,dir) {
  return compareGuides(data,dir,design,inventory,(output,j)=>{
    assert.ok(output.includes(j?'Numeric boundaries':'Revisit unchecked decisions'));
    assert.equal(output.includes('Final output check'),Boolean(j));
  });
}

export function compareGuides(data,dir,panel,planFor,checkGuide) {
  assert.equal(data.length,2);
  const arms=data.map((arm,j)=>{
    const folder=dir && join(dir,j?'candidate':'baseline','blind');
    assert.equal(arm.model,'gpt-6.1-terra');
    if(folder) for(const r of arm.runs) {
      const events=readFileSync(join(folder,r.index+'-'+r.round,'events.jsonl'),'utf8');
      const output=events.trim().split('\n').map(JSON.parse)
        .filter(e=>e.type==='item.completed' && e.item?.type==='command_execution')
        .map(e=>e.item.aggregated_output).join('\n');
      checkGuide(output,j);
    }
    return analyzeBlind(panel.projects,arm,folder,panel.request,{retainIncomplete:true});
  });
  assert.equal(new Set(data.flatMap(a=>a.runs.map(r=>r.trace_sha256))).size,6*panel.projects.length);
  return panel.projects.map(({repo},i)=>{
    const plan=planFor(i), checks=arms.map(a=>a[i]);
    const catalog=new Set(plan.witnesses.map(w=>w.id)).size;
    if(checks.some(c=>c.spread===null)) return {repo,checks,catalog,passed:false};
    const [baseline,candidate]=evaluate(data,i,plan);
    const gate=compare(plan,baseline.summary,candidate.summary);
    const passed=gate.passed && !checks.some(c=>c.arithmeticErrors) &&
      candidate.summary.stable.length===catalog && candidate.orders.every(o=>
        o.consistent && o.spread!==null && o.spread<=5 &&
        !o.missing.some(Boolean) && !o.invalidated.some(Boolean));
    return {repo,checks,catalog,baseline,candidate,gate,passed};
  });
}
