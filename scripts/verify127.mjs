import assert from 'node:assert/strict';
import { load } from './equivalence-panel.mjs';
import { buildInventory } from './evidence-inventory.mjs';
import { inventory as previous,compareGuides } from './verify126.mjs';
import { projects } from './verify126-design.mjs';
import * as design from './verify127-design.mjs';

const observations=load('verify127-native','85c87da0f71c181567cfcf7e21b7e9fab9e3acb78911fb9db841dce1229d867f');
assert.deepEqual(design.projects.slice(0,3),projects);
export function inventory(i) {
  if(i<3) return previous(i);
  return buildInventory(i,observations,{...design,valid:Number.isSafeInteger,rejectCaught:true});
}

export function experiment(data,dir,retest=false) {
  return compareGuides(data,dir,design,inventory,(output,j)=>{
    assert.ok(output.includes('Final output check'));
    assert.equal(output.includes('Establish the baseline first'),Boolean(j && retest));
    assert.equal(output.includes('Check independence before counting'),Boolean(j));
  });
}
