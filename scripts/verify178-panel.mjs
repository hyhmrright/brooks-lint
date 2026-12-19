import { readFileSync } from 'node:fs';
import { digest } from './codex-eval.mjs';
import assert from 'node:assert/strict';
import * as original from './verify173-panel.mjs';
import { retry } from './verify173-anchors.mjs';

export const projects=JSON.parse(readFileSync(new URL('../evals/codex/verify178-projects.json',import.meta.url)));
export const arms=['exact172','retry173'];
export function panel(arm) {
  assert.ok(arms.includes(arm));
  return original.panel(arm==='exact172'?arm:'short173',projects);
}
export const prompt=(p,arm)=>arm==='exact172'?original.prompt(p,arm):retry.prompt(p);

export { stacksFrom } from './verify175-panel.mjs';

export function controls(chains) {
  assert.equal(chains.length,projects.length*2);
  for (const [i,p] of projects.entries()) {
    const [base,forced]=chains.slice(i*2,i*2+2);
    assert.deepEqual([base.i,base.force,forced.i,forced.force],[i,false,i,true]);
    const observed=new Set(base.stacks.map(s=>JSON.stringify(s.args)));
    const oracle=([a,b])=>a>b;
    assert.deepEqual([...observed].map(k=>JSON.parse(k)).map(args=>[args,oracle(args)]),p.config.controls);
    assert.ok(forced.stacks.length);
    for (const s of [...base.stacks,...forced.stacks]) {
      assert.equal(s.frames[0],'testing.tRunner');
      assert.equal(s.frames.at(-1),['/expr/functions/removeBelowSeries.(*removeBelowSeries).Do.func2','.cmpNumberNumberF'][i]);
    }
  }
}

const raw=readFileSync(new URL('../evals/codex/verify178-screen.json',import.meta.url),'utf8');
assert.equal(digest(raw),'6d8cc2e383e3af8ddb34ee3cc4b10789319b3307dad2d0932f4b9031afa8045d');
export const screen=JSON.parse(raw);
