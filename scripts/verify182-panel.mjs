import { readFileSync } from 'node:fs';
import { digest } from './codex-eval.mjs';
import assert from 'node:assert/strict';
import * as original from './verify173-panel.mjs';
import { retry } from './verify173-anchors.mjs';

export const projects=JSON.parse(readFileSync(new URL('../evals/codex/verify182-projects.json',import.meta.url)));
export const arms=['exact172','retry173','batch182'];
export function panel(arm) {
  assert.ok(arms.includes(arm));
  return original.panel(arm==='exact172'?arm:'short173',projects);
}
export function prompt(p,arm) {
  if(arm==='exact172') return original.prompt(p,arm);
  if(arm==='retry173') return retry.prompt(p);
  assert.equal(arm,'batch182');
  const reads={...p.reads};
  if(p.repo==='arnodel/golua'){
    reads['runtime/lib.go']='265,284p';
    reads['runtime/thread.go']='134,145p;181,191p;414,432p';
  }
  return retry.prompt({...p,reads}).replace('Use standard format with Mode, Scope and Health Score.',`Start the --joint draft exactly as follows, replacing SCOPE and N only. Keep balanced and provisional in the map, never in Mode.
# Brooks-Lint Review

**Mode:** Test Quality Review
**Scope:** SCOPE
**Health Score:** N/100

## Test Suite Map

Read the listed caller slices together once with Setup and --brief. Reuse the numbered output. Only fetch missing lines if needed. Keep findings scoped to the listed assertions.`);
}

import { stacksFrom as parse } from './verify175-panel.mjs';

export function stacksFrom(log,p) {
  return parse(log.replaceAll('sigs.k8s.io/structured-merge-diff','github.com/kubernetes-sigs/structured-merge-diff'),p);
}


const raw=readFileSync(new URL('../evals/codex/verify182-screen.json',import.meta.url),'utf8');
assert.equal(digest(raw),'ad62e8592c3432ef27a6ee00a6f78af0ee756be8c5ef300bf3b96c1509700540');
export const screen=JSON.parse(raw);
