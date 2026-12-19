// Independent of the delivery parser. Check actual edits, input reuse and
// all charged tokens directly from final findings and raw session events.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { projects } from './verify178-panel.mjs';

// Both grids contain integers. The offsets have the same truth table as
// >= and > plus one respectively. Never execute report text.
const predicates=[
  (a,b)=>a>b,
  (a,b)=>a>=b,
  (a,b)=>a>b-1,
  (a,b)=>a>b+1,
  (a,b)=>a>b && a!==0,
  (a,b)=>a>b || a===0,
  (a,b)=>a>b && b!==0,
  (a,b)=>a>b || b===0
];

export function audit(answer,i,runs) {
  const {source,first,domain}=projects[i].config;
  const f=predicates.slice();
  if (i===1) f.splice(6,1);
  assert.equal(f.length,runs.length);
  const body=answer.split(/^## Findings\s*$/m)[1].split(/^## Summary/m)[0];
  const edits=new Set(),points=new Set();
  for (const [,literal] of body.matchAll(/`(\s*\[\s*\d+[^\n`]+)`/g)) {
    const [line,from,to,args,before,after]=JSON.parse(literal);
    assert.equal(line,first);
    assert.equal(source.split(from).length,2);
    const j=runs.findIndex(r=>r.line===source.replace(from,()=>to));
    assert.ok(j>0);
    assert.deepEqual([before,after],[f[0](...args),f[j](...args)]);
    assert.notEqual(before,after);
    const key=JSON.stringify(args);
    assert.ok(domain.some(a=>JSON.stringify(a)===key));
    points.add(key);
    edits.add(j);
  }
  const caught=[...edits].filter(j=>runs[j].failures.length);
  const eligible=f.map((_,j)=>j).filter(j=>j && !runs[j].failures.length && runs[j].changes.length);
  const named=eligible.filter(j=>edits.has(j));
  const exposed=eligible.filter(j=>[...points].some(key=>{
    const args=JSON.parse(key);
    return f[j](...args)!==f[0](...args);
  }));
  return {caught,named,exposed,points:[...points]};
}

export function raw(root) {
  const read=(...parts)=>readFileSync(join(root,...parts),'utf8');
  const rows=[];
  for (const arm of ['exact172','retry173']) for (const i of [0,1]) {
    const runs=JSON.parse(read('suite-'+i,'results.json'));
    const clients=JSON.parse(read('public-'+i,'results.json'));
    for (const [j,r] of runs.entries()) {
      assert.equal(r.line,clients[j].line);
      r.changes=clients[j].changes;
      r.failures=read('suite-'+i,j+'.log').split('\n').filter(s=>s.startsWith('--- FAIL: '));
    }
    for (const round of [1,2,3]) {
      const file=name=>read(arm,i+'-'+round,name);
      const events=file('events.jsonl').trim().split('\n').map(JSON.parse);
      const usage=events.filter(e=>e.type==='turn.completed').map(e=>e.usage);
      assert.equal(usage.length,1);
      const [{input_tokens,output_tokens,cached_input_tokens}]=usage;
      const tokens=input_tokens+output_tokens;
      rows.push({arm,i,round,tokens,uncached:tokens-cached_input_tokens,...audit(file('answer.txt'),i,runs)});
    }
  }
  return rows;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url)
  console.log(JSON.stringify(raw(process.argv[2]),null,2));
