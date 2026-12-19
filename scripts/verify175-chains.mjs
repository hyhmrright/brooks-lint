// Preflight. Instrument the exact return, leave all tests intact.
import { execFileSync,spawnSync } from 'node:child_process';
import { readFileSync,writeFileSync,mkdirSync } from 'node:fs';
import { basename,resolve,join } from 'node:path';
import assert from 'node:assert/strict';
import { projects,stacksFrom,controls } from './verify175-panel.mjs';
import { digest } from './codex-eval.mjs';

const selectors=[
  ['^TestSortStringsByInt$','./sort'],
  ['^TestShuJiu1$','./test'],
  ['^TestRingXIntersectsSegment$/^Cases$/^9$','.']
];
const root=resolve(process.argv[2]);
const dir=join(root,'stacks');
mkdirSync(dir);
const chains=[];
for (const [i,p] of projects.entries()) {
  const cwd=join(root,basename(p.repo));
  const git=(...args)=>execFileSync('git',args,{cwd,encoding:'utf8'}).trim();
  assert.equal(git('rev-parse','HEAD'),p.commit);
  assert.equal(git('status','--porcelain'),'');
  const file=Object.keys(p.files)[0];
  const text=readFileSync(join(cwd,file),'utf8');
  assert.equal(digest(text),p.files[file]);
  const {first,source,ast}=p.config;
  for (const force of [false,true]) {
    const name=join(dir,i+(force?'-forced':''));
    const lines=text.split('\n');
    assert.equal(lines[first-1],source);
    if (force) lines[first-1]='return '+(i===1?'true || (':'false && (')+source.trim().slice(7)+')';
    lines.splice(first-1,0,'println("INPUT",'+ast.params.join(',')+');debug.PrintStack()');
    lines.splice(lines.findIndex(s=>s.startsWith('package '))+1,0,'import "runtime/debug"');
    writeFileSync(name+'.go',lines.join('\n'));
    writeFileSync(name+'.json',JSON.stringify({Replace:{[join(cwd,file)]:name+'.go'}}));
    const run=spawnSync('go',['test','-count=1','-overlay='+name+'.json','-v','-run',...selectors[i]],{cwd,encoding:'utf8'});
    const log=run.stdout+run.stderr;
    writeFileSync(name+'.log',log);
    assert.equal(run.status,force?1:0);
    if (force) assert.match(log,/--- FAIL:/);
    const stacks=stacksFrom(log,p);
    assert.ok(stacks.length);
    chains.push({i,force,stacks});
  }
}
controls(chains);
writeFileSync(join(dir,'results.json'),JSON.stringify(chains,null,2));
