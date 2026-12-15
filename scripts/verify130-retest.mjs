import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { verifyTrace } from './cross-language.mjs';
import { analyzeBlind } from './portable-panel.mjs';
import { projects,request } from './verify127-design.mjs';
import { evaluate } from './verify125.mjs';
import { inventory } from './verify127.mjs';
import { compare } from './gate115-ledger.mjs';

import { load } from './equivalence-panel.mjs';
import { experiment } from './verify130.mjs';

function targeted(control,arm,indices,dir) {
  assert.equal(arm.model,control.model);
  assert.deepEqual(arm.runs.map(r=>r.index),indices.flatMap(i=>[i,i,i]));
  const all=[...control.runs,...arm.runs];
  assert.equal(new Set(all.map(r=>r.trace_sha256)).size,all.length);
  if(dir) for(const r of arm.runs) {
    verifyTrace(r,dir,true,false);
    const events=readFileSync(join(dir,r.index+'-'+r.round,'events.jsonl'),'utf8');
    const output=events.trim().split('\n').map(JSON.parse)
      .filter(e=>e.type==='item.completed' && e.item?.type==='command_execution')
      .map(e=>e.item.aggregated_output).join('\n');
    assert.ok(output.includes('Publish only the final witness'));
    assert.equal(output.includes('Before reporting a failing test'),indices.includes(2));
  }
  return indices.map(i=>{
    const runs=arm.runs.filter(r=>r.index===i).map(r=>({...r,index:0}));
    const [check]=analyzeBlind([projects[i]],{...arm,runs},null,request,{retainIncomplete:true});
    const plan=inventory(i);
    const [baseline,candidate]=evaluate([control,arm],i,plan);
    const comparison=compare(plan,baseline.summary,candidate.summary);
    // Partial findings remain useful for inspection but cannot establish a score.
    if(check.spread===null) {
      return {check,partial:candidate.summary,comparison:{...comparison,passed:false,reason:'incomplete report'}};
    }
    return {check,summary:candidate.summary,comparison};
  });
}

const control=load('verify128-candidate','e83ed67d0308457c3f32d96891676c8a755d97d38dc7968a8a41f2bf5e470bc4');
const interim=load('verify131-candidate','d5ac60447fee75ccae9e14aee9d0205aaacf7b45d9e4e1f9149ee6939195dcf7');
const dir=n=>process.argv[2] && join(process.argv[2],'verify'+n,'candidate','blind');
const interimResults=targeted(control,interim,[1],dir(131));
const final=load('verify132-candidate','2758824ac26a4320d4f6d4c479e5a275fab4e230553ad836bd056855766f6103');
const followUp=load('verify133-candidate','868ac183f5d3ff05e25f0181425268d9f1396baf22189306ca9b8de7e552f8ca');
const known=experiment([
  load('verify130-baseline','e1a701bd8d4cd157dfa7bca951ba112a8694e8a8f7e5ad5ad956613a42e89e7b'),
  followUp,
],process.argv[2] && join(process.argv[2],'verify133'),false,true);
const all=[interim,final,followUp].flatMap(a=>a.runs.map(r=>r.trace_sha256));
assert.equal(new Set(all).size,15);
console.log(JSON.stringify({
  interim:interimResults,
  final:targeted(control,final,[1,2],dir(132)),
  known,
},null,2));
