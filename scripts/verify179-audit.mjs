// Independent audit using the external clients as the truth tables.
// No report code is executed. Only read tuples in the findings section.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { projects } from './verify179-panel.mjs';

function outputs(lines,i) {
  const table=new Map();
  for (const line of lines) {
    const [name,left,right,flag,value]=line.split(' ');
    assert.equal(name,i?'Slot':'Stock');
    if (i && flag==='false') {
      assert.equal(value,'false');
      continue;
    }
    if (i) assert.equal(flag,'true');
    const key=JSON.stringify([Number(left),Number(right)]);
    assert.ok(!table.has(key));
    const result=i?value:flag;
    assert.ok((i?['true','false']:['1','0']).includes(result));
    table.set(key,result===(i?'true':'1'));
  }
  return table;
}

export function audit(answer,i,runs) {
  const {source,first,domain}=projects[i].config;
  const tables=runs.map(r=>outputs(r.changes,i));
  const base=tables[0];
  assert.deepEqual([...base.keys()],domain.map(a=>JSON.stringify(a)));
  for (const [a,b] of domain) assert.equal(base.get(JSON.stringify([a,b])),i?a<=b:a===b);
  for (const t of tables.slice(1)) for (const [k,v] of t)
    assert.equal(base.get(k),!v);
  const body=answer.split(/^## Findings\s*$/m)[1].split(/^## Summary/m)[0];
  const edits=new Set(),points=new Set();
  for (const [,literal] of body.matchAll(/`(\s*\[\s*\d+[^\n`]+)`/g)) {
    const [line,from,to,args,before,after]=JSON.parse(literal);
    assert.equal(line,first);
    assert.equal(source.split(from).length,2);
    const j=runs.findIndex(r=>r.line===source.replace(from,()=>to));
    assert.ok(j>0);
    const key=JSON.stringify(args);
    assert.deepEqual([before,after],[base.get(key),tables[j].get(key)]);
    points.add(key);
    edits.add(j);
  }
  const caught=[...edits].filter(j=>runs[j].failures.length);
  const eligible=runs.map((_,j)=>j).filter(j=>j && !runs[j].failures.length && tables[j].size);
  const named=eligible.filter(j=>edits.has(j));
  const detecting=[...points].filter(k=>eligible.some(j=>tables[j].has(k)));
  const exposed=eligible.filter(j=>detecting.some(k=>tables[j].has(k)));
  return {caught,named,exposed,detecting,points:[...points]};
}

export function gains(a,b) {
  const added=(left,right)=>right.filter(x=>!left.includes(x));
  const named=added(a.named,b.named);
  return {
    newInputs:added(a.detecting,b.detecting),
    lostInputs:added(b.detecting,a.detecting),
    newlyExposed:added(a.exposed,b.exposed),
    namedOnExisting:named.filter(j=>a.exposed.includes(j)),
    namedOnNew:named.filter(j=>!a.exposed.includes(j))
  };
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
