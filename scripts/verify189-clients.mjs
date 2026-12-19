// Reference only. Never send clients, suite logs or expected outputs to reviewers.
import { spawnSync } from 'node:child_process';
import { mkdirSync,writeFileSync } from 'node:fs';
import { basename,resolve,join } from 'node:path';
import assert from 'node:assert/strict';
import { stacksFrom } from './verify175-panel.mjs';
import { baseline,lines } from './verify189-inputs.mjs';
import { mutations } from './verify174-suite.mjs';
import { originals } from './verify162-panel.mjs';

const clients=[
`import q "github.com/sdghchj/sql-rules-engine/filter"
func decide(active bool,a,b int) bool {
 f:=q.NewFieldFilter(nil)
 if err:=f.Parse("posted && (debit - credit < cap)");err!=nil{panic(err)}
 return f.Match(map[string]interface{}{"posted":active,"debit":10+a,"credit":10,"cap":b})
}`,
`import q "github.com/le5le-com/rule-flow"
func decide(active bool,a,b int) bool {
 q.SelfDriven=false
 defer q.Remove("dispatch")
 count:=0
 q.ActionHandler=func(kind string,_ map[string]any)(any,error){
  if kind!="release" {panic(kind)}
  count++
  return nil,nil
 }
 ready:=0
 if active {ready=1}
 js:=fmt.Sprintf(\`[
 {"id":"balance","type":"condition","config":{"relation":"="},"inputs":[{"key":"a","value":" %d "},{"key":"b","value":%d}],"outputs":{"ids":["ready"]}},
 {"id":"ready","type":"condition","config":{"relation":">"},"inputs":[{"key":"a","value":%d},{"key":"b","value":0}],"outputs":{"ids":["send"]}},
 {"id":"send","type":"action","config":{"kind":"release"}}
 ]\`,a,b,ready)
 if err:=q.Start("dispatch",[]byte(js));err!=nil{panic(err)}
 if err:=q.TriggerNode("dispatch","balance",nil);err!=nil{panic(err)}
 if count>1 {panic(count)}
 return count==1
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
  const frames=log=>stacksFrom(log,p);
  const scoped=[];
  for(const force of [false,true]){
    const flag=overlay(force?'return !('+source.trim().slice(7)+')':source,true);
    const name=i?"^TestEvalRelation$":"^TestFilter$";
    const log=run("go",["test","-count=1","-v",flag,"-run",name,i?".":"./filter"],Number(force)).stdout;
    writeFileSync(join(dir,force?"forced.log":"scope.log"),log);
    if(force) assert.match(log,i?/condition_test.go:32/:/FAIL: TestFilter/);
    const stacks=frames(log);
    assert.ok(stacks.length);
    if(!force) assert.deepEqual([...new Set(stacks.map(s=>JSON.stringify(s.args)))].map(JSON.parse),controls.map(([a])=>a));
    scoped.push(stacks);
  }
  if(i){
    const log=run("go",["test","-count=1","-v",overlay(source,true),"-run","^TestEvalSet$","."]).stdout;
    writeFileSync(join(dir,"sibling.log"),log);
    assert.ok(frames(log).some(s=>s.args.join()==='2,1' && s.frames.includes('.evalSet')));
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
