import assert from 'node:assert/strict';
import { load } from './equivalence-panel.mjs';
import { projects,baseline } from './verify187-inputs.mjs';
import { candidate } from './verify186-candidate.mjs';

export { projects };
export { prompt } from './verify186-candidate.mjs';
export const screen=load('verify187-screen','65759370102d8d397fab52ec458f275a576e72b5d3b3612104296ce3f974ac4c');
export const arms=['retry173','prefix186'];
const siblings=[{control:[[2.718,3.14],false],scope:'TestStructMatcher_MatchValue/float/greater_than_-_no_match',
  reads:{'match/struct_test.go':'432,436p;652,660p;696,702p;768,774p'}},null];
export function panel(arm){
  assert.ok(arms.includes(arm));
  return arm==='retry173'?baseline:projects.map((_,i)=>candidate({projects,screen,siblings},i));
}
