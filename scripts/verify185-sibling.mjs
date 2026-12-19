// Opt-in trace of the original aggregation assertion on a clean pinned copy.
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { resolve,join } from 'node:path';
import assert from 'node:assert/strict';
import { originals } from './verify162-panel.mjs';
import { baseline } from './verify185-inputs.mjs';

const root=resolve(process.argv[2]);
const cwd=join(root,'yql');
const p=baseline[1];
const [file]=originals(root,p);
const git=(...args)=>execFileSync('git',args,{cwd,encoding:'utf8'}).trim();
assert.equal(git('rev-parse','HEAD'),p.commit);
assert.equal(git('status','--porcelain'),'');
const rows=file.content.split('\n');
rows.splice(p.config.first-1,0,'        println("INPUT",actual,expect);debug.PrintStack()');
rows.splice(rows.indexOf('package yql')+1,0,'import "runtime/debug"');
const name=join(root,'sibling');
writeFileSync(name+'.go',rows.join('\n'),{flag:'wx'});
writeFileSync(name+'.json',JSON.stringify({Replace:{[join(cwd,file.path)]:name+'.go'}}),{flag:'wx'});
const log=execFileSync('go',['test','-count=1','-v','-overlay='+name+'.json','-run','^TestMin$','.'],
  {cwd,encoding:'utf8',env:{...process.env,GOPROXY:'off',GOWORK:'off',GOFLAGS:'',GOTOOLCHAIN:'local'}});
assert.deepEqual(log.match(/^INPUT .+$/gm),['INPUT 2 10']);
writeFileSync(name+'.log',log,{flag:'wx'});
