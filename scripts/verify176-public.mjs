import { execFileSync,spawnSync } from 'node:child_process';
import { mkdirSync,readFileSync,writeFileSync } from 'node:fs';
import { basename,join,resolve } from 'node:path';
import assert from 'node:assert/strict';
import { panel,stacksFrom } from './verify176-panel.mjs';
import { mutations } from './verify174-suite.mjs';

const clients=[
`import (
 "github.com/muktihari/fit/profile/factory"
 "github.com/muktihari/fit/profile/untyped/fieldnum"
 "github.com/muktihari/fit/profile/untyped/mesgnum"
 "github.com/muktihari/fit/proto"
)
func main(){
 for _,code:=range []uint8{0,10,11,12}{
  data:=factory.CreateField(mesgnum.Event,fieldnum.EventData).WithValue(uint32(1))
  msg:=proto.Message{Num:mesgnum.Event,Fields:[]proto.Field{
   factory.CreateField(mesgnum.Event,fieldnum.EventEvent).WithValue(code),data}}
  name:="data"
  if sub:=data.SubFieldSubstitution(&msg);sub!=nil{name=sub.Name}
  fmt.Println("Event",code,name)
 }
}`,
`import (
 "time"
 "github.com/expr-lang/expr"
)
func main(){
 type Order struct { Paid, Cancelled bool; Ordered, Now time.Time; Grace time.Duration }
 start:=time.Date(2025,1,1,12,0,0,0,time.UTC)
 program,err:=expr.Compile("Paid && !Cancelled && Now - Ordered < Grace ? 'waive' : 'charge'",expr.Env(Order{}))
 if err!=nil{panic(err)}
 for _,age:=range []time.Duration{0,time.Minute,time.Hour}{
  for _,limit:=range []time.Duration{0,time.Minute,time.Hour}{
   for _,blocked:=range []bool{false,true}{
    out,err:=expr.Run(program,Order{true,blocked,start,start.Add(age),limit})
    if err!=nil{panic(err)}
    fmt.Println("Fee",age,limit,blocked,out)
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
