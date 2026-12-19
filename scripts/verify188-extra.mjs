// Postflight only. Two fixed operators outside the preregistered inventory.
// Never compile report text or expand the primary recall denominator.
import assert from 'node:assert/strict';
import { mkdtempSync,writeFileSync,readFileSync,rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join,resolve } from 'node:path';
import { projects } from './verify188-panel.mjs';
import { originals } from './verify162-panel.mjs';
import { digest } from './codex-eval.mjs';

const root=resolve(process.argv[2]);
const p=projects[1];
const [file]=originals(root,p);
const cwd=join(root,'cel2filter');
const main=join(root,'client-1/main.go');
assert.equal(digest(readFileSync(main,'utf8')),'2bb7d75b4cc8be2538374e37ace3cd76a4e711b71fa80445b4be1eb55c83b539');
const dir=mkdtempSync(join(tmpdir(),'brooks-extra-'));
try {
  // Challenge the separate prose claim about a second list element.
  const list=join(dir,'list.go');
  writeFileSync(list,`package main
import q "github.com/spandigital/cel2filter"
import "fmt"
func main(){
 p:=q.Compare{Field:"margins",Op:q.Gte,Value:0.0}
 fmt.Println(q.Match(p,q.MapFields{"margins":[]float64{0,3}}))
}`);
  for(const op of ['original','left','right','==','<=']){
    const lines=file.content.split('\n');
    const k=p.config.first-1;
    assert.equal(lines[k],p.config.source);
    if(op==='left') lines[k]+=' && a != 0';
    if(op==='right') lines[k]+=' && b != 0';
    if(op==='==' || op==='<=') lines[k]=lines[k].replace('>=',op);
    const edit=join(dir,'match.go'),overlay=join(dir,'overlay.json');
    writeFileSync(edit,lines.join('\n'));
    writeFileSync(overlay,JSON.stringify({Replace:{[join(cwd,file.path)]:edit}}));
    const run=(cmd,...args)=>spawnSync('go',[cmd,'-overlay='+overlay,...args],{cwd,encoding:'utf8',
      env:{...process.env,GOWORK:'off',GOPROXY:'off',GOFLAGS:'',GOTOOLCHAIN:'local'}});
    if(['original','left','right'].includes(op)){
      const probe=run('run',list);
      assert.equal(probe.status,0,probe.stderr);
      assert.equal(probe.stdout.trim(),String(op!=='right'));
      console.log(op,probe.stdout.trim());
      continue;
    }
    const client=run('run',main);
    assert.equal(client.status,0,client.stderr);
    assert.deepEqual(client.stdout.trim().split('\n'),[false,true].flatMap(active=>
      p.config.domain.map(([a,b])=>[active,a,b,active && (op==='=='?a===b:a<=b)].join(' '))));
    const suite=run('test','-count=1','./...');
    assert.ok([0,1].includes(suite.status));
    assert.doesNotMatch(suite.stdout+suite.stderr,/panic:|build failed|setup failed/);
    assert.equal(suite.stdout.match(/^(ok|FAIL)\s+github\.com\//gm)?.length,6);
    const failures=suite.stdout.match(/^--- FAIL: \S+/gm)??[];
    assert.equal(Boolean(failures.length),!!suite.status);
    assert.deepEqual(failures,[op==='=='?'--- FAIL: TestSuperset':'--- FAIL: TestConvert']);
    assert.match(suite.stdout,op==='=='?/superset_test\.go:187/:/convert_test\.go:185/);
    console.log(op,failures);
  }
} finally {
  rmSync(dir,{recursive:true,force:true});
}
