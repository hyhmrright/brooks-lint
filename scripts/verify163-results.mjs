import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { collect,compare,summarize } from './verify162-results.mjs';
import { holdouts,expanded } from './verify163-panel.mjs';

const arms=['retain','compact'];
const read=name=>JSON.parse(readFileSync(new URL('../evals/codex/'+name+'.json',import.meta.url)));

export function results({repeat,blind,extended}) {
  const previous=read('verify162');
  assert.deepEqual(previous.locks,repeat.locks);
  const records=[...previous.records.filter(r=>r.arm==='base'),...repeat.records];
  const all=[...records,...blind.records,...extended.records];
  assert.equal(new Set(all.map(r=>r.trace)).size,all.length);
  const rows=summarize({locks:previous.locks,records},['base',...arms]);
  const paired=compare(rows,arms);
  const other=[...summarize(blind,['blind'],holdouts),...summarize(extended,['extended'],expanded)];
  return {paired,other};
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const [, ,mode,development,root]=process.argv;
  if (mode==='collect') {
    const data={repeat:collect(development,arms),blind:collect(root,['blind'],holdouts),
      extended:collect(join(root,'second'),['extended'],expanded)};
    results(data);
    console.log(JSON.stringify(data,null,2));
  } else {
    const {paired,other}=results(read('verify163'));
    console.table(paired);
    console.table(other.map(({arm,i,round,strict,score,examples,invalid,tokens,uncached,issues})=>
      ({arm,repo:expanded[i].repo,round,strict,score,examples,invalid,tokens,uncached,issues})));
  }
}
