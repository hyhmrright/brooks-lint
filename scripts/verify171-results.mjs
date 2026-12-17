import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { collect,summarize } from './verify162-results.mjs';
import { discover } from './verify166-probes.mjs';
import { isolation } from './verify170-panel.mjs';
import { years } from './verify170-results.mjs';
import { isolate } from './verify170-isolate.mjs';
import { strictDelivery } from '../skills/brooks-test/scripts/confirm-delivery.mjs';
import { panel171 } from './verify171-panel.mjs';
import { audit } from './verify171-audit.mjs';

const options={keepRejected:true,httpsFallback:true};
const arms=['separate','block','lean171'];

export function compare(data,prior=false,extra,selected=arms) {
  const panel=prior?isolation:panel171;
  const probes=panel('separate').map(p=>[...discover(p.config,{checksum:true}).vectors.keys()]);
  const reference=[],seen=new Set();
  return (prior?['separate','compact170']:selected).flatMap(arm=>{
    const batch=data[arm],projects=panel(arm);
    return summarize(batch,[arm],projects,options).map((row,n)=>{
      const {i,round,strict,behaviors,invalid,score,tokens,uncached}=row;
      const record=batch.records[n],lock=batch.locks[i],{config}=projects[i];
      assert.ok(!seen.has(record.trace));
      seen.add(record.trace);
      const obligation=prior && i===2?years:undefined;
      const labels=[];
      if (strict && !invalid) {
        const report=strictDelivery(config,lock)(record.answer,record.checks);
        const initial=isolate(config,report.groups,obligation).initial;
        labels.push(...Object.keys(initial.isolated));
      }
      if (arm==='separate') reference.push({behaviors,labels});
      const ref=reference[n];
      const lost=(a,b)=>a.filter(x=>!b.has(x)).length;
      const raw=new Set(behaviors);
      const sidecar=strict && !invalid && arm!=='separate'?audit(config,lock,record,obligation,extra):null;
      const retained=sidecar?.behaviors??raw;
      const isolated=new Set(sidecar?Object.keys(sidecar.labels.isolated):labels);
      return {arm,i,round,strict,invalid,score,tokens,uncached,
        probes:probes[i].length,missing:lost(probes[i],retained),
        paired:ref.behaviors.length,rawLost:lost(ref.behaviors,raw),lost:lost(ref.behaviors,retained),
        labels:ref.labels.length,rawAbsent:lost(ref.labels,new Set(labels)),absent:lost(ref.labels,isolated)};
    });
  });
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  if (process.argv[2]==='collect') {
    const data=Object.fromEntries(arms.map(arm=>[arm,
      collect('_workspace/verify171/'+arm,[arm],panel171(arm),options)]));
    compare(data);
    console.log(JSON.stringify(data,null,2));
  } else for (const prior of [true,false])
    console.table(compare(JSON.parse(readFileSync('evals/codex/verify'+(prior?170:171)+'.json')),prior));
}
