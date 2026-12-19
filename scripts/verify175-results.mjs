import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { replay } from './verify173-results.mjs';
import { archive,coverage,summary as aggregate } from './verify174-results.mjs';
import * as panel from './verify175-panel.mjs';

const suite=[panel,'business.json','a1f8fb82bf2f9c0b65ea494ccff86051717c4383f7270afa0f4caeddc5d6bd9d'];
const inputs=panel.panel('retry173');
const prefixes=['Pack ','Season ','Line '];
export function results(data) {
  panel.controls(data.chains);
  assert.equal(new Set(data.records.map(r=>r.trace)).size,data.records.length);
  assert.equal(data.tests.length,inputs.length);
  const audits=inputs.map((p,i)=>{
    const runs=data.tests[i];
    const stacks=data.publicStacks[i];
    assert.ok(stacks.some(s=>s.frames[0]==='main.main' &&
      s.frames.includes(['/field.(*Composite).Pack','/calendar.(*Lunar).GetShuJiu','.(*Poly).IntersectsLine'][i])));
    return [
      coverage(p,runs),
      coverage(p,runs,r=>r.changes.length>0),
      coverage(p,runs,r=>r.changes.some(c=>c.startsWith(prefixes[i])))
    ];
  });
  return replay(data,suite).map((row,j)=>{
    const [base,api,business]=audits[row.i].map(audit=>audit(data.records[j],row));
    return {...base,api:api.surviving,apiTotal:api.available,
      business:business.surviving,businessTotal:business.available};
  });
}

export function summary(rows) {
  return aggregate(rows).map(total=>{
    const group=rows.filter(r=>r.arm===total.arm);
    for (const key of ['api','apiTotal','business','businessTotal'])
      total[key]=group.reduce((s,r)=>s+r[key],0);
    return total;
  });
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const root=process.argv[2];
  const data=root?{...archive(root,suite),publicStacks:inputs.map((_,i)=>
    JSON.parse(readFileSync(join(root,'public-'+i,'stacks.json'))))}:
    JSON.parse(readFileSync(new URL('../evals/codex/verify175.json',import.meta.url)));
  const rows=results(data);
  if (root) console.log(JSON.stringify(data,null,2));
  else {
    console.table(rows);
    for (const round of [1,2,3,0]) console.table(summary(rows.filter(r=>!round || r.round===round)));
  }
}
