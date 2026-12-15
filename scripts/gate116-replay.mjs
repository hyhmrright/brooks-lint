import { pathToFileURL } from 'node:url';
// Supplementary replay. Never transfer old class IDs to a larger domain.
import assert from 'node:assert/strict';
import { snapshot } from './test-upstream-blind.mjs';
import { typescript } from './gate115-execute.mjs';
import { data } from './gate115-ledger.mjs';
import { projects, domain, labels, oracle, rules } from './gate115-design.mjs';
import { buildInventory } from './evidence-inventory.mjs';
import { adjacentEvidence } from './evidence-score.mjs';
import { spaced, summarize, tokens } from './gate116-ledger.mjs';
import { load } from './equivalence-panel.mjs';

const omissions=load('gate116-omitted','777413d351a22b3b8c47b59c7023e84356d5c56f3ed60370d35c4a73b60709a5');
const omitted=domain(2).filter(a=>!a[3]).map(a=>a.slice(0,3));
const expanded=i=>i===2?domain(i).concat(omitted):domain(i);
export function observe(parent) {
  const [{content:source},{content:test}]=snapshot(parent,projects[2]);
  const run=code=>typescript(code,test,omitted);
  const baseline=omitted.map(a=>oracle(2,[...a,false]));
  assert.deepEqual(run(source),[false,baseline]);
  return data[2].rows.map(({line,original,changed,caught})=>{
    const lines=source.split('\n');
    assert.equal(lines[line-1],original);
    lines[line-1]=changed;
    const [failed,outputs]=run(lines.join('\n'));
    assert.equal(failed,caught);
    assert.equal(outputs.length,omitted.length);
    return outputs.flatMap((x,k)=>JSON.stringify(x)===JSON.stringify(baseline[k])?[]:[[k,x]]);
  });
}

export function replayPlan(i) {
  const rows=data[i].rows.map((r,j)=>i!==2?r:{...r,
    delta:r.delta.concat(omissions[j].map(([k,y])=>[domain(i).length+k,y]))});
  const plan=buildInventory(i,{rows},{projects,rules,labels,domain:expanded,
    oracle:(index,a)=>oracle(index,index===2&&a.length===3?[...a,false]:a),
    valid:v=>Array.isArray(v),rejectCaught:true});
  // The frozen tokenizer rejects slash syntax. For the Go supplement
  // tokenize each side of a single space-delimited division separately.
  function goTokens(line) {
    const terms=line.split(' / ').map(tokens);
    return terms.length<=2&&terms.every(Boolean)?JSON.stringify(terms):null;
  }
  return adjacentEvidence(spaced(plan,rows,i===0?goTokens:tokens));
}

export function replay() {
  const arms=[load('gate115-reports','42e279f74c683ab65cb98a0336aae88674d370f01427d3a1e3f12795f9dd7a72'),
    load('gate115-assisted','9f3ba7e12ebccaf995187d4e64473c083499291dafbc0539b272d8fd41dc6db4')];
  return [0,2].map(i=>arms.map(a=>summarize(replayPlan(i),a.runs.filter(r=>r.index===i).map(r=>r.answer))));
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href) {
  if(process.argv[2]) assert.deepEqual(observe(process.argv[2]),omissions);
  console.log(JSON.stringify(replay(),null,2));
}
