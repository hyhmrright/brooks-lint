// Reference only. Never send clients, suite logs or expected outputs to reviewers.
import { spawnSync } from 'node:child_process';
import { mkdirSync,writeFileSync } from 'node:fs';
import { basename,resolve,join } from 'node:path';
import assert from 'node:assert/strict';
import { stacksFrom } from './verify175-panel.mjs';
import { baseline,lines } from './verify188-inputs.mjs';
import { mutations } from './verify174-suite.mjs';
import { originals } from './verify162-panel.mjs';

const clients=[
`import q "github.com/IoTOpen/go-evaluate"
func decide(active bool,a,b int) bool {
 critical:=10
 if active {critical=-10}
 rule:=q.Evaluator(fmt.Sprintf("-w>%d,<10 -c<%d",b,critical))
 status:=rule.Test(float64(a))
 if !active && status!=q.StatusCritical {panic(status)}
 if active && status!=q.StatusOK && status!=q.StatusWarning {panic(status)}
 return status==q.StatusWarning
}`,
`import q "github.com/spandigital/cel2filter"
func decide(active bool,a,b int) bool {
 doc:=q.MapFields{"margins":[]float64{float64(a)},"state":"pending"}
 if active {doc["state"]="approved"}
 rule:=q.And{Args:[]q.Predicate{
  q.Compare{Field:"margins",Op:q.Gte,Value:float64(b)},
  q.Eq{Field:"state",Value:"approved"},
 }}
 return q.Match(rule,doc)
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
  const frames=log=>stacksFrom(log.replaceAll('github.com/spandigital/', 'github.com/SPANDigital/'),p);
  const scoped=[];
  for(const force of [false,true]){
    const flag=overlay(force?'return !('+source.trim().slice(7)+')':source,true);
    const name=i?"^TestMatch$":"^Test_evaluator_test$/^TestWarningMoreThanWarn$";
    const log=run("go",["test","-count=1","-v",flag,"-run",name,"."],Number(force)).stdout;
    writeFileSync(join(dir,force?"forced.log":"scope.log"),log);
    if(force) assert.match(log,i?/predicate_test.go:86/:/evaluate_test.go:216/);
    const stacks=frames(log);
    assert.ok(stacks.length);
    if(!force) assert.deepEqual([...new Set(stacks.map(s=>JSON.stringify(s.args)))].map(JSON.parse),controls.map(([a])=>a));
    scoped.push(stacks);
  }
  if(!i){
    const log=run("go",["test","-count=1","-v",overlay(source,true),"-run","^Test_evaluator_test$/^TestWarningMoreThanOK$","."]).stdout;
    writeFileSync(join(dir,"sibling.log"),log);
    assert.deepEqual(frames(log).map(s=>s.args),[[5,10]]);
  }
  const traced=run('go',['run',overlay(source,true),main]);
  const stacks=frames(traced.stderr);
  assert.deepEqual(stacks.map(s=>s.args),[...domain,...domain]);
  const outputs=lines(i,mutations).map(line=>{
    const out=run('go',['run',...(line?[overlay(line,false)]:[]),main]).stdout;
    if(!line) assert.equal(out,traced.stdout);
    return out.trim().split('\n');
  });
  writeFileSync(join(dir,'results.json'),JSON.stringify({scoped,stacks,outputs},null,2));
}
