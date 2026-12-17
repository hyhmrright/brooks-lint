// Optional differential replay of pinned decision fragments. No report text.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { snapshot } from './test-upstream-blind.mjs';
import { load } from './equivalence-panel.mjs';
import { check } from '../skills/brooks-test/scripts/check-witness.mjs';
import { sourceEdits } from '../skills/brooks-test/scripts/source-edits.mjs';

import { projects as finiteProjects, oracle } from './verify159-panel.mjs';

import { fresh, expected as contract } from './verify160-panel.mjs';

const interval=process.argv[3]==='interval';
const projected=process.argv[3]==='projected';
const blind=projected || process.argv[3]==='blind';
const finite=interval || process.argv[3]==='finite';
const paths=blind || finite || process.argv[3]==='paths';
const threshold=process.argv[3]==='threshold';
const transfer=threshold || process.argv[3]==='transfer';
const projects=projected?(await import('./verify161-panel.mjs')).sources:blind?fresh:finite?finiteProjects:paths?load('verify158-projects','7d721e45e7f659e1aaecc2d9d0306e6e14d88b649f2d355b61bc5139418d60b1'):transfer?load('verify156-projects','4e81b2e87059c0c9a61847feb5447dd255bfcee984279d4528f616f1b2b58d33'):load('verify155-projects','288698f8242e967a8fbf7e0735194d04ae64976cc7c0e276f0f7887775fed122');
const configs=paths?projects.map(p=>p.config):transfer?load('verify156-controls','a06f0a84b174f95b2b57d610474762b4d18dbc1e5bda902a7dfc488aaac03a3e'):load('verify155-controls','812f2c66423725208e58fbff71890a4cfa9ee8e8876cd907ebd7d382c5fc14a3');
for (const [i,data] of configs.entries()) {
  if (interval && i===0) continue;
  if (interval) data.ast.probes='interval';
  if (threshold && i!==0) continue;
  const {source,first,ast,domain,controls}=data;
  if (threshold) ast.probes='threshold';
  if (process.argv[3]==='repeat') ast.probes='extended';
  const lines=source.split('\n');
  const p=projects[i];
  if (projected) {
    const [path,line,hash,statement]=p.origin;
    const file=snapshot(process.argv[2],{...p,files:{[path]:hash}})[0];
    assert.equal(file.content.split('\n')[line-1],statement);
  }
  const pinned=(projected?p.implementation:snapshot(process.argv[2],p)[0]).content.split('\n');
  assert.deepEqual(pinned.slice(first-1,first-1+lines.length),lines);
  const inputs=domain.concat(controls.map(c=>c[0]));
  const expected=projected?[...p.truth,...controls.map(c=>c[1])]:blind?inputs.map(args=>contract(i,args)):finite?inputs.map(args=>oracle(i,args)):paths?inputs.map(([x,a,b])=>i===0?x>0 && x<65536:
    i===1?x<a?a:x>b?b:x:Math.sign(x)):transfer?inputs.map(([x,a,b])=>{
    if (i===0) return Buffer.byteLength(x)>=a;
    if (i===1) return x<a?a:x>b?b:x;
    return x < -a ? 0 : x < 0 ? a+x : x>a?a:x;
  }):inputs.map(([a,b])=>i===0?b>a:i===1?
    new Date(Date.UTC(a,1,29)).getUTCMonth()===1:(a>=0 && a<=b)||(a<=0 && a>=b));
  const asserted=out=>!paths && !transfer && i===1?(out?366:365):out;
  assert.deepEqual(expected.slice(domain.length).map(asserted),controls.map(c=>c[1]));
  const {edits}=sourceEdits(source,first,inputs,ast);
  const bodies=[source,...edits.map(({edit:[line,from,to]})=>{
    const copy=lines.slice();
    copy[line-first]=copy[line-first].replace(from,()=>to);
    return copy.join('\n');
  })];
  const calls=JSON.stringify(inputs);
  const opts={encoding:'utf8',timeout:30000};
  let outputs;
  if (i===0) {
    const dir=mkdtempSync(join(tmpdir(),'brooks-abs-'));
    try {
      const result=blind && !projected?'float64':'bool';
      const params=projected?'x0,x1,y0,y1 int':blind?'value,min,max float64':finite?'a,low,high float64':paths?'val int64':transfer?'paramValue string,min int':'threshold,value float64';
      const funcs=bodies.map(body=>'func('+params+')'+result+'{\n'+body+'\n}').join(',\n');
      const program='package main\nimport ("encoding/json"; "os")\nfunc main(){var out [][]'+result+';'+
        'for _,f:=range []func('+params+')'+result+'{'+funcs+'}{var row []'+result+';'+
        inputs.map(x=>'row=append(row,f('+JSON.stringify(x).slice(1,-1)+'));').join('')+
        'out=append(out,row)};json.NewEncoder(os.Stdout).Encode(out)}';
      writeFileSync(join(dir,'main.go'),program);
      outputs=JSON.parse(execFileSync('go',['run','main.go'],{...opts,cwd:dir}));
    } finally { rmSync(dir,{recursive:true,force:true}); }
  } else if (i===1) {
    const input='import json\nxs='+calls+'\nrows=[]\n'+bodies.map(body=>
      'def f('+ast.params.join(',')+'):\n'+body+'\nrows.append([f(*x) for x in xs])').join('\n')+'\nprint(json.dumps(rows))';
    outputs=JSON.parse(execFileSync('python3',['-I','-S','-'],{...opts,input}));
  } else {
    const input='console.log(JSON.stringify(['+bodies.map(body=>
      '('+ast.params.join(',')+')=>{'+body+'}').join(',')+'].map(f=>'+calls+'.map(xs=>f(...xs)))))';
    outputs=JSON.parse(execFileSync(process.execPath,['--input-type=module','-'],{...opts,input}));
  }
  assert.deepEqual(outputs.shift(),expected);
  const {groups,excluded}=check(data);
  const verified={};
  for (const [j,{id,edit}] of edits.entries()) {
    const row=outputs[j];
    assert.equal(row.length,inputs.length);
    const k=row.findIndex((v,n)=>v!==expected[n]);
    const caught=controls.some(([,v],n)=>asserted(row[domain.length+n])!==v);
    if (k<0 || k>=domain.length || caught) {
      const reason=excluded.find(e=>JSON.stringify(e.edit)===JSON.stringify(edit));
      assert.equal(reason?.status,k<0||k>=domain.length?'unchanged in domain':'caught');
    } else {
      // Independently classify the tested duties from native output changes.
      const x=inputs[k][0];
      const key=blind?'surviving':interval?
        (i===1?x<11?'paths:T':x>20?'paths:FT':'paths:FF':
          inputs[k][2]>200?'paths:T':inputs[k][2]<100?'paths:FT':'paths:FF'):finite?[
        x===0?'paths:T.accept.F':'paths:T.accept.T',
        x<11?'paths:T':'paths:FT',
        inputs[k][2]>200?'paths:T':'paths:FT',
      ][i]:paths? i===0?(x<8080?'paths:T.accept.F':x<=65535?'paths:T.accept.T':'paths:T.reject.T'):
        i===1?(x<0?'paths:R':'paths:LR'):
        row[2]!==0?'paths:FF':'paths:FT':threshold?(expected[k]?'accept':'reject'):id;
      if (threshold) assert.ok(expected.every((v,n)=>v===row[n] || v===expected[k]));
      (verified[key]??=[]).push([...edit,inputs[k],expected[k],row[k]]);
    }
  }
  // Blind cases compare all tuples without endorsing automatic grouping.
  if (blind) assert.deepEqual(verified.surviving.sort(),Object.values(groups).flat().sort());
  else assert.deepEqual(verified,groups);
  console.log(projects[i].entry,domain.length,edits.length,Object.values(verified).flat().length);
}
