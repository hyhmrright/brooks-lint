// Post-collection replay. Only reviewed constants enter the native runners.
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { execute } from './gate116-execute.mjs';
import { panel } from './gate116-panel.mjs';
import { projects,domain,oracle } from './gate116-design.mjs';
import { buildInventory } from './evidence-inventory.mjs';
import { load } from './equivalence-panel.mjs';

const add='self._flags.add(value)';
const error='raise ValueError(msg)';
const replace="staticFnName.replace(splitBy, ' ')";
const rules=[null,[
  [error,['self._flags.clear()',add].map(action=>action+'; '+error)],
  [add,['intersection_update({value})','clear()','discard(value)'].map(action=>
    'self._flags.'+action+' if value in self._flags else '+add)],
],[
  [replace,['.','_'].flatMap(c=>[c==='.'?'/\\./g':'/_/g','/[_.]/g'].map(regex=>
    "staticFnName.replace(splitBy === '"+c+"' ? "+regex+" : splitBy, ' ')"))],
  [replace,['arguments.length > 1','arguments.length === 2',"arguments.length === 2 && splitBy === '_'"]
    .map(condition=>"staticFnName.replace("+condition+" ? '.' : splitBy, ' ')")],
]];
const labels=[null,['unchanged on rejection','repeat insertion'],['separator scope','explicit separator']];
const observed=load('state117','e860757f2d45cd416ee01adc51c2572fbfcf4945d9afb60596fcc1b53049b49e');

export function planFor(i) {
  const valid=v=>Array.isArray(v)&&(i===1?
    v.length===2&&Array.isArray(v[0])&&typeof v[1]==='boolean':
    v.length===3&&v.every(x=>x===null||typeof x==='string'));
  return buildInventory(i,observed[i-1],{projects,rules,labels,domain,oracle,valid,rejectCaught:true});
}

export function replay(parent) {
  const previous=panel();
  return [1,2].map(i=>{
    if(parent) assert.deepEqual(execute(parent,i,rules[i]),observed[i-1]);
    const plan=planFor(i);
    const arms=previous[i].queues.map(queue=>queue.flatMap(({edit,occurrences})=>
      occurrences.map(({round,finding,example})=>{
        if(!edit) return {round,finding,status:'unresolved'};
        const {status,id}=plan.verify(JSON.stringify([...edit,...example]));
        return {round,finding,status,id};
      })));
    return {repo:projects[i].repo,arms};
  });
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(replay(process.argv[2]),null,2));
