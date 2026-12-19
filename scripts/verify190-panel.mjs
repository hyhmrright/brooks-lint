import assert from 'node:assert/strict';
import { load } from './equivalence-panel.mjs';
import { projects,baseline } from './verify190-inputs.mjs';
import { candidate } from './verify186-candidate.mjs';

export { projects };
export { prompt } from './verify186-candidate.mjs';
export const screen=load('verify190-screen','2e4ab02c39296f22ae9e1c466126a48c5396b3ed94da627eaa342946b28ae207');
export const arms=['retry173','prefix186'];
export function panel(arm){
  assert.ok(arms.includes(arm));
  return arm==='retry173'?baseline:projects.map((_,i)=>candidate({projects,screen},i));
}
