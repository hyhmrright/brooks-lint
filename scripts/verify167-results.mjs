import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { collect,summarize } from './verify162-results.mjs';
import { republican } from './verify165-panel.mjs';
import { supplemental,luxon } from './verify166-panel.mjs';
import { identifiers,routing,wider } from './verify167-panel.mjs';
import { reconcile } from './verify167-joint.mjs';

const read=name=>JSON.parse(readFileSync(new URL('../evals/codex/'+name+'.json',import.meta.url)));
const arms=['host','fixed'];
const panels={python:supplemental,js:luxon,fresh:identifiers,routing};

export function results(data) {
  const old=read('verify166');
  const separate=summarize(read('verify165').first,['ledger','separate'],republican)
    .filter(r=>r.arm==='separate');
  const seen=new Set();
  const rows=[];
  for (const [key,panel] of Object.entries(panels)) {
    const batch=data[key];
    const fresh=key==='fresh' || key==='routing';
    const base=fresh?batch:old[key];
    assert.deepEqual(batch.locks,base.locks);
    const records=fresh?batch.records:[...base.records,...batch.records];
    for (const {trace} of records) {
      assert.ok(!seen.has(trace));
      seen.add(trace);
    }
    const all=summarize({...batch,records},key==='routing'?arms:[...arms,'lean'],panel,{keepRejected:true});
    for (const [n,r] of all.entries()) {
      const {i,arm,round,score,strict,invalid,tokens,uncached}=r;
      const id=key+'-'+i;
      const row={id,arm,round,score,strict,invalid,tokens,uncached};
      rows.push(row);
      if (arm!=='fixed') continue;
      const config=panel[i].config;
      const join=checksum=>reconcile(config,batch.locks[i],records[n],{checksum,additional:key==='fresh'?wider[i]:[]});
      const {final,caught}=join(true);
      const vectors=f=>new Set(f.proposals.examples.map(e=>e.behavior));
      const body=vectors(final);
      const initial=fresh?vectors(join(false).final):body;
      const previous=key==='python'?separate.find(s=>s.i===i && s.round===round):null;
      const ref=all.find(s=>s.arm==='host' && s.i===i && s.round===round);
      const lost=(set,reference)=>reference.behaviors.filter(v=>!set.has(v)).length;
      Object.assign(row,{joint:final.score,caught:caught.length,examples:final.proposals.examples.length,
        reference:ref.behaviors.length,before:lost(initial,ref),missed:lost(body,ref),
        prior:previous?.behaviors.length??0,priorLost:previous?lost(body,previous):0});
    }
  }
  return rows;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const [, ,mode,key,index='0',round='1']=process.argv;
  if (mode==='collect') {
    const root=key??'_workspace';
    const data={python:collect(root+'/verify166',['lean'],supplemental),
      js:collect(root+'/verify166/js',['lean'],luxon),
      routing:collect(root+'/verify167/routing',arms,routing,{keepRejected:true}),
      fresh:collect(root+'/verify167',[...arms,'lean'],identifiers,{keepRejected:true})};
    results(data);
    console.log(JSON.stringify(data,null,2));
  } else if (mode==='report') {
    const batch=read(key==='fresh' || key==='routing'?'verify167':'verify166')[key];
    const record=batch.records.find(r=>r.i===Number(index) && r.round===Number(round) && r.arm==='fixed');
    const bundle=reconcile(panels[key][index].config,batch.locks[index],record,{additional:key==='fresh'?wider[index]:[]});
    console.log(JSON.stringify(bundle,null,2));
  } else console.table(results(read('verify167')));
}
