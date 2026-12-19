// Public clients only. Supply each possible map iteration order before invoking
// the real sorter, so comparisons between builds do not depend on map seeds.
import { execFileSync,spawnSync } from 'node:child_process';
import { mkdirSync,readFileSync,writeFileSync } from 'node:fs';
import { basename,join,resolve } from 'node:path';
import assert from 'node:assert/strict';
import { panel,stacksFrom } from './verify175-panel.mjs';
import { mutations } from './verify174-suite.mjs';

const clients=[
`import (
 f "github.com/moov-io/iso8583/field"
 e "github.com/moov-io/iso8583/encoding"
 p "github.com/moov-io/iso8583/prefix"
 s "github.com/moov-io/iso8583/sort"
)
func main(){
 for _,order:=range [][]string{{"0","1","11"},{"0","11","1"},{"1","0","11"},{"1","11","0"},{"11","0","1"},{"11","1","0"}} {
  fields:=map[string]f.Field{}
  for _,key:=range order { fields[key]=f.NewString(&f.Spec{Length:2,Enc:e.ASCII,Pref:p.ASCII.Fixed}) }
  sortKeys:=func(keys []string){
   if len(keys)!=3 {panic(keys)}
   for _,k:=range keys {if fields[k]==nil {panic(k)}}
   copy(keys,order)
   s.StringsByInt(keys)
  }
  c:=f.NewComposite(&f.Spec{Length:6,Pref:p.ASCII.Fixed,Tag:&f.TagSpec{Sort:sortKeys},Subfields:fields})
  for key,v:=range map[string]string{"0":"AA","1":"BB","11":"CC"} {
   if err:=c.MarshalPath(key,v);err!=nil {panic(err)}
  }
  b,err:=c.Pack()
  if err!=nil {panic(err)}
  fmt.Println("Pack",order,string(b))
 }
}`,
`import c "github.com/6tail/lunar-go/calendar"
func main(){
 for _,s:=range []int{0,1,2,59} {
  a:=c.NewSolar(2020,12,21,0,0,s)
  fmt.Println("Season",s,a.GetLunar().GetShuJiu().ToFullString())
  for _,b:=range []int{0,1,2,59} {
   fmt.Println("Direct",s,b,a.IsBefore(c.NewSolar(2020,12,21,0,0,b)))
  }
 }
}`,
`import g "github.com/tidwall/geometry"
func main(){
 poly:=g.NewPoly([]g.Point{{0,0},{4,0},{4,4},{0,4},{0,0}},
  [][]g.Point{{{1,1},{1,3},{3,3},{3,1},{1,1}}},nil)
 for i,line:=range [][]g.Point{{{-1,2},{5,1}},{{-1,1},{1,-2}},{{1.5,2},{2.5,2}},{{-1,5},{5,5}}} {
  fmt.Println("Line",i,poly.IntersectsLine(g.NewLine(line,nil)))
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
