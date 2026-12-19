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
import { results as past } from './verify189-results.mjs';
import * as retained189 from './verify189-panel.mjs';
import * as ref189 from './verify189-reference.mjs';
import * as fresh from './verify190-reference.mjs';
import * as study from './verify190-panel.mjs';
import { separate,supplements,adjacent } from './verify190-candidate.mjs';
import { guardClaim } from './guard-claim.mjs';
import { bodyDetector } from './body-detector.mjs';

const definitions={
  blind:[separate(study,true),'blind190.json','83f5152137806fe947bad21ffcaadc116ff0db2d2abfc1f7edf92a2c4aed26d3'],
  recent:[separate(retained189),'recent190.json','8fcc50a57e217c1ac5b0a71bad1632a991d80adb7e116e3ab850a51f56c126df'],
  again:[separate(retained188),'again190.json','f981f4f845a1ba8664b99fd4c5f02665b14c6e87314e99cfba904232fbd98eda'],
  known:[separate(review),'retain190.json','bb7faf1077b5b5f62b687e8c33bed214dc41acdcbf19c992a236a43dd50df206'],
  delivery:[separate(retained),'delivery190.json','235d51e4af694446f4775f49279708823082636eaf57979cd00dd817f3d927a5'],
  errors:[separate(repeat),'errors190.json','a46e653f62efcc690d3113957ad6be3e91cbeed08fea1e34400f77be9ceeeb7c'],
  diagnostic:[adjacent(retained189),'adjacent190.json','0fbda8163f4dd292e852847b7bc3f12508cee883e6f7d2f44fe338276b359b5a'],
  preview:[separate(control),'preview190.json','5697b84524e1269959c3facfc2500c0cee93a4c11bae98c8a94caec0fc4db759'],
};
const sources={blind:fresh,recent:ref189,again:ref188,known,delivery,errors:prior,diagnostic:ref189,preview:spec};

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
    const output=dir=>JSON.parse(readFileSync(join(dir,'client-'+r.i,'results.json'))).outputs;
    const runs=[root,join(root,'..','confirm')].map(output);
    r.observations=runs.map(out=>observe(r,name,out));
    const extras=supplements(definition[0].panel(r.arm)[r.i]);
    assert.ok(extras.length<=1);
    if(extras.length) r.extra=runs.map(out=>observe(r,name,out,extras[0]));
  }
  return data;
}

function observe(r,name,outputs,tuple){
  const p=definitions[name][0].projects[r.i];
  const {source,first,domain}=p.config;
  const literal=r.answer.split(/^## Findings\s*$/m)[1].match(/`(\s*\[\s*\d+[^\n`]+)`/)[1];
  const [line,from,to,args]=tuple??JSON.parse(literal);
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
    const guard=guardClaim(r.answer,...r.observations);
    const p=definition[0].panel(r.arm)[r.i];
    const [extra]=supplements(p);
    if(!extra) return {...row,guard};
    const observed=observe(r,name,outputs,extra);
    assert.deepEqual(r.extra,[observed,observed]);
    const {tests,verdict}=sources[name].reference(r.i);
    const [line,from,to,args]=extra;
    const jEdit=tests.findIndex(t=>t.line===p.config.source.replace(from,()=>to));
    const k=p.config.domain.findIndex(v=>JSON.stringify(v)===JSON.stringify(args));
    assert.ok(jEdit>0 && k>=0 && verdict(jEdit,k)==='detected');
    const primary=Object.values(p.config.history).flat().find(t=>
      t[0]===line && t[1]===from && t[2]===to);
    const supplement=bodyDetector(r.answer,primary,...r.extra.map(o=>[...args,...o.active]));
    // Preserve the original tuple-only audit for comparisons across revisions.
    return {...row,guard,supplement,restored:supplement==='verified' && row.strict &&
      row.edits.includes(jEdit) && !row.verified.detecting.includes(JSON.stringify(args))?args:null};
  });
}

export function results(data){
  const old=load('verify185','7f5559dcdaf4375b3bf3eb5d481a05af09331dde47d0118b030095f9f625ad9a');
  const last=load('verify186','2da1275c2e0a7d4b87869325c6bc65196802614ba8e14fbab57a007a4666729f');
  const priorRun=load('verify187','e356c059390afe2a7e117656a8d9b364c8bee6ffe77dd4db046134b71b554977');
  const concise=load('verify188','d7660c87c2e0139733286d1bb775a82457202e0a001bd4ab46aa7d065d718a8e');
  const guard=load('verify189','ad190de30c055118ec90f25bb7edd71716ed8e995b7e677b72ca737842ddcccc');
  const all=[...Object.values(guard),...Object.values(priorRun),old.compact,...Object.values(last),...Object.values(concise),...Object.values(data)].flatMap(d=>d.records);
  assert.equal(new Set(all.map(r=>r.trace)).size,all.length);
  const measured=Object.fromEntries(Object.keys(definitions).map(name=>[name,rows(data[name],name)]));
  const prev=past(guard);
  const compare=(base,current)=>pairs([...base,...current],0,1,[base[0].arm,'separate190']);
  const frozen=[measured.blind,prev.blind,recent(concise).blind,latest(priorRun).blind,previous(last).blind,earlier(old).rows];
  const comparisons={},retention={};
  for(const [i,key] of ['blind','recent','again','known','delivery','errors'].entries()){
    const current=measured[key].slice(-6);
    comparisons[key]=compare(frozen[i].slice(0,6),current);
    if(i) retention[key]=compare((i===1?prev.blind:prev[key]).slice(-6),current);
  }
  return {...measured,comparisons,retention};
}

if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url){
  const roots=process.argv.slice(2);
  const data=roots.length?Object.fromEntries(Object.keys(definitions).map((name,i)=>[name,capture(roots[name==='diagnostic'?1:name==='preview'?6:i],name)])):
    JSON.parse(readFileSync(new URL('../evals/codex/verify190.json',import.meta.url)));
  const report=results(data);
  console.log(JSON.stringify(roots.length?data:report,null,2));
}
