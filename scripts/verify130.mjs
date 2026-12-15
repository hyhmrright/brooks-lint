import assert from 'node:assert/strict';
import { load } from './equivalence-panel.mjs';
import { compareGuides } from './verify126.mjs';
import { inventory as repeat } from './verify127.mjs';
import * as go from './verify127-design.mjs';
import * as fresh from './verify130-design.mjs';
import { buildInventory } from './evidence-inventory.mjs';

const measured=load('verify130-native','4af137a8e5aea3d6203b8c5fad0f62e7c489c6d9e37eeadafa0d1bf6296cdfb2');
export function inventory(i) {
  const valid=i ? v=>Array.isArray(v)&&v.every(x=>typeof x==='string') : Number.isSafeInteger;
  return buildInventory(i,measured[i],{...fresh,valid,rejectCaught:true});
}
export function experiment(data,dir,isRepeat,finalGuide=false) {
  return compareGuides(data,dir,isRepeat?go:fresh,isRepeat?repeat:inventory,(output,j)=>{
    assert.ok(output.includes('Establish the baseline first'));
    assert.equal(output.includes('Prove the branch outcome'),Boolean(j));
    assert.equal(output.includes('Publish only the final witness'),Boolean(j && finalGuide));
  });
}
