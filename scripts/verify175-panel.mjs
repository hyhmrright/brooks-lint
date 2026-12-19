import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import * as original from './verify173-panel.mjs';
import { retry } from './verify173-anchors.mjs';

export const projects=JSON.parse(readFileSync(new URL('../evals/codex/verify175-projects.json',import.meta.url)));
export const arms=['exact172','retry173'];
export function panel(arm) {
  assert.ok(arms.includes(arm));
  return original.panel(arm==='exact172'?arm:'short173',projects);
}
export const prompt=(p,arm)=>arm==='exact172'?original.prompt(p,arm):retry.prompt(p);

export function stacksFrom(log,p) {
  return log.split(/^INPUT /m).slice(1).map(block=>({
    args:block.split('\n')[0].split(' ').map(Number),
    frames:block.split('created by ')[0].split('\n')
      .filter(s=>/^(github\.com\/|sort\.|testing\.tRunner|main\.)/.test(s))
      .map(s=>s.slice(0,s.lastIndexOf('(')).replace('github.com/'+p.repo,'')).reverse()
  }));
}

export function controls(chains) {
  assert.equal(chains.length,projects.length*2);
  for (const [i,p] of projects.entries()) {
    const [base,forced]=chains.slice(i*2,i*2+2);
    assert.deepEqual([base.i,base.force,forced.i,forced.force],[i,false,i,true]);
    const observed=new Set(base.stacks.map(s=>JSON.stringify(s.args)));
    const oracle=([a,b])=>i===2?a>=2:a<b;
    assert.deepEqual([...observed].map(k=>JSON.parse(k)).map(args=>[args,oracle(args)]),p.config.controls);
    assert.ok(forced.stacks.length);
    for (const s of [...base.stacks,...forced.stacks]) {
      assert.equal(s.frames[0],'testing.tRunner');
      assert.equal(s.frames.at(-1),['/sort.StringsByInt.func1','/SolarUtil.IsBefore','.ringIntersectsSegment'][i]);
    }
  }
}
