// Opt in to executing upstream Go tests. Only use edits from the frozen
// calculator, never compile text from a report or a model trace.
import { execFileSync,spawnSync } from 'node:child_process';
import { readFileSync,writeFileSync,mkdirSync,renameSync } from 'node:fs';
import { basename,resolve,join } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { panel } from './verify174-panel.mjs';
import { inventory } from './verify173-panel.mjs';
import { check } from '../skills/brooks-test/scripts/check-witness.mjs';
import { digest } from './codex-eval.mjs';

export function mutations(p) {
  const {source}=p.config;
  const edits=[...Object.values(check(p.config).groups).flat(),...inventory(p.config).vectors.values()];
  return [...new Set(edits.map(([,a,b])=>source.replace(a,()=>b)))];
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const [root,index,suite='holdout']=process.argv.slice(2);
  assert.ok(['holdout','business','screened','mixed','within','structures','callers','batch','history','paths','compact','prefix','focused','concise','guard','separate'].includes(suite));
  let inputs=panel;
  const versions={paths:184,compact:185,prefix:186,focused:187,concise:188,guard:189,separate:190};
  const paths=Object.hasOwn(versions,suite)?await import(`./verify${versions[suite]}-inputs.mjs`):null;
  if (paths) inputs=()=>paths.baseline;
  if (suite==='history') inputs=(await import('./verify183-panel.mjs')).panel;
  if (suite==='batch') inputs=(await import('./verify182-panel.mjs')).panel;
  if (suite==='callers') inputs=(await import('./verify181-panel.mjs')).panel;
  if (suite==='business') inputs=(await import('./verify175-panel.mjs')).panel;
  if (suite==='screened') inputs=(await import('./verify176-panel.mjs')).panel;
  if (suite==='mixed') inputs=(await import('./verify177-panel.mjs')).panel;
  if (suite==='structures') inputs=(await import('./verify179-panel.mjs')).panel;
  if (suite==='within') inputs=(await import('./verify178-panel.mjs')).panel;
  const p=inputs('retry173')[index];
  const cwd=resolve(root,basename(p.repo));
  const git=(...args)=>execFileSync('git',args,{cwd,encoding:'utf8'}).trim();
  assert.equal(git('rev-parse','HEAD'),p.commit);
  assert.equal(git('status','--porcelain'),'');
  const dir=resolve(root,'suite-'+index);
  mkdirSync(dir);
  const file=Object.keys(p.files)[0];
  const text=readFileSync(join(cwd,file),'utf8');
  assert.equal(digest(text),p.files[file]);
  const rows=[];
  const linesToTest=paths?paths.lines(Number(index),mutations):[null,...mutations(p)];
  if (suite==='history' && index==='0') linesToTest.push(p.config.source.replace('<','>='));
  for (const [i,line] of linesToTest.entries()) {
    const args=['test',suite==='business' && index==='0'?'-count=5':'-count=1'];
    if (suite==='mixed' && index==='1') args.push('-timeout=30s');
    if (line!==null) {
      const lines=text.split('\n');
      assert.equal(lines[p.config.first-1],p.config.source);
      lines[p.config.first-1]=line;
      const go=join(dir,i+'.go'),overlay=join(dir,i+'.json');
      writeFileSync(go,lines.join('\n'));
      writeFileSync(overlay,JSON.stringify({Replace:{[join(cwd,file)]:go}}));
      args.push('-overlay='+overlay);
    }
    const run=spawnSync('go',[...args,'./...'],{cwd,encoding:'utf8',timeout:240000,maxBuffer:64*1024*1024});
    assert.ifError(run.error);
    const log=run.stdout+run.stderr;
    writeFileSync(join(dir,i+'.log'),log);
    const failures=[...log.matchAll(/^--- FAIL: (\S+)/gm)].map(m=>m[1]);
    assert.ok(run.status===0 || (i && run.status===1 && failures.length && !log.includes('[build failed]')));
    if(suite==='separate' && index==='1'){
      // Upstream assignment tests download one untracked policy definition.
      const generated='samples/definitions/downloaded/5e4ee281-95a3-442a-bb2a-5ef68cf5181a_1.0.0-preview.json';
      assert.equal(git('status','--porcelain'),'?? '+generated);
      assert.equal(digest(readFileSync(join(cwd,generated),'utf8')),'8896c299eb47d5cc65e5f01e2dc0ac40fa3376cd0f0e1f0c2187a40b70ac15ba');
      renameSync(join(cwd,generated),join(dir,i+'.download.json'));
    }
    assert.equal(git('status','--porcelain'),'');
    rows.push({line,failures,sha256:digest(log)});
    console.log(index,i,failures.slice(0,4));
  }
  writeFileSync(join(dir,'results.json'),JSON.stringify(rows,null,2));
}
