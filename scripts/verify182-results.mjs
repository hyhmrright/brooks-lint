import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { collect,replay } from './verify173-results.mjs';
import { gains } from './verify179-audit.mjs';
import * as panel from './verify182-panel.mjs';
import { reference,preflight } from './verify182-reference.mjs';

import { turnCost } from './turn-cost.mjs';

export function archive(root,definition=suite){
  const data=collect(root,definition,{keepFailures:true});
  for(const r of data.records){
    const raw=readFileSync(join(root,r.arm,r.i+'-'+r.round,'events.jsonl'),'utf8');
    const events=raw.trim().split('\n').map(JSON.parse);
    const calls=events.filter(e=>e.type==='item.completed' && e.item.type==='command_execution').map(e=>e.item);
    const errors=calls.filter(c=>c.command.includes('--joint') && c.exit_code!==0)
      .map(c=>c.aggregated_output.trim().slice(0,120));
    const reads=calls.filter(c=>!c.command.includes('--joint')).length;
    if(r.failure){
      r.cost={total:null,uncached:null,repeatedOutputs:null,errors,reads};
      continue;
    }
    const {total,uncached,commands,repeatedOutputs}=turnCost(events);
    assert.equal(commands,r.calls);
    r.cost={total,uncached,repeatedOutputs,errors,reads};
  }
  return data;
}

const suite=[panel,'batch.json','03ef579d3e4b7ffa05d6e45207360d2e6385896bcc25008d4599470d36e84d55'];

export function audit(answer,i,ref=reference(i),projects=panel.projects){
  const {source,domain,first}=projects[i].config;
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
  return replay(data,suite,{keepFailures:true}).map((row,j)=>{
    if(row.failure) return row;
    const record=data.records[j],ref=refs[row.i];
    const verified=audit(record.answer,row.i,ref);
    const base=ref.measure(record,row);
    assert.equal(verified.caught.length,base.caught);
    if(row.strict && !row.invalid) assert.equal(verified.named.length,base.surviving);
    assert.deepEqual([record.cost.total,record.cost.uncached],[row.tokens,row.uncached]);
    return {...base,verified,cost:record.cost};
  });
}

export function pairs(rows,left=0,right=2,arms=panel.arms){
  assert.equal(rows.length,arms.length*6);
  return rows.slice(left*6,left*6+6).map((a,j)=>{
    const b=rows[j+right*6];
    const {i,round}=a;
    assert.deepEqual([a.arm,b.arm,b.i,b.round],[arms[left],arms[right],i,round]);
    const strict=a.strict && b.strict && !a.invalid && !b.invalid;
    if(a.failure || b.failure) return {i,round,strict:false,gains:null,gap:null,refuted:null,tokens:null,uncached:null};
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
  const data=root?archive(root):JSON.parse(readFileSync(new URL('../evals/codex/verify182.json',import.meta.url)));
  const rows=results(data);
  if(root) console.log(JSON.stringify(data,null,2));
  else console.log(JSON.stringify({rows,exact:pairs(rows),retry:pairs(rows,1),baseline:pairs(rows,0,1)},null,2));
}
