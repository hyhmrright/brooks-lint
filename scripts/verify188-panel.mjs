import assert from 'node:assert/strict';
import { load } from './equivalence-panel.mjs';
import { projects,baseline } from './verify188-inputs.mjs';
import { candidate } from './verify186-candidate.mjs';

export { projects };
export { prompt } from './verify186-candidate.mjs';
export const screen=load('verify188-screen','d717bff699f1c54b949e42753b59f5773a15add7609046893fee883f06fc3b9a');
export const arms=['retry173','prefix186'];
const siblings=[{control:[[5,10],false],scope:'Test_evaluator_test/TestWarningMoreThanOK',
  reads:{'evaluate_test.go':'1,37p;211,220p'}},null];
export function panel(arm){
  assert.ok(arms.includes(arm));
  return arm==='retry173'?baseline:projects.map((_,i)=>candidate({projects,screen,siblings},i));
}
