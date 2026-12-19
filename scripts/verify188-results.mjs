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
import * as known from './verify187-reference.mjs';
import * as review from './verify187-panel.mjs';
import { results as latest } from './verify187-results.mjs';
import { deliveryTrace } from './delivery-trace.mjs';
import * as fresh from './verify188-reference.mjs';
import * as study from './verify188-panel.mjs';
import { concise } from './verify188-candidate.mjs';

const definitions={
  blind:[concise(study,true),'blind188.json','c4783ed866f91fc0fb24516646d4d7b4af9023929030520662cd6229a39c46d7'],
  known:[concise(review),'retain188.json','611c469319a7f27e2bfc4920313b810e5e1c7f668b91d2327228db804551f120'],
  delivery:[concise(retained),'delivery188.json','41e2fa3b1975608a766e3e16b4f1ad7094227e729f9ef081fbfd1376ffa91dbf'],
  errors:[concise(repeat),'errors188.json','096818f1c4cc8eefb7bfc556c84f09078daeeb1d7bf426b2de0f4a18b634fd5c'],
  preview:[concise(control),'preview188.json','bd3929976e0397bebda5a2b90770158f68cfc1e7b719fc31fbfd27c7d1d79dfe'],
};
const sources={blind:fresh,known,delivery,errors:prior,preview:spec};

export function capture(root,name){
  const definition=definitions[name];
  const {preflight}=sources[name];
  preflight(root);
  preflight(join(root,'..','confirm'),true);
  const data=archive(root,definition);
  for(const r of data.records){
    r.reads=reads(root,definition[0].panel(r.arm)[r.i],r);
    const events=readFileSync(join(root,r.arm,r.i+'-'+r.round,'events.jsonl'),'utf8').trim().split('\n').map(JSON.parse);
    r.delivery=deliveryTrace(events);
    assert.equal(r.delivery.failed,!!r.failure);
    if(!r.failure) assert.equal(r.delivery.attempts,r.joint);
  }
  return data;
}

export function rows(data,name){
  return measure(data,definitions[name],i=>{
    const ref=sources[name].reference(i);
    if(name!=='blind' || i!==1) return ref;
    // Postflight replay in verify188-extra on both copies. Append only
    // refuted edits so the original surviving inventory stays fixed.
    const {source,domain}=study.projects[i].config;
    const tests=[...ref.tests,{line:source.replace('>=','=='),failures:['TestSuperset']},
      {line:source.replace('>=','<='),failures:['TestConvert']}];
    const tables=[...ref.tables,domain.map(([a,b])=>a===b),domain.map(([a,b])=>a<=b)];
    return {tests,tables,verdict(j,k){
      if(j<ref.tests.length) return ref.verdict(j,k);
      return tables[0][k]===tables[j][k]?'masked':'refuted';
    }};
  });
}

export function results(data){
  const old=load('verify185','7f5559dcdaf4375b3bf3eb5d481a05af09331dde47d0118b030095f9f625ad9a');
  const last=load('verify186','2da1275c2e0a7d4b87869325c6bc65196802614ba8e14fbab57a007a4666729f');
  const priorRun=load('verify187','e356c059390afe2a7e117656a8d9b364c8bee6ffe77dd4db046134b71b554977');
  const all=[...Object.values(priorRun),old.compact,...Object.values(last),...Object.values(data)].flatMap(d=>d.records);
  assert.equal(new Set(all.map(r=>r.trace)).size,all.length);
  const measured=Object.fromEntries(Object.keys(definitions).map(name=>[name,rows(data[name],name)]));
  const prev=latest(priorRun);
  const archived=previous(last);
  const compare=(base,current)=>pairs([...base,...current],0,1,[base[0].arm,'concise188']);
  return {...measured,comparisons:pairs(measured.blind,0,1,definitions.blind[0].arms),
    repeat:compare(prev.blind.slice(0,6),measured.known),
    vsFocused:compare(prev.blind.slice(6),measured.known),
    retained:compare(archived.blind.slice(0,6),measured.delivery),
    frozen:compare(earlier(old).rows.slice(0,6),measured.errors),
    vsSetup:compare(archived.blind.slice(6),measured.delivery),
    vsRetention:compare(archived.retention,measured.errors)};
}

if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url){
  const [, ,root,knownRoot,last,old,earlier]=process.argv;
  const data=root?{
    blind:capture(root,'blind'),known:capture(knownRoot,'known'),delivery:capture(last,'delivery'),
    errors:capture(old,'errors'),preview:capture(earlier,'preview')
  }:JSON.parse(readFileSync(new URL('../evals/codex/verify188.json',import.meta.url)));
  const report=results(data);
  console.log(JSON.stringify(root?data:report,null,2));
}
