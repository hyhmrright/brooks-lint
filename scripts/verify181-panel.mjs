import { readFileSync } from 'node:fs';
import { digest } from './codex-eval.mjs';
import assert from 'node:assert/strict';
import * as original from './verify173-panel.mjs';
import { retry } from './verify173-anchors.mjs';

export const projects=JSON.parse(readFileSync(new URL('../evals/codex/verify181-projects.json',import.meta.url)));
export const arms=['exact172','retry173'];
export function panel(arm) {
  assert.ok(arms.includes(arm));
  return original.panel(arm==='exact172'?arm:'short173',projects);
}
export const prompt=(p,arm)=>arm==='exact172'?original.prompt(p,arm):retry.prompt(p);

export { stacksFrom } from './verify175-panel.mjs';

const raw=readFileSync(new URL('../evals/codex/verify181-screen.json',import.meta.url),'utf8');
assert.equal(digest(raw),'a3cf60410d8cb89adeaa1b8ff01583e537790cf640607adf12c5d9f7d21d96bc');
export const screen=JSON.parse(raw);
