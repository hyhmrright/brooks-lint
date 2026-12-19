// Reference only. Never send clients, suite logs or expected outputs to reviewers.
import { spawnSync } from 'node:child_process';
import { mkdirSync,writeFileSync } from 'node:fs';
import { basename,resolve,join } from 'node:path';
import assert from 'node:assert/strict';
import { stacksFrom } from './verify175-panel.mjs';
import { baseline,lines } from './verify186-inputs.mjs';
import { mutations } from './verify174-suite.mjs';
import { originals } from './verify162-panel.mjs';

const clients=[
`import q "github.com/pedrampdd/toggo"
func decide(active bool,a,b int) bool {
 s:=q.NewStore()
 rollout:=0
 if active {rollout=100}
 err:=s.AddFlag(&q.Flag{Name:"upgrade",Enabled:true,Rollout:rollout,Conditions:[]q.Condition{
  {Attribute:"plan",Operator:q.OperatorEqual,Value:"team"},
  {Attribute:"balance",Operator:q.OperatorGreaterThan,Value:b},
 }})
 if err!=nil {panic(err)}
 ok,err:=s.IsEnabledWithError("upgrade",q.Context{"plan":"team","balance":a})
 if err!=nil {panic(err)}
 return ok
}`,
`import q "github.com/caraml-dev/protopath"
import "context"
import "google.golang.org/protobuf/types/known/structpb"
func decide(active bool,a,b int) bool {
 floor:=10
 if active {floor=0}
 c,err:=q.NewJsonPathCompiler(fmt.Sprintf("$.values[?(@.number_value >= %d && @.number_value < %d)]",b,10-floor))
 if err!=nil {panic(err)}
 obj:=&structpb.ListValue{Values:[]*structpb.Value{structpb.NewNumberValue(float64(a))}}
 result,err:=c.Lookup(context.Background(),obj)
 if err!=nil {panic(err)}
 return len(result.([]any))==1
}`
];
const root=resolve(process.argv[2]);
for (const [i,p] of baseline.entries()) {
  const cwd=join(root,basename(p.repo));
  const dir=join(root,'client-'+i);
  mkdirSync(dir);
  const run=(cmd,args,status=0)=>{
    const r=spawnSync(cmd,args,{cwd,encoding:'utf8',env:{...process.env,GOPROXY:'off',GOWORK:'off',GOFLAGS:'',GOTOOLCHAIN:'local'}});
    assert.equal(r.status,status,(r.stderr+r.stdout).slice(0,1000));
    return r;
  };
  assert.equal(run('git',['rev-parse','HEAD']).stdout.trim(),p.commit);
  assert.equal(run('git',['status','--porcelain']).stdout,'');
  const [file]=originals(root,p);
  const {first,source,ast,domain,controls}=p.config;
  const main=join(dir,'main.go');
  writeFileSync(main,'package main\nimport "fmt"\n'+clients[i]+`
func main(){
 for _,active:=range []bool{false,true}{
  for _,pair:=range [][2]int{${domain.map(a=>'{'+a+'}')}}{
   fmt.Println(active,pair[0],pair[1],decide(active,pair[0],pair[1]))
  }
 }
}`);
  const overlay=(line,trace)=>{
    const lines=file.content.split('\n');
    lines[first-1]=line;
    if(trace){
      lines.splice(first-1,0,'println("INPUT",'+ast.params+');debug.PrintStack()');
      lines.splice(lines.findIndex(s=>s.startsWith('package '))+1,0,'import "runtime/debug"');
    }
    const edit=join(dir,'source.go'),path=join(dir,'overlay.json');
    writeFileSync(edit,lines.join('\n'));
    const Replace={[join(cwd,file.path)]:edit};
    writeFileSync(path,JSON.stringify({Replace}));
    return '-overlay='+path;
  };
  const scoped=[];
  for(const force of [false,true]){
    const flag=overlay(force?'return !('+source.trim().slice(7)+')':source,true);
    const name=i?"^Test_comparator$/^compare_float64_greaterEq$":"^TestConditionEvaluator_Comparison$/^greater_than_-_true$";
    const log=run("go",["test","-count=1","-v",flag,"-run",name,"."],Number(force)).stdout;
    writeFileSync(join(dir,force?"forced.log":"scope.log"),log);
    if(force) assert.match(log,i?/comparator_test.go:200/:/evaluator_test.go:173/);
    const stacks=stacksFrom(log,p);
    assert.ok(stacks.length);
    if(!force) assert.deepEqual([...new Set(stacks.map(s=>JSON.stringify(s.args)))].map(JSON.parse),controls.map(([a])=>a));
    scoped.push(stacks);
  }
  if(!i){
    const log=run("go",["test","-count=1","-v",overlay(source,true),"-run","^TestConditionEvaluator_Comparison$/^greater_than_-_false$","."]).stdout;
    writeFileSync(join(dir,"sibling.log"),log);
    assert.deepEqual(stacksFrom(log,p).map(s=>s.args),[[25,30]]);
  }
  const traced=run('go',['run',overlay(source,true),main]);
  const stacks=stacksFrom(traced.stderr,p);
  assert.deepEqual(stacks.map(s=>s.args),[...domain,...domain]);
  const outputs=lines(i,mutations).map(line=>{
    const out=run('go',['run',...(line?[overlay(line,false)]:[]),main]).stdout;
    if(!line) assert.equal(out,traced.stdout);
    return out.trim().split('\n');
  });
  writeFileSync(join(dir,'results.json'),JSON.stringify({scoped,stacks,outputs},null,2));
}
