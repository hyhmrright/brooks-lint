import assert from 'node:assert/strict';
import { load } from './equivalence-panel.mjs';
import { projects,baseline } from './verify189-inputs.mjs';
import { candidate } from './verify186-candidate.mjs';

export { projects };
export { prompt } from './verify186-candidate.mjs';
export const screen=load('verify189-screen','d2c85efd6e181d024f25321fe361a5f99a628d41d422a93fd4ee0ad3920e8aba');
export const arms=['retry173','prefix186'];
const siblings=[null,{control:[[2,1],false],scope:'TestEvalSet rejection of 2 in [1,20,65]',
  reads:{'condition.go':'1,77p;106,112p;163,204p','condition_test.go':'1,35p;61,84p'}}];
export function panel(arm){
  assert.ok(arms.includes(arm));
  return arm==='retry173'?baseline:projects.map((_,i)=>candidate({projects,screen,siblings},i));
}
