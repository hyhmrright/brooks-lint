import { execFileSync,spawnSync } from 'node:child_process';
import { mkdirSync,readFileSync,writeFileSync } from 'node:fs';
import { basename,join,resolve } from 'node:path';
import assert from 'node:assert/strict';
import { panel,stacksFrom } from './verify179-panel.mjs';
import { mutations } from './verify174-suite.mjs';

const clients=[
`import "github.com/maja42/goval"
func main(){
 e:=goval.NewEvaluator()
 for _,a:=range []int{0,1,-1,34,42,45}{
  for _,b:=range []int{0,1,-1,34,42,45}{
   basket:=func(n int) []any{return []any{"SKU",map[string]any{"delta":n}}}
   out,err:=e.Evaluate("actual == expected ? 1 : 0",map[string]any{
    "actual":basket(a),"expected":basket(b),
   },nil)
   if err!=nil{panic(err)}
   fmt.Println("Stock",a,b,out)
  }
 }
}`,
`import te "github.com/bytedance/go-tagexpr/v2"
func main(){
 type Slot struct{
  Cap int
  Enabled bool
  Seconds int \`vd:"(Enabled)$ && $ <= (Cap)$"\`
 }
 vm:=te.New("vd")
 for _,enabled:=range []bool{false,true}{
  for _,seconds:=range []int{0,1,60,1500,86400,86460}{
   for _,cap:=range []int{0,1,60,1500,86400,86460}{
    out:=vm.MustRun(&Slot{cap,enabled,seconds}).Eval("Seconds")
    fmt.Println("Slot",seconds,cap,enabled,out)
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
