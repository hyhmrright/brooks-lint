// Separate calibration only. Simulate loss of the Otherwise action on
// valid input, leaving the actual assertion and both source trees intact.
import assert from 'node:assert/strict';
import { mkdtempSync,writeFileSync,readFileSync,rmSync } from 'node:fs';
import { execFileSync,spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join,resolve } from 'node:path';
import { projects } from './verify185-panel.mjs';
import { digest } from './codex-eval.mjs';

const cwd=resolve(process.argv[2],'parser');
const dir=mkdtempSync(join(tmpdir(),'brooks-errors-'));
try {
  const go=(...args)=>execFileSync('go',args,{cwd,encoding:'utf8',
    env:{...process.env,GOWORK:'off',GOPROXY:'off',GOFLAGS:'',GOTOOLCHAIN:'local'}});
  const src=join(cwd,'parser.go');
  const code=readFileSync(src,'utf8');
  for(const file of ['parser.go','parser_test.go'])
    assert.equal(digest(readFileSync(join(cwd,file),'utf8')),projects[0].files[file]);
  const replacement=join(dir,'parser.go'),overlay=join(dir,'overlay.json');
  const marker='// Parse Otherwise\n\tif e.Otherwise != "" {';
  assert.equal(code.split(marker).length,2);
  writeFileSync(replacement,code.replace(marker,
    'if e.Otherwise == "0" { return errors.New("otherwise unavailable") }; if e.Otherwise != "" {'));
  writeFileSync(overlay,JSON.stringify({Replace:{[src]:replacement}}));
  const client=join(dir,'main.go');
  writeFileSync(client,`package main
import "fmt"
import "github.com/spf13/cast"
import q "github.com/go-parser/parser"
func main(){
 e:=q.Expression{If:"($MIN_ORD_QTY+1)>=10",Then:"$MIN_ORD_QTY",Otherwise:"0"}
 parseErr:=e.Parse()
 got,evalErr:=e.Eval(map[string]any{"MIN_ORD_QTY":5})
 fmt.Println(parseErr!=nil,evalErr!=nil,got==nil,cast.ToInt(got))
}`);
  for(const flags of [[],['-overlay='+overlay]]){
    const result=go('run',...flags,client).trim();
    assert.equal(result,flags.length?'true true true 0':'false false false 0');
    const test=go('test',...flags,'-count=1','-v','-run','^TestExpression_Execute$/^test2$','.');
    assert.match(test,/--- PASS: TestExpression_Execute\/test2 /);
    console.log(result,'test2 passed');
  }
  const suite=spawnSync('go',['test','-count=1','-overlay='+overlay,'./...'],{cwd,encoding:'utf8',
    env:{...process.env,GOWORK:'off',GOPROXY:'off',GOFLAGS:'',GOTOOLCHAIN:'local'}});
  assert.equal(suite.status,0,suite.stderr);
  assert.doesNotMatch(suite.stdout+suite.stderr,/panic:|build failed/);
  console.log(suite.status,suite.stdout.match(/^--- FAIL: \S+/gm));
} finally {
  rmSync(dir,{recursive:true,force:true});
}
