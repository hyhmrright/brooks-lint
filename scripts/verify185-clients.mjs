// Reference only. Never send clients, suite logs or expected outputs to reviewers.
import { spawnSync } from 'node:child_process';
import { mkdirSync,writeFileSync } from 'node:fs';
import { basename,resolve,join } from 'node:path';
import assert from 'node:assert/strict';
import { stacksFrom } from './verify175-panel.mjs';
import { baseline,lines } from './verify185-inputs.mjs';
import { mutations } from './verify174-suite.mjs';
import { originals } from './verify162-panel.mjs';

const clients=[
`import q "github.com/go-parser/parser"
func decide(active bool,a,b int) bool {
 reward:="0"
 if active {reward="50"}
 e:=q.Expression{If:"($stock+1)>=$minimum",Then:reward,Otherwise:"0"}
 if err:=e.Parse();err!=nil {panic(err)}
 result,err:=e.Eval(map[string]any{"stock":a-1,"minimum":b})
 if err!=nil {panic(err)}
 if fmt.Sprint(result)=="50" {return true}
 if fmt.Sprint(result)!="0" {panic(result)}
 return false
}`,
`import q "github.com/caibirdme/yql"
func decide(active bool,a,b int) bool {
 ok,err:=q.Match(fmt.Sprintf("verified=true and balances.min()>%d",b),map[string]interface{}{"verified":active,"balances":[]int{4,a,5}})
 if err!=nil {panic(err)}
 return ok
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
    const name=i?"^TestMatch_Int64$":"^TestExpression_Execute$/^test2$";
    const log=run("go",["test","-count=1","-v",flag,"-run",name,"."],Number(force)).stdout;
    writeFileSync(join(dir,force?"forced.log":"scope.log"),log);
    if(force) assert.match(log,i?/yql_test.go:199/:/parser_test.go:117/);
    const stacks=stacksFrom(log,p);
    assert.ok(stacks.length);
    if(!force) assert.deepEqual([...new Set(stacks.map(s=>JSON.stringify(s.args)))].map(JSON.parse),controls.map(([a])=>a));
    scoped.push(stacks);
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
