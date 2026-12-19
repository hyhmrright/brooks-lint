// Independent postflight only. Run a separate client against pinned sources
// and generated overlays. No changes to the original Go modules or tests.
import { execFileSync } from 'node:child_process';
import { mkdirSync,readFileSync,writeFileSync } from 'node:fs';
import { basename,join,resolve } from 'node:path';
import assert from 'node:assert/strict';
import { panel } from './verify174-panel.mjs';
import { mutations } from './verify174-suite.mjs';

const clients=[
`import c "github.com/dromara/carbon/v2"
func main(){
 for _,s:=range []string{"0001","1600","1700","2000","2015","2016","2100"} {
  d:=c.Parse(s+"-01-01")
  fmt.Println(s,d.IsLeapYear(),d.DaysInYear(),d.Format("L"))
 }
}`,
`import a "github.com/cockroachdb/apd/v3"
func main(){
 c:=a.Context{Precision:100,Rounding:a.RoundHalfDown,MaxExponent:1000,MinExponent:-1000,Traps:a.DefaultTraps}
 for _,s:=range []string{"0.002","0.04","0.05","0.06","-0.05","-0.06","0.99"} {
  d,_,err:=a.NewFromString(s)
  if err!=nil {panic(err)}
  flags,err:=c.Quantize(d,d,-1)
  if err!=nil {panic(err)}
  fmt.Println(s,d.String(),flags)
 }
}`,
`import e "github.com/xuri/excelize/v2"
func must(err error){if err!=nil {panic(err)}}
func main(){
 for _,s:=range []string{"'[1]Sheet 1'!A1","[1]S!A1","S1![x]","Sheet1!Table1[Col1]","xx]S!A1","[abc!A1","[!]A1","]xx[xx!A1","![x]"} {
  f:=e.NewFile()
  must(f.SetCellFormula("Sheet1","B1",s))
  if err:=f.InsertRows("Sheet1",1,1);err!=nil {fmt.Println(s,"ERROR",err);must(f.Close());continue}
  got,err:=f.GetCellFormula("Sheet1","B2")
  must(err)
  fmt.Println(s,got)
  must(f.Close())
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
    if (j) assert.equal(output.length,results[0].changes.length);
    const changes=output.filter((s,k)=>!j || results[0].changes[k]!==s);
    results.push({line,changes});
    console.log(i,j,changes);
  }
  writeFileSync(join(dir,'results.json'),JSON.stringify(results,null,2));
}
