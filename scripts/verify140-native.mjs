// Differential replay on reviewed, hash-pinned excerpts only. Never run report text.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { snapshot } from './test-upstream-blind.mjs';
import { measureGo } from './measure-go-panel.mjs';
import * as go from './verify126-design.mjs';
import * as web from './verify130-design.mjs';
import { sourceEdits } from '../skills/brooks-test/scripts/source-edits.mjs';
import { check } from '../skills/brooks-test/scripts/check-witness.mjs';

const caller=['+',['+','$0',['div',['+',['bits','$0'],7],7]],'$out'];
const controls=[
  [1000,50000,0,2**32,2**32+100].map(n=>[[32768,n],Math.min(n,32768)]),
  [[[0],1,caller],[[2**24],['+',16777220,'$out'],caller],[[4294967285],4294967295,caller]],
  [[['/'],['literal',['']]],[['/hello'],['literal',['hello']]]],
];
const inventories=[];
for (const [j,[first,last]] of [[141,146],[132,148],[8,14]].entries()) {
  const design=j===2?web:go,i=j===2?1:j+1;
  const p=design.projects[i],inputs=design.domain(i),expected=inputs.map(x=>design.oracle(i,x));
  const [src,test,extra]=snapshot(process.argv[2],p).map(f=>f.content.split('\n'));
  const source=src.slice(first-1,last).join('\n');
  const {groups,excluded}=check({first,source,domain:inputs,controls:controls[j]});
  const {edits}=sourceEdits(source,first,inputs);
  const rules=edits.map(({edit:[line,from,to]})=>[line,0,from,[to]]);
  let rows;
  if(j===2) {
    // Strip static annotations from the pinned declaration, retain the exact body.
    rows=rules.map(([line,,from,[to]])=>{
      const code=src.slice();
      code[line-1]=code[line-1].replace(from,()=>to);
      const body=code.slice(first-1,last);
      body[0]='const splitPath = (path) => {';
      const r=spawnSync(process.execPath,['--input-type=module','-'],{encoding:'utf8',
        input:body.join('\n')+'\nconsole.log(JSON.stringify('+JSON.stringify(inputs)+'.map(([x])=>splitPath(x))))'});
      assert.equal(r.status,0,r.stderr);
      const values=JSON.parse(r.stdout);
      const delta=values.flatMap((v,k)=>JSON.stringify(v)===JSON.stringify(expected[k])?[]:[[k,v]]);
      return {caught:delta.some(([k])=>k===1||k===2),delta};
    });
  } else {
    const bodyFor=code=>i===1?
    ['package panel','import ("testing"; "math/bits")',...code.slice(140,146),...test.slice(15,78)]:
    ['package panel','import ("testing"; "math"; "math/bits"; "encoding/binary")',...code.slice(131,148),extra[382],extra[387],...extra.slice(394,424),...test.slice(37,44),'}',...test.slice(68,77)];
    rows=measureGo({src,inputs,expected:inputs.map(x=>go.oracle(i,x)),calls:inputs.map(x=>p.entry+'('+x.join(',')+')'),probe:'',bodyFor,rules,type:'integer',testName:i===1?'TestMinPayloadSize':'TestMaxEncodedLen'}).rows;
  }
  const survivors=[];
  rows.forEach(({caught,delta},k)=>{
    const {edit}=edits[k];
    if (caught || !delta.length) {
      assert.ok(excluded.some(e=>e.status===(caught?'caught':'unchanged in domain') &&
        JSON.stringify(e.edit)===JSON.stringify(edit)));
    } else {
      const [index,v]=delta[0];
      survivors.push([...edit,inputs[index],expected[index],v]);
    }
  });
  assert.deepEqual(survivors,Object.values(groups).flat());
  inventories.push(groups);
  console.error(p.entry,rows.length,'edits',survivors.length,'survivors',Object.keys(groups).length,'groups');
}
console.log(JSON.stringify(inventories,null,2));
