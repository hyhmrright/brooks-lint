import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { collect,summarize } from './verify162-results.mjs';
import { republican } from './verify165-panel.mjs';
import { supplemental,luxon } from './verify166-panel.mjs';
import { discover } from './verify166-probes.mjs';
import { reviewOverlap } from '../skills/brooks-test/scripts/range-plan.mjs';

const read=name=>JSON.parse(readFileSync(new URL('../evals/codex/'+name+'.json',import.meta.url)));
const arms=['host','fixed'];
const panel=[...supplemental,...luxon];

export function results({python,js},options) {
  const previous=read('verify165').first;
  const boundary=read('verify165-boundary');
  assert.deepEqual(python.locks.slice(0,2),previous.locks);
  assert.deepEqual(previous.locks,boundary.locks);
  const traces=[python,js,previous,boundary].flatMap(data=>data.records.map(r=>r.trace));
  assert.equal(new Set(traces).size,traces.length);
  const probes=panel.map(({config})=>discover(config,options));
  const rows=[...summarize(python,arms,supplemental),
    ...summarize(js,arms,luxon).map(row=>({...row,i: supplemental.length+row.i}))];
  const references=[...summarize(previous,['ledger','separate'],republican).filter(r=>r.arm==='separate'),
    ...summarize(boundary,['boundary'],republican),...rows.filter(r=>r.arm==='host')];
  return rows.map(({arm,i,round,score,strict,invalid,examples,behaviors,tokens,uncached})=>{
    const {vectors,groups}=probes[i];
    const {needsReview}=reviewOverlap(panel[i].config,groups);
    const comparisons={};
    for (const ref of references.filter(r=>r.i===i && r.round===round)) {
      const missed=ref.behaviors.filter(v=>!behaviors.includes(v));
      comparisons[ref.arm]={total:ref.behaviors.length,missingInReport:missed.length,
        missingInProbe:ref.behaviors.filter(v=>!vectors.has(v)).length,
        lost:missed.filter(v=>!vectors.has(v)).length};
    }
    return {arm,i,round,strict,score,examples,invalid,tokens,uncached,
      probes:vectors.size,additional:[...vectors.keys()].filter(v=>!behaviors.includes(v)).length,
      needsReview,comparisons};
  });
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const [, ,mode,root='_workspace/verify166']=process.argv;
  if (mode==='collect') {
    const data={python:collect(root,arms,supplemental),js:collect(root+'/js',arms,luxon)};
    results(data);
    console.log(JSON.stringify(data,null,2));
  } else if (mode==='probes') {
    console.log(JSON.stringify(panel.map(({config})=>discover(config).groups),null,2));
  } else {
    console.table(results(read('verify166')).map(({comparisons,...r})=>({...r,
      lost:comparisons.host.lost,prior:comparisons.separate?.lost})));
  }
}
