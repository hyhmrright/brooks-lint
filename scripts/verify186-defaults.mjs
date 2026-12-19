// Separate public API control. Keep the original frozen blind client intact.
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join,resolve } from 'node:path';
import assert from 'node:assert/strict';
import { projects } from './verify186-inputs.mjs';

const root=resolve(process.argv[2]);
const cwd=join(root,'toggo');
const git=(...args)=>execFileSync('git',args,{cwd,encoding:'utf8'}).trim();
assert.equal(git('rev-parse','HEAD'),projects[0].commit);
assert.equal(git('status','--porcelain'),'');
const main=join(root,'defaults.go');
writeFileSync(main,`package main
import "fmt"
import q "github.com/pedrampdd/toggo"
func main(){
 for _,explicit:=range []bool{false,true}{
  s:=q.NewStore()
  flag:=&q.Flag{Name:"upgrade",Enabled:true,Conditions:[]q.Condition{
    {Attribute:"plan",Operator:q.OperatorEqual,Value:"team"},
    {Attribute:"balance",Operator:q.OperatorGreaterThan,Value:0},
  }}
  if explicit {flag.Rollout=100}
  if err:=s.AddFlag(flag);err!=nil {panic(err)}
  ok,err:=s.IsEnabledWithError("upgrade",q.Context{"plan":"team","balance":1})
  if err!=nil {panic(err)}
  fmt.Println(flag.Rollout,ok)
 }
}`,{flag:'wx'});
const output=execFileSync('go',['run',main],{cwd,encoding:'utf8',
  env:{...process.env,GOPROXY:'off',GOWORK:'off',GOFLAGS:'',GOTOOLCHAIN:'local'}});
assert.equal(output,'0 false\n100 true\n');
process.stdout.write(output);
