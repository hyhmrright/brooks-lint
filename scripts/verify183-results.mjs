import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { replay } from './verify173-results.mjs';
import { archive,audit,pairs } from './verify182-results.mjs';
import * as panel from './verify183-panel.mjs';
import { reference,preflight } from './verify183-reference.mjs';

const suite=[panel,'history.json','90e9c51b1669a17592ee1669de42cd38f90cfcf84058350989a5e8b84e2b3991'];

export function results(data){
  const rows=measure(data,suite,reference);
  return {rows,comparisons:pairs(rows,0,1,panel.arms)};
}

export function measure(data,definition,lookup){
  const [study]=definition;
  const refs=study.projects.map((_,i)=>lookup(i));
  assert.equal(new Set(data.records.map(r=>r.trace)).size,data.records.length);
  return replay(data,definition,{keepFailures:true}).map((row,j)=>{
    if(row.failure) return row;
    const r=data.records[j],ref=refs[row.i];
    assert.deepEqual([r.cost.total,r.cost.uncached],[row.tokens,row.uncached]);
    const verified=audit(r.answer,row.i,ref,study.projects);
    // Count distinct public output vectors, retaining exact edit IDs for vetoes.
    const ids=ref.tables.map(t=>ref.tables.findIndex(v=>v.every((x,k)=>x===t[k])));
    const distinct=js=>[...new Set(js.map(k=>ids[k]))];
    const available=distinct(ids.map((_,k)=>k).filter(k=>k && !ref.tests[k].failures.length && ids[k]));
    const edits=verified.named;
    for(const key of ['named','exposed']) verified[key]=distinct(verified[key]);
    assert.ok(verified.named.every(k=>available.includes(k)));
    return {...row,caught:verified.caught.length,verified,edits,available,cost:r.cost};
  });
}

if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url){
  const root=process.argv[2];
  if(root){
    preflight(root);
    preflight(join(root,'..','confirm'),true);
  }
  const data=root?archive(root,suite):JSON.parse(readFileSync(new URL('../evals/codex/verify183.json',import.meta.url)));
  const report=results(data);
  console.log(JSON.stringify(root?data:report,null,2));
}
