import assert from 'node:assert/strict';
import { load } from './equivalence-panel.mjs';
import { projects,baseline } from './verify185-inputs.mjs';
import { prepare } from './verify185-candidate.mjs';

export { projects };
export { prompt } from './verify185-candidate.mjs';
export const screen=load('verify185-screen','66ed2ec7c6a8a0b619cce33370c1171b38b5f0bc87932cfda3df549afa3f78e6');
export const arms=['retry173','compact185'];
export const siblings=[null,{control:[[2,10],false],scope:'TestMin a.min()>10 row',
  reads:{'helper_test.go':'323,328p;358,371p','helper.go':'9,33p;128,151p'}}];
export function panel(arm){
  assert.ok(arms.includes(arm));
  return arm==='retry173'?baseline:projects.map((_,i)=>prepare({projects,screen,siblings},i));
}
