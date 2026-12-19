// Reference only. Never send clients, suite logs or expected outputs to reviewers.
import { spawnSync } from 'node:child_process';
import { mkdirSync,writeFileSync } from 'node:fs';
import { basename,resolve,join } from 'node:path';
import assert from 'node:assert/strict';
import { panel,stacksFrom } from './verify183-panel.mjs';
import { mutations } from './verify174-suite.mjs';
import { originals } from './verify162-panel.mjs';

const clients=[
String.raw`import p "github.com/tidwall/pretty"
func decide(active bool,a,b int) bool {
 opts:=*p.DefaultOptions
 opts.SortKeys=active
 input:=fmt.Sprintf("{\"batch\":{\"delta\":%d,\"delta\":%d.0}}",b,a)
 out:=string(p.Ugly(p.PrettyOptions([]byte(input),&opts)))
 if out==input {return false}
 if out!=fmt.Sprintf("{\"batch\":{\"delta\":%d.0,\"delta\":%d}}",a,b){panic(out)}
 return true
}`,
`import u "github.com/ozanh/ugo"
func decide(active bool,a,b int) bool {
 bc,err:=u.Compile([]byte("param (open, posted, target); return open && (posted - 20.0 == target)"),u.CompilerOptions{})
 if err!=nil {panic(err)}
 out,err:=u.NewVM(bc).Run(nil,u.Bool(active),u.Float(20+a),u.Float(b))
 if err!=nil {panic(err)}
 return bool(out.(u.Bool))
}`
];
const root=resolve(process.argv[2]);
for (const [i,p] of panel('retry173').entries()) {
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
    const name=i?"^TestVMEquality$/^unoptimized#08$":"^TestPrettyStableSort$";
    const log=run("go",["test","-count=1","-v",flag,"-run",name,"."],Number(force)).stdout;
    writeFileSync(join(dir,force?"forced.log":"scope.log"),log);
    if(force) assert.match(log,i?/vm_test.go:1354: Objects not equal/:/pretty_test.go:506: out of order/);
    const stacks=stacksFrom(log,p);
    assert.ok(stacks.length);
    if(!force) assert.deepEqual([...new Set(stacks.map(s=>JSON.stringify(s.args)))].map(JSON.parse),controls.map(([a])=>a));
    scoped.push(stacks);
  }
  const traced=run('go',['run',overlay(source,true),main]);
  const stacks=stacksFrom(traced.stderr,p);
  assert.deepEqual(stacks.map(s=>s.args),domain);
  const outputs=[null,...mutations(p),...(i?[]:[source.replace('<','>=')])].map(line=>{
    const out=run('go',['run',...(line?[overlay(line,false)]:[]),main]).stdout;
    if(!line) assert.equal(out,traced.stdout);
    return out.trim().split('\n');
  });
  writeFileSync(join(dir,'results.json'),JSON.stringify({scoped,stacks,outputs},null,2));
}
