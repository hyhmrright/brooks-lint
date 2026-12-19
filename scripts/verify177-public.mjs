import { execFileSync,spawnSync } from 'node:child_process';
import { mkdirSync,readFileSync,writeFileSync } from 'node:fs';
import { basename,join,resolve } from 'node:path';
import assert from 'node:assert/strict';
import { panel,stacksFrom } from './verify177-panel.mjs';
import { mutations } from './verify174-suite.mjs';

const clients=[
`import (
 c "github.com/casbin/casbin/v3"
 a "github.com/casbin/casbin/v3/persist/string-adapter"
)
func main(){
 for _,pair:=range [][2]int{{10,0},{0,10},{0,0},{1,0},{10,1}}{
  policies:=fmt.Sprintf("p, %d, editors, invoice, approve, allow\\np, %d, sam, invoice, approve, deny\\ng, sam, editors",pair[0],pair[1])
  e,err:=c.NewEnforcer("examples/priority_model_explicit.conf",a.NewAdapter(policies))
  if err!=nil{panic(err)}
  for j:=0;j<2;j++{
   if j==1 {if err=e.LoadPolicy();err!=nil{panic(err)}}
   for _,act:=range []string{"approve","read"}{
    ok,err:=e.Enforce("sam","invoice",act)
    if err!=nil{panic(err)}
    fmt.Println("Decision",pair,j,act,ok)
   }
  }
 }
}`,
`import "github.com/dop251/goja"
func main(){
 r:=goja.New()
 for _,paid:=range []bool{true,false}{
  for _,balance:=range []int{0,1,42}{
   for _,due:=range []int{0,1,42}{
    src:=fmt.Sprintf("letPaid(%t,%d,%d); function letPaid(p,b,d){return p && b === d ? 'settle':'hold'}",paid,balance,due)
    out,err:=r.RunString(src)
    if err!=nil{panic(err)}
    fmt.Println("Settlement",paid,balance,due,out)
   }
  }
 }
}`
];
const root=resolve(process.argv[2]);
for (const [i,p] of panel('retry173').entries()) {
  const cwd=join(root,basename(p.repo));
  const git=(...args)=>execFileSync('git',args,{cwd,encoding:'utf8'}).trim();
  assert.equal(git('rev-parse','HEAD'),p.commit);
  assert.equal(git('status','--porcelain','--untracked-files=no'),'');
  const dir=join(root,'public-'+i);
  mkdirSync(dir);
  const main=join(dir,'main.go');
  writeFileSync(main,'package main\nimport "fmt"\n'+clients[i]);
  const file=Object.keys(p.files)[0];
  const lines=readFileSync(join(cwd,file),'utf8').split('\n');
  assert.equal(lines[p.config.first-1],p.config.source);
  // Reuse the non-forced trace overlay. Check the instrumented baseline
  // against the uninstrumented public outputs before crediting any change.
  const traced=spawnSync('go',['run','-overlay='+join(root,'stacks',i+'.json'),main],{cwd,encoding:'utf8'});
  assert.equal(traced.status,0,traced.stderr);
  const stacks=stacksFrom(traced.stderr,p);
  assert.ok(stacks.length);
  writeFileSync(join(dir,'stacks.json'),JSON.stringify(stacks,null,2));
  const results=[];
  for (const [j,line] of [null,...mutations(p)].entries()) {
    const args=['run'];
    if (line!==null) {
      const src=join(dir,j+'.go'),overlay=join(dir,j+'.json');
      lines[p.config.first-1]=line;
      writeFileSync(src,lines.join('\n'));
      writeFileSync(overlay,JSON.stringify({Replace:{[join(cwd,file)]:src}}));
      args.push('-overlay='+overlay);
    }
    const output=execFileSync('go',[...args,main],{cwd,encoding:'utf8'}).trim().split('\n');
    if (!j) assert.deepEqual(output,traced.stdout.trim().split('\n'));
    if (j) assert.equal(output.length,results[0].changes.length);
    const changes=output.filter((s,k)=>!j || results[0].changes[k]!==s);
    results.push({line,changes});
    console.log(i,j,changes);
  }
  writeFileSync(join(dir,'results.json'),JSON.stringify(results,null,2));
}
