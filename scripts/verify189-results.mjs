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
import { results as recent } from './verify188-results.mjs';
import * as retained188 from './verify188-panel.mjs';
import * as ref188 from './verify188-reference.mjs';
import * as fresh from './verify189-reference.mjs';
import * as study from './verify189-panel.mjs';
import { replayed,isolated } from './verify189-candidate.mjs';
import { guardClaim } from './guard-claim.mjs';

const definitions={
  blind:[replayed(study,true),'blind189.json','7b539d2339bf77b038e89c464144a1cc735def52288d2d82e5530a6228eec5f0'],
  again:[replayed(retained188),'again189.json','8e862b156acbe3af76b567c723e3e0dd741d6513f8084718b428fe6dcdb32340'],
  known:[replayed(review),'retain189.json','e4639e0d1f0d74464512d6a0b5d1541642706013b819ee4534801e7f109dd07d'],
  delivery:[replayed(retained),'delivery189.json','26063a1b19f3a41d26b5a3c5bd8a3393fddc8068469072f39eeaa3c9589e5ed2'],
  errors:[replayed(repeat),'errors189.json','77fa8b43c97554a938e8a7752040b453d494dc22ac681f13522c9adedca13f82'],
  preview:[replayed(control),'preview189.json','bf6ab6aa367aaf3a228aa6bc44fcd298460aa3efea6b7a39b95f730320afa4d0'],
  isolate:[isolated(retained),'isolate189.json','a3e0332d7279e53b807d2900cf402a29a24c8e825e2d649929c5b656fd64f6b6'],
};
const sources={blind:fresh,again:ref188,known,delivery,errors:prior,preview:spec,
  isolate:{preflight:delivery.preflight,reference:()=>delivery.reference(1)}};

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
    // A mixed command can exit successfully and still lack a receipt.
    r.mixedReads=events.filter(e=>e.type==='item.completed' && e.item.type==='command_execution' &&
      e.item.command.includes('--joint') && e.item.command.includes('nl -ba ')).length;
    assert.equal(r.delivery.failed,!!r.failure);
    if(!r.failure) assert.equal(r.delivery.attempts,r.joint);
  }
  // Each preflight requires both independent files to match the same archive.
  for(const r of data.records) if(!r.failure && r.arm!=='retry173'){
    const output=dir=>JSON.parse(readFileSync(join(dir,'client-'+(name==='isolate'?1:r.i),'results.json'))).outputs;
    r.observations=[root,join(root,'..','confirm')].map(d=>observe(r,name,output(d)));
  }
  return data;
}

function observe(r,name,outputs){
  const p=definitions[name][0].projects[r.i];
  const {source,first,domain}=p.config;
  const literal=r.answer.split(/^## Findings\s*$/m)[1].match(/`(\s*\[\s*\d+[^\n`]+)`/)[1];
  const [line,from,to,args]=JSON.parse(literal);
  assert.equal(first,line);
  assert.equal(source.split(from).length,2);
  const j=sources[name].reference(r.i).tests.findIndex(t=>t.line===source.replace(from,()=>to));
  const k=domain.findIndex(v=>JSON.stringify(v)===JSON.stringify(args));
  assert.ok(j>0 && k>=0);
  function read(active){
    return [0,j].map(index=>{
      const row=outputs[index][k+(active?domain.length:0)];
      const result=row.endsWith(' true');
      assert.equal(row,[active,...args,result].join(' '));
      return result;
    });
  }
  return {active:read(true),inactive:read(false)};
}

export function rows(data,name){
  const definition=definitions[name];
  return measure(data,definition,sources[name].reference).map((row,j)=>{
    if(row.failure || row.arm==='retry173') return row;
    const r=data.records[j];
    const {tables}=sources[name].reference(r.i);
    const outputs=tables.map(t=>[false,true].flatMap(active=>
      definition[0].projects[r.i].config.domain.map((a,k)=>[active,...a,active && t[k]].join(' '))));
    const expected=observe(r,name,outputs);
    assert.deepEqual(r.observations,[expected,expected]);
    return {...row,guard:guardClaim(r.answer,...r.observations)};
  });
}

export function results(data){
  const old=load('verify185','7f5559dcdaf4375b3bf3eb5d481a05af09331dde47d0118b030095f9f625ad9a');
  const last=load('verify186','2da1275c2e0a7d4b87869325c6bc65196802614ba8e14fbab57a007a4666729f');
  const priorRun=load('verify187','e356c059390afe2a7e117656a8d9b364c8bee6ffe77dd4db046134b71b554977');
  const concise=load('verify188','d7660c87c2e0139733286d1bb775a82457202e0a001bd4ab46aa7d065d718a8e');
  const all=[...Object.values(priorRun),old.compact,...Object.values(last),...Object.values(concise),...Object.values(data)].flatMap(d=>d.records);
  assert.equal(new Set(all.map(r=>r.trace)).size,all.length);
  const measured=Object.fromEntries(Object.keys(definitions).map(name=>[name,rows(data[name],name)]));
  const prev=recent(concise);
  const compare=(base,current)=>pairs([...base,...current],0,1,[base[0].arm,'guard189']);
  const frozen=[measured.blind,prev.blind,latest(priorRun).blind,previous(last).blind,earlier(old).rows];
  const comparisons={},retention={};
  for(const [i,key] of ['blind','again','known','delivery','errors'].entries()){
    const current=measured[key].slice(-6);
    comparisons[key]=compare(frozen[i].slice(0,6),current);
    if(i) retention[key]=compare((i===1?prev.blind:prev[key]).slice(-6),current);
  }
  return {...measured,comparisons,retention};
}

if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url){
  const roots=process.argv.slice(2);
  const data=roots.length?Object.fromEntries(Object.keys(definitions).map((name,i)=>[name,capture(roots[name==='isolate'?3:i],name)])):
    JSON.parse(readFileSync(new URL('../evals/codex/verify189.json',import.meta.url)));
  const report=results(data);
  console.log(JSON.stringify(roots.length?data:report,null,2));
}
