import assert from 'node:assert/strict';
import { reads } from './verify184-reads.mjs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readFileSync } from 'node:fs';
import { load } from './equivalence-panel.mjs';
import { archive,pairs } from './verify182-results.mjs';
import { measure } from './verify183-results.mjs';
import { results as previous } from './verify186-results.mjs';
import { results as earlier } from './verify185-results.mjs';
import * as prior from './verify185-reference.mjs';
import * as spec from './verify184-reference.mjs';
import { repeat,control } from './verify186-candidate.mjs';
import * as retained from './verify186-panel.mjs';
import * as delivery from './verify186-reference.mjs';
import * as fresh from './verify187-reference.mjs';
import * as study from './verify187-panel.mjs';
import { focused } from './verify187-candidate.mjs';

const definitions={
  blind:[focused(study,true),'focused.json','121259803705ad760cd6699ce08720185f63a36e20a3475bf360787fc8c53f78'],
  delivery:[focused(retained),'delivery187.json','c00076ec7c4954a43d236ef54571e7fc479d4ffd4e64d0d275c3c31cf19b7436'],
  errors:[focused(repeat),'errors187.json','38a9769ea88d3d7a079ebc267b84294c351b41dc13f388a454bbf06c525c390c'],
  preview:[focused(control),'preview187.json','fba07229780b07c693941f5174b643e2ecf2b0009303e258cd8f04097bfe3067']
};
const sources={blind:fresh,delivery,errors:prior,preview:spec};

export function capture(root,name){
  const definition=definitions[name];
  const {preflight}=sources[name];
  preflight(root);
  preflight(join(root,'..','confirm'),true);
  const data=archive(root,definition);
  for(const r of data.records){
    r.reads=reads(root,definition[0].panel(r.arm)[r.i],r);
    if(r.failure){
      const events=readFileSync(join(root,r.arm,r.i+'-'+r.round,'events.jsonl'),'utf8').trim().split('\n').map(JSON.parse);
      r.attempts=events.filter(e=>e.type==='item.completed' && e.item.type==='command_execution'
        && e.item.command.includes('--joint')).length;
    }
  }
  return data;
}

export function rows(data,name){
  return measure(data,definitions[name],sources[name].reference);
}

export function results(data){
  const old=load('verify185','7f5559dcdaf4375b3bf3eb5d481a05af09331dde47d0118b030095f9f625ad9a');
  const last=load('verify186','2da1275c2e0a7d4b87869325c6bc65196802614ba8e14fbab57a007a4666729f');
  const all=[old.compact,...Object.values(last),...Object.values(data)].flatMap(d=>d.records);
  assert.equal(new Set(all.map(r=>r.trace)).size,all.length);
  const measured=Object.fromEntries(Object.keys(definitions).map(name=>[name,rows(data[name],name)]));
  const archived=previous(last);
  const compare=(base,current)=>pairs([...base,...current],0,1,[base[0].arm,'focused187']);
  return {...measured,comparisons:pairs(measured.blind,0,1,definitions.blind[0].arms),
    retained:compare(archived.blind.slice(0,6),measured.delivery),
    frozen:compare(earlier(old).rows.slice(0,6),measured.errors),
    vsSetup:compare(archived.blind.slice(6),measured.delivery),
    vsRetention:compare(archived.retention,measured.errors)};
}

if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url){
  const [, ,root,last,old,earlier]=process.argv;
  const data=root?{
    blind:capture(root,'blind'),delivery:capture(last,'delivery'),
    errors:capture(old,'errors'),preview:capture(earlier,'preview')
  }:JSON.parse(readFileSync(new URL('../evals/codex/verify187.json',import.meta.url)));
  const report=results(data);
  console.log(JSON.stringify(root?data:report,null,2));
}
