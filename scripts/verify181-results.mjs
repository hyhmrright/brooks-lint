import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { collect,replay } from './verify173-results.mjs';
import { gains } from './verify179-audit.mjs';
import * as panel from './verify181-panel.mjs';
import { reference,preflight } from './verify181-reference.mjs';

const suite=[panel,'callers.json','c7cd1af341393cfc352d3c6224a1bd522b1684a606573fcec32b94c56c958550'];

export function audit(answer,i,ref=reference(i)){
  const {source,domain,first}=panel.projects[i].config;
  const {tests,tables,verdict}=ref;
  const body=answer.split(/^## Findings\s*$/m)[1].split(/^## Summary/m)[0];
  const caught=new Set(),named=new Set(),points=new Set(),exposed=new Set(),detecting=new Set();
  for(const [,literal] of body.matchAll(/`(\s*\[\s*\d+[^\n`]+)`/g)){
    const [line,from,to,args,before,after]=JSON.parse(literal);
    assert.equal(line,first);
    assert.equal(source.split(from).length,2);
    const j=tests.findIndex(t=>t.line===source.replace(from,()=>to));
    const key=JSON.stringify(args);
    const k=domain.findIndex(a=>JSON.stringify(a)===key);
    assert.ok(j>0 && k>=0);
    assert.deepEqual([before,after],[tables[0][k],tables[j][k]]);
    const status=verdict(j,k);
    assert.ok(['detected','refuted'].includes(status));
    (status==='refuted'?caught:named).add(j);
    points.add(key);
    // The same input can expose a different omission from the one named.
    for(let m=1;m<tests.length;m++) if(verdict(m,k)==='detected'){
      exposed.add(m);
      detecting.add(key);
    }
  }
  return {caught:[...caught],named:[...named],points:[...points],exposed:[...exposed],detecting:[...detecting]};
}

export function results(data){
  const refs=panel.projects.map((_,i)=>reference(i));
  assert.equal(new Set(data.records.map(r=>r.trace)).size,data.records.length);
  return replay(data,suite).map((row,j)=>{
    const record=data.records[j],ref=refs[row.i];
    const verified=audit(record.answer,row.i,ref);
    const base=ref.measure(record,row);
    assert.equal(verified.caught.length,base.caught);
    if(row.strict && !row.invalid) assert.equal(verified.named.length,base.surviving);
    return {...base,verified};
  });
}

export function pairs(rows){
  assert.equal(rows.length,12);
  return rows.slice(0,6).map((a,j)=>{
    const b=rows[j+6];
    const {i,round}=a;
    assert.deepEqual([a.arm,b.arm,b.i,b.round],['exact172','retry173',i,round]);
    const strict=a.strict && b.strict && !a.invalid && !b.invalid;
    const delta=gains(a.verified,b.verified);
    const lost=a.verified.named.filter(id=>!b.verified.named.includes(id));
    return {i,round,strict,gains:strict?{...delta,lost}:null,
      gap:a.score==null || b.score==null?null:Math.abs(a.score-b.score),
      refuted:b.caught-a.caught,tokens:b.tokens-a.tokens,uncached:b.uncached-a.uncached};
  });
}

if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url){
  const root=process.argv[2];
  if(root){
    preflight(root,false,true);
    preflight(join(root,'..','confirm'),true,true);
  }
  const data=root?collect(root,suite):JSON.parse(readFileSync(new URL('../evals/codex/verify181.json',import.meta.url)));
  const rows=results(data);
  if(root) console.log(JSON.stringify(data,null,2));
  else console.log(JSON.stringify({rows,pairs:pairs(rows)},null,2));
}
