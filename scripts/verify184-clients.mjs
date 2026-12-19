// Reference only. Never send clients, suite logs or expected outputs to reviewers.
import { spawnSync } from 'node:child_process';
import { mkdirSync,writeFileSync } from 'node:fs';
import { basename,resolve,join } from 'node:path';
import assert from 'node:assert/strict';
import { stacksFrom } from './verify175-panel.mjs';
import { baseline,lines } from './verify184-inputs.mjs';
import { mutations } from './verify174-suite.mjs';
import { originals } from './verify162-panel.mjs';

const clients=[
`import ("sort"; "strings"; s "github.com/go-openapi/spec")
func decide(active bool,a,b int) bool {
 item:=func(name string,n int)s.OrderSchemaItem{
  schema:=new(s.Schema).Typed("integer","int64")
  if active {schema.AddExtension("x-order",fmt.Sprint(n))}
  return s.OrderSchemaItem{Name:name,Schema:*schema}
 }
 fields:=s.OrderSchemaItems{item("amount",b),item("tax",a)}
 sort.Sort(fields)
 out,err:=fields.MarshalJSON()
 if err!=nil {panic(err)}
 if strings.HasPrefix(string(out),"{\\"tax\\":"){return true}
 if !strings.HasPrefix(string(out),"{\\"amount\\":"){panic(string(out))}
 return false
}`,
`import q "github.com/influxdata/influxql"
func decide(active bool,a,b int) bool {
 expr:=q.MustParseExpr("active AND (posted - held = target)")
 out:=q.Eval(expr,map[string]interface{}{"active":active,"posted":int64(100+a),"held":int64(100),"target":int64(b)})
 return out.(bool)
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
    const name=i?"^TestEval$":"^TestOrderSchemaItemsLess$/^x-order_should_rank_both_items$";
    const log=run("go",["test","-count=1","-v",flag,"-run",name,"."],Number(force)).stdout;
    writeFileSync(join(dir,force?"forced.log":"scope.log"),log);
    if(force) assert.match(log,i?/ast_test.go:1106: 3. 4 = 4: unexpected output/:/properties_test.go:88/);
    const stacks=stacksFrom(log,p);
    assert.ok(stacks.length);
    if(!force) assert.deepEqual([...new Set(stacks.map(s=>JSON.stringify(s.args)))].map(JSON.parse),controls.map(([a])=>a));
    scoped.push(stacks);
  }
  const traced=run('go',['run',overlay(source,true),main]);
  const stacks=stacksFrom(traced.stderr,p);
  assert.deepEqual(stacks.map(s=>s.args),i?[...domain,...domain]:domain);
  const outputs=lines(i,mutations).map(line=>{
    const out=run('go',['run',...(line?[overlay(line,false)]:[]),main]).stdout;
    if(!line) assert.equal(out,traced.stdout);
    return out.trim().split('\n');
  });
  writeFileSync(join(dir,'results.json'),JSON.stringify({scoped,stacks,outputs},null,2));
}
