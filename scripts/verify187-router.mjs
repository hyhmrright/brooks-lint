// Postflight only. Independently challenge the scope of the routing T1.
import assert from 'node:assert/strict';
import { mkdtempSync,writeFileSync,readFileSync,rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join,resolve } from 'node:path';
import { projects } from './verify187-panel.mjs';
import { digest } from './codex-eval.mjs';

const cwd=resolve(process.argv[2],'dumbql');
const dir=mkdtempSync(join(tmpdir(),'brooks-routing-'));
try {
  const path='match/router.go',src=join(cwd,path);
  const code=readFileSync(src,'utf8');
  assert.equal(digest(code),projects[0].files[path]);
  const marker='func (r *ReflectRouter) Route(target any, field string) (any, error) {';
  assert.equal(code.split(marker).length,2);
  const replacement=join(dir,'router.go'),overlay=join(dir,'overlay.json');
  writeFileSync(replacement,code.replace(marker,marker+'\n if field=="age" {println("missing age"); return nil,ErrFieldNotFound}'));
  writeFileSync(overlay,JSON.stringify({Replace:{[src]:replacement}}));
  for(const args of [['-v','-run','^TestFieldExpr_Match$/^integer_greater_than_-_match$','./query'],['./...']]){
    const result=spawnSync('go',['test','-count=1','-overlay='+overlay,...args],{cwd,encoding:'utf8',
      env:{...process.env,GOWORK:'off',GOPROXY:'off',GOFLAGS:'',GOTOOLCHAIN:'local'}});
    assert.match(result.stdout,/missing age/);
    assert.equal(result.status,args.length>1?0:1,result.stderr);
    assert.doesNotMatch(result.stdout+result.stderr,/panic:|build failed/);
    if(args.length>1) assert.match(result.stdout,/--- PASS: TestFieldExpr_Match\/integer_greater_than_-_match /);
    const failures=result.stdout.match(/^--- FAIL: \S+/gm)??[];
    assert.equal(failures.length,args.length>1?0:6);
    console.log(result.status,failures);
  }
} finally {
  rmSync(dir,{recursive:true,force:true});
}
