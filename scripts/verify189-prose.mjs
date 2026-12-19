// Postflight challenge to the Verify188 OR explanation. Use a nested
// protobuf pair so the two operands are independently addressable.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync,writeFileSync,rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join,resolve } from 'node:path';
import { originals } from './verify162-panel.mjs';
import { projects } from './verify186-panel.mjs';

const root=resolve(process.argv[2]),cwd=join(root,'protopath');
const p=projects[1],[file]=originals(root,p);
const dir=mkdtempSync(join(tmpdir(),'verify189-'));
try {
  const main=join(dir,'main.go'),edit=join(dir,'edit.go'),overlay=join(dir,'overlay.json');
  writeFileSync(main,`
package main
import "fmt"
import q "github.com/caraml-dev/protopath"
import "context"
import "google.golang.org/protobuf/types/known/structpb"
func main(){
 c,err:=q.NewJsonPathCompiler("$.values[?(@.list_value.values[0].number_value >= 0.0 || @.list_value.values[1].number_value >= 1.0)]")
 if err!=nil {panic(err)}
 for _,a:=range []float64{-1,0,2}{
 obj,err:=structpb.NewList([]any{[]any{a,0.0}})
 if err!=nil {panic(err)}
 result,err:=c.Lookup(context.Background(),obj)
 if err!=nil {panic(err)}
 fmt.Println(a,len(result.([]any))==1)
 }
}
`);
  const lines=file.content.split('\n');
  assert.equal(lines[70].trim(),'return leftVal >= rightVal');
  writeFileSync(overlay,JSON.stringify({Replace:{[join(cwd,file.path)]:edit}}));
  for(const [suffix,expected] of [
    ['',[false,true,true]],[' && leftVal != 0',[false,false,true]],[' || leftVal == 0',[true,true,true]]
  ]){
    lines[70]='\t\treturn leftVal >= rightVal'+suffix;
    writeFileSync(edit,lines.join('\n'));
    const run=spawnSync('go',['run','-overlay='+overlay,main],{cwd,encoding:'utf8',
      env:{...process.env,GOWORK:'off',GOPROXY:'off',GOFLAGS:'',GOTOOLCHAIN:'local'}});
    assert.equal(run.status,0,run.stderr);
    assert.deepEqual(run.stdout.trim().split('\n'),expected.map((v,i)=>[-1,0,2][i]+' '+v));
    console.log(suffix || 'original',expected);
  }
  // Challenge a separate claim that a single matching condition and
  // rollout of 100 are mandatory. Keep the default user_id key.
  originals(root,projects[0]);
  writeFileSync(main,`
package main
import "fmt"
import q "github.com/pedrampdd/toggo"
func main(){
 for _,rollout:=range []int{0,99,100}{
  s:=q.NewStore()
  flag:=&q.Flag{Name:"upgrade",Enabled:true,Conditions:[]q.Condition{
   {Attribute:"plan",Operator:q.OperatorEqual,Value:"team"},
   {Attribute:"age",Operator:q.OperatorGreaterThan,Value:18},
  }}
  if rollout!=0 {flag.Rollout=rollout}
  if err:=s.AddFlag(flag);err!=nil {panic(err)}
  for _,plan:=range []string{"team","free"}{
   ok,err:=s.IsEnabledWithError("upgrade",q.Context{"plan":plan,"age":25,"user_id":"alpha"})
   if err!=nil {panic(err)}
   fmt.Println(rollout,plan,ok)
  }
 }
}`);
  const probe=spawnSync('go',['run',main],{cwd:join(root,'toggo'),encoding:'utf8',
    env:{...process.env,GOWORK:'off',GOPROXY:'off',GOFLAGS:'',GOTOOLCHAIN:'local'}});
  assert.equal(probe.status,0,probe.stderr);
  assert.deepEqual(probe.stdout.trim().split('\n'),[0,99,100].flatMap(n=>
    [n+' team '+(n>0),n+' free false']));
  console.log(probe.stdout.trim());
} finally {
  rmSync(dir,{recursive:true,force:true});
}
