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

const projects=load('verify154-projects','8e43c428524313a271ddfcc4ec2dbf974327ddc48bbdf5c45a2b5383e5b7293c');
const configs=load('verify154-controls','2e7bde85d6e0d966a8c01b047fc0eaf832e1250f7450ecab514ee70524d9b3f7');
const span=([a,b])=>Array.from({length:b-a+1},(_,i)=>a+i);
for (const [i,data] of configs.entries()) {
  const {source,first,ast,range,product,controls}=data;
  const lines=source.split('\n');
  const pinned=snapshot(process.argv[2],projects[i])[0].content.split('\n');
  assert.deepEqual(pinned.slice(first-1,first-1+lines.length),lines);
  const domain=range?span(range).map(n=>[n]):product.slice(1).reduce((xs,axis)=>
    xs.flatMap(row=>(axis.range?span(axis.range):axis).map(n=>[...row,n])),product[0]);
  const inputs=domain.concat(controls.map(c=>c[0]));
  const expected=inputs.map(([a,b,c,d])=>i===0?Math.abs(a):i===1?
    a>=0 && a<c && b>=0 && b<d:Number.isInteger(a/b));
  assert.deepEqual(expected.slice(domain.length),controls.map(c=>c[1]));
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
      const funcs=bodies.map(body=>'func(n int)int{\n'+body+'\n}').join(',\n');
      const program='package main\nimport ("encoding/json"; "os")\nfunc main(){var out [][]int;'+
        'for _,f:=range []func(int)int{'+funcs+'}{var row []int;for _,n:=range []int{'+
        inputs.flat().join(',')+'}{row=append(row,f(n))};out=append(out,row)};json.NewEncoder(os.Stdout).Encode(out)}';
      writeFileSync(join(dir,'main.go'),program);
      outputs=JSON.parse(execFileSync('go',['run','main.go'],{...opts,cwd:dir}));
    } finally { rmSync(dir,{recursive:true,force:true}); }
  } else if (i===1) {
    const input='import json\nxs='+calls+'\nrows=[]\n'+bodies.map(body=>
      'def f(row,col,rows,cols):\n'+body+'\nrows.append([f(*x) for x in xs])').join('\n')+'\nprint(json.dumps(rows))';
    outputs=JSON.parse(execFileSync('python3',['-I','-S','-'],{...opts,input}));
  } else {
    const input='console.log(JSON.stringify(['+bodies.map(body=>
      '(num1,num2)=>{'+body+'}').join(',')+'].map(f=>'+calls+'.map(xs=>f(...xs)))))';
    outputs=JSON.parse(execFileSync(process.execPath,['--input-type=module','-'],{...opts,input}));
  }
  assert.deepEqual(outputs.shift(),expected);
  const {groups,excluded}=check(data);
  const verified={};
  for (const [j,{id,edit}] of edits.entries()) {
    const row=outputs[j];
    assert.equal(row.length,inputs.length);
    const k=row.findIndex((v,n)=>v!==expected[n]);
    const caught=controls.some(([,v],n)=>row[domain.length+n]!==v);
    if (k<0 || k>=domain.length || caught) {
      const reason=excluded.find(e=>JSON.stringify(e.edit)===JSON.stringify(edit));
      assert.equal(reason?.status,k<0||k>=domain.length?'unchanged in domain':'caught');
    } else (verified[id]??=[]).push([...edit,inputs[k],expected[k],row[k]]);
  }
  assert.deepEqual(verified,groups);
  console.log(projects[i].entry,domain.length,edits.length,Object.values(verified).flat().length);
}
