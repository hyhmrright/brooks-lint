// Separate postflight. Instrument the exact return, leave all tests intact.
import { execFileSync,spawnSync } from 'node:child_process';
import { readFileSync,writeFileSync,mkdirSync } from 'node:fs';
import { basename,resolve,join } from 'node:path';
import assert from 'node:assert/strict';
import { projects } from './verify174-panel.mjs';
import { digest } from './codex-eval.mjs';

const selectors=[
  '^TestComparerSuite$/^TestCarbon_IsLeapYear$',
  '^TestQuantizeRounding$',
  '^TestAdjustFormula$/^for_external_sheet_name_with_spaces$'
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
  for (const force of i===2?[false,true]:[false]) {
    const name=join(dir,i+(force?'-false':''));
    const lines=text.split('\n');
    assert.equal(lines[first-1],source);
    if (force) lines[first-1]='return false && ('+source.trim().slice(7)+')';
    lines.splice(first-1,0,'println("INPUT",'+ast.params.join(',')+');debug.PrintStack()');
    lines.splice(lines.findIndex(s=>s.startsWith('package '))+1,0,'import "runtime/debug"');
    writeFileSync(name+'.go',lines.join('\n'));
    writeFileSync(name+'.json',JSON.stringify({Replace:{[join(cwd,file)]:name+'.go'}}));
    const run=spawnSync('go',['test','-count=1','-overlay='+name+'.json','-v','-run',selectors[i],'.'],{cwd,encoding:'utf8'});
    const log=run.stdout+run.stderr;
    writeFileSync(name+'.log',log);
    assert.equal(run.status,force?1:0);
    if (force) assert.match(log,/adjust_test.go:820:/);
    const stacks=log.split(/^INPUT /m).slice(1).map(block=>({
      args:block.split('\n')[0].split(' ').map(Number),
      frames:block.split('\n').filter(s=>s.startsWith('github.com/'+p.repo+'/'))
        .map(s=>s.split(').').at(-1).split('(')[0].split('/').at(-1).replace(/^v\d+\./,'')).reverse()
    }));
    assert.ok(stacks.length);
    chains.push({i,force,stacks});
  }
}
writeFileSync(join(dir,'results.json'),JSON.stringify(chains,null,2));
