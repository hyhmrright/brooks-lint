import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import * as original from './verify173-panel.mjs';
import { retry } from './verify173-anchors.mjs';

export const projects=JSON.parse(readFileSync(new URL('../evals/codex/verify174-projects.json',import.meta.url)));
export const arms=['exact172','retry173'];
export function panel(arm) {
  assert.ok(arms.includes(arm));
  return original.panel(arm==='exact172'?arm:'short173',projects);
}
export const prompt=(p,arm)=>arm==='exact172'?original.prompt(p,arm):retry.prompt(p);
