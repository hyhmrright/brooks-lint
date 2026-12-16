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

const threshold=process.argv[3]==='threshold';
const transfer=threshold || process.argv[3]==='transfer';
const projects=transfer?load('verify156-projects','4e81b2e87059c0c9a61847feb5447dd255bfcee984279d4528f616f1b2b58d33'):load('verify155-projects','288698f8242e967a8fbf7e0735194d04ae64976cc7c0e276f0f7887775fed122');
const configs=transfer?load('verify156-controls','a06f0a84b174f95b2b57d610474762b4d18dbc1e5bda902a7dfc488aaac03a3e'):load('verify155-controls','812f2c66423725208e58fbff71890a4cfa9ee8e8876cd907ebd7d382c5fc14a3');
for (const [i,data] of configs.entries()) {
  if (threshold && i!==0) continue;
  const {source,first,ast,domain,controls}=data;
  if (threshold) ast.probes='threshold';
  if (process.argv[3]==='repeat') ast.probes='extended';
  const lines=source.split('\n');
  const pinned=snapshot(process.argv[2],projects[i])[0].content.split('\n');
  assert.deepEqual(pinned.slice(first-1,first-1+lines.length),lines);
  const inputs=domain.concat(controls.map(c=>c[0]));
  const expected=transfer?inputs.map(([x,a,b])=>{
    if (i===0) return Buffer.byteLength(x)>=a;
    if (i===1) return x<a?a:x>b?b:x;
    return x < -a ? 0 : x < 0 ? a+x : x>a?a:x;
  }):inputs.map(([a,b])=>i===0?b>a:i===1?
    new Date(Date.UTC(a,1,29)).getUTCMonth()===1:(a>=0 && a<=b)||(a<=0 && a>=b));
  const asserted=out=>!transfer && i===1?(out?366:365):out;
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
      const params=transfer?'paramValue string,min int':'threshold,value float64';
      const funcs=bodies.map(body=>'func('+params+')bool{\n'+body+'\n}').join(',\n');
      const program='package main\nimport ("encoding/json"; "os")\nfunc main(){var out [][]bool;'+
        'for _,f:=range []func('+params+')bool{'+funcs+'}{var row []bool;'+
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
      const key=threshold?(expected[k]?'accept':'reject'):id;
      if (threshold) assert.ok(expected.every((v,n)=>v===row[n] || v===expected[k]));
      (verified[key]??=[]).push([...edit,inputs[k],expected[k],row[k]]);
    }
  }
  assert.deepEqual(verified,groups);
  console.log(projects[i].entry,domain.length,edits.length,Object.values(verified).flat().length);
}
