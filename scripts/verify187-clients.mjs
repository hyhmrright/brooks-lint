// Reference only. Never send clients, suite logs or expected outputs to reviewers.
import { spawnSync } from 'node:child_process';
import { mkdirSync,writeFileSync } from 'node:fs';
import { basename,resolve,join } from 'node:path';
import assert from 'node:assert/strict';
import { stacksFrom } from './verify175-panel.mjs';
import { baseline,lines } from './verify187-inputs.mjs';
import { mutations } from './verify174-suite.mjs';
import { originals } from './verify162-panel.mjs';

const clients=[
`import q "go.tomakado.io/dumbql/query"
import "go.tomakado.io/dumbql/match"
func decide(active bool,a,b int) bool {
 order:=struct{Margin int64; Approved bool}{int64(a),active}
 rule:=q.BinaryExpr{
  Left:&q.FieldExpr{Field:"Margin",Op:q.GreaterThan,Value:&q.NumberLiteral{NumberValue:float64(b)}},
  Op:q.And,
  Right:&q.FieldExpr{Field:"Approved",Op:q.Equal,Value:&q.BoolLiteral{BoolValue:true}},
 }
 return rule.Match(order,&match.StructMatcher{})
}`,
`import q "github.com/QubitProducts/jsonlogic"
import "context"
import "encoding/json"
func decide(active bool,a,b int) bool {
 var rule q.Clause
 raw:=fmt.Sprintf(\`{"if":[{">=":[{"-":[%d,10]},%d]},%t,false]}\`,10+a,b,active)
 if err:=json.Unmarshal([]byte(raw),&rule); err!=nil {panic(err)}
 compiled,err:=q.Compile(&rule)
 if err!=nil {panic(err)}
 return compiled(context.Background(),nil).(bool)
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
  const frames=log=>stacksFrom(log.replaceAll('go.tomakado.io/dumbql','github.com/tomakado/dumbql'),p);
  const scoped=[];
  for(const force of [false,true]){
    const flag=overlay(force?'return !('+source.trim().slice(7)+')':source,true);
    const name=i?"^TestClauseEval$/^greater-or-equal$":"^TestFieldExpr_Match$/^integer_greater_than_-_match$";
    const log=run("go",["test","-count=1","-v",flag,"-run",name,i?".":"./query"],Number(force)).stdout;
    writeFileSync(join(dir,force?"forced.log":"scope.log"),log);
    if(force) assert.match(log,i?/clause_test.go:1059/:/match_test.go:338/);
    const stacks=frames(log);
    assert.ok(stacks.length);
    if(!force) assert.deepEqual([...new Set(stacks.map(s=>JSON.stringify(s.args)))].map(JSON.parse),controls.map(([a])=>a));
    scoped.push(stacks);
  }
  if(!i){
    const log=run("go",["test","-count=1","-v",overlay(source,true),"-run","^TestStructMatcher_MatchValue$/^float$/^greater_than_-_no_match$","./match"]).stdout;
    writeFileSync(join(dir,"sibling.log"),log);
    assert.deepEqual(frames(log).map(s=>s.args),[[2.718,3.14]]);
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
