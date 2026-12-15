// Post-collection diagnostic only. Enumerate comparisons over each bound
// without accepting executable text from reports.
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { snapshot } from './test-upstream-blind.mjs';
import { load } from './equivalence-panel.mjs';
import { projects, rules, labels, domain, oracle } from './gate116-design.mjs';
import { go } from './gate116-execute.mjs';
import { data, spaced, summarize } from './gate116-ledger.mjs';
import { buildInventory } from './evidence-inventory.mjs';
import { adjacentEvidence } from './evidence-score.mjs';

const bounds=['beginTime','endTime'];
function variants(d) {
  const [term]=rules[0][d];
  const other=term.replace(/After|Before/,d?'After':'Before');
  return [`(${term} || !${term})`,`!now.Equal(${bounds[d]})`,`(${term} || ${other})`];
}

export function intervals(parent) {
  const [source,test,...deps]=snapshot(parent,projects[0]).map(f=>f.content);
  const inputs=domain(0);
  const rows=[];
  for(const d of [0,1]) {
    const {line,original}=data[0].rows.find(r=>r.d===d);
    const lines=source.split('\n');
    assert.equal(lines[line-1],original);
    const [term]=rules[0][d];
    // A bare true leaves an unused local, unlike the tautology.
    lines[line-1]=original.replace(term,'true');
    assert.throws(()=>go(lines.join('\n'),test,inputs,...deps),err=>
      err.status===1&&err.stderr.includes('declared and not used: '+bounds[d]));
    for(const replacement of variants(d)) {
      const changed=original.replace(term,replacement);
      lines[line-1]=changed;
      const [caught,outputs]=go(lines.join('\n'),test,inputs,...deps);
      assert.equal(outputs.length,inputs.length);
      const delta=outputs.flatMap((y,k)=>y===oracle(0,inputs[k])?[]:[[k,y]]);
      rows.push({line,original,changed,d,caught,delta});
    }
  }
  return rows;
}

export function intervalPlan(extra) {
  const rows=data[0].rows.concat(extra);
  const base=buildInventory(0,{rows},{projects,rules,labels,domain,oracle,
    valid:v=>typeof v==='boolean',rejectCaught:true});
  return adjacentEvidence(spaced(base,rows));
}

const extra=load('gate116-interval','21f90cc10a5e1edb1d16af3d555069eb313c6e8d5dd9b1d3ee5fe1ba535ab27e');
export function supplemental() {
  const plan=intervalPlan(extra);
  return [load('gate116-reports','240d51c2f3038de0380cbedecf2d5097febc5eed21470a7a8f40c355e493fc77'),
    load('gate116-assisted','a37586b1182269828adcba716836dce495ec4c8c4e76c3b8fc949e50928e5114')]
    .map(a=>summarize(plan,a.runs.filter(r=>r.index===0).map(r=>r.answer)));
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href) {
  if(process.argv[2]) assert.deepEqual(intervals(process.argv[2]),extra);
  console.log(JSON.stringify(supplemental(),null,2));
}
