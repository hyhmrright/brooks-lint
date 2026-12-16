// Run only deterministic substitutions derived from pinned source. No report text.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { snapshot } from './test-upstream-blind.mjs';
import { load } from './equivalence-panel.mjs';
import { check } from '../skills/brooks-test/scripts/check-witness.mjs';
import { sourceEdits } from '../skills/brooks-test/scripts/source-edits.mjs';
import { isDeepStrictEqual as same } from 'node:util';
const transfer=process.argv[3]==='--transfer';
const projects=transfer?load('verify150-projects','7a60a92c9fb8bfce56fdd268c1ab4f4f73851695c444723ed50aa0153dfd07b2'):load('verify144-projects','7b90b0cb84f93548bc12c13e01fb53b2e5a8014501bf40ae7fa87f99e730ed3c');
const axis=[null,0,1,10,30,50,120],xy={range:[0,21]};
const catalog=projects.map((project,i)=>{
  const all=snapshot(process.argv[2],project)[0].content.split('\n');
  const first=transfer?(i?509:39):(i?385:34);
  const lines=all.slice(first-1,transfer?(i?516:69):(i?401:76));
  const source=lines.join('\n');
  const interval={range:[-2,12]};
  const product=transfer?(i?
    [[[]],['-5','0','1','2','100','255','300','0%','50%','100%','120%'],[1,255]]:
    [[[]],interval,interval,interval]):i?[[[10,10,10,10],[10,10,10,0],[2,4,3,6],[4,2,6,3],[2,4,0,6]],xy,xy]:
    [[[20,100],[0,5],[5,5]],axis,axis];
  const controls=transfer?(i?
    [[['300',255],255],[['-5',255],0],[['0',255],0],[['2',1],1],[['120%',255],255],[['0',255],0],[['0',255],0]]:
    [[0,10],[10,0]].flatMap(([l,h])=>[5,-1,11,0,10,5].map(x=>[[x,l,h],Math.min(10,Math.max(0,x))]))):i?[10,0].flatMap(h=>[[10,10],[15,15],[10,9],[9,10],[21,21],
    ...(h?[[10,19],[19,10],[10,20],[20,10]]:[[20,20]])]
    .map(([x,y])=>[[10,10,10,h,x,y],h>0&&x>=10&&y>=10&&x<20&&y<20])):
    [[10,50,20,50],[30,50,30,50],[null,50,20,50],[30,null,30,100],[null,null,20,100]]
      .map(([a,b,x,y])=>[[20,100,a,b],['literal',[x,y]]]);
  const data={source,first,product,controls};
  const values=i?Array.from({length:22},(_,k)=>k):axis;
  const numbers=Array.from({length:15},(_,k)=>k-2);
  const inputs=transfer?(i?product[1].flatMap(v=>[1,255].map(h=>[v,h])):
    numbers.flatMap(x=>numbers.flatMap(a=>numbers.map(b=>[x,a,b])))):
    product[0].flatMap(prefix=>values.flatMap(a=>values.map(b=>[...prefix,a,b])));
  const expected=inputs.map(([a,b,c,d,x,y])=>transfer?(i?
    Math.min(b,Math.max(0,a.endsWith('%')?parseInt(a,10)*b/100:Number(a))):
    Math.max(Math.min(b,c),Math.min(Math.max(b,c),a))):i?
    x>=a&&y>=b&&x<a+c&&y<b+d:[a,b].map(n=>Math.min(Math.max(n,c??0),d??Infinity)));
  const calls=JSON.stringify([...inputs,...controls.map(c=>c[0])]);
  function run(body) {
    const code=transfer?(i?
      [all[498],all[501],body.replace(lines[0],'const parseColorComponent = (value,max) => {'),
        'console.log(JSON.stringify('+calls+'.map(([v,m])=>parseColorComponent(v,m))))'].join('\n'):
      'import json\nT=int\n'+body+'\nprint(json.dumps([clamp(*x) for x in '+calls+']))'):i?
      'class Rectangle {\n'+body.replace(lines[0],'contains(x,y)')+'\n}\n'+
      'console.log(JSON.stringify('+calls+'.map(([x,y,width,height,u,v])=>Rectangle.prototype.contains.call({x,y,width,height},u,v))))':
      'import json, typing\nclass Measurement(typing.NamedTuple):\n    minimum: int\n    maximum: int\n'+body+
      '\nprint(json.dumps([Measurement(a,b).clamp(c,d) for a,b,c,d in json.loads(\''+calls+'\')]))';
    const r=spawnSync(i?process.execPath:'python3',i?['--input-type=module','-']:['-I','-S','-'],
      {input:code,encoding:'utf8',timeout:10000});
    assert.equal(r.status,0,r.stderr);
    const actual=JSON.parse(r.stdout);
    assert.equal(actual.length,inputs.length+controls.length);
    const caught=controls.some(([,v],k)=>!same(actual[inputs.length+k],Array.isArray(v)?v[1]:v));
    return {caught,outputs:actual.slice(0,inputs.length)};
  }
  assert.deepEqual(run(source),{caught:false,outputs:expected});
  const {groups,excluded}=check(data);
  const verified={};
  for (const {id,edit} of sourceEdits(source,first,inputs).edits) {
    const [line,from,to]=edit;
    const changed=lines.slice();
    changed[line-first]=changed[line-first].replace(from,()=>to);
    const {caught,outputs}=run(changed.join('\n'));
    const k=outputs.findIndex((v,k)=>!same(v,expected[k]));
    if (caught||k<0) {
      assert.ok(excluded.some(e=>same(e.edit,edit)&&e.status===(caught?'caught':'unchanged in domain')));
    } else (verified[id]??=[]).push([...edit,inputs[k],expected[k],outputs[k]]);
  }
  assert.deepEqual(verified,groups);
  return {data,verified};
});
console.log(JSON.stringify(catalog,null,2));
