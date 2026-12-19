import assert from 'node:assert/strict';
import { load } from './equivalence-panel.mjs';
import { projects,baseline } from './verify186-inputs.mjs';
import { candidate } from './verify186-candidate.mjs';

export { projects };
export { prompt } from './verify186-candidate.mjs';
export const screen=load('verify186-screen','05a8979b8d21a0319c9df33c6f7e8121acb07b673fe0840ed51dabcc97a3dc68');
export const arms=['retry173','prefix186'];
const siblings=[{control:[[25,30],false],scope:'greater_than_-_false',
  reads:{'evaluator_test.go':'115,143p;166,177p'}},null];
export function panel(arm){
  assert.ok(arms.includes(arm));
  return arm==='retry173'?baseline:projects.map((_,i)=>candidate({projects,screen,siblings},i));
}
