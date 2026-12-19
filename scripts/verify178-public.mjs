import { execFileSync,spawnSync } from 'node:child_process';
import { mkdirSync,readFileSync,writeFileSync } from 'node:fs';
import { basename,join,resolve } from 'node:path';
import assert from 'node:assert/strict';
import { panel,stacksFrom } from './verify178-panel.mjs';
import { mutations } from './verify174-suite.mjs';

const clients=[
`import (
 "context"
 "math"
 "github.com/go-graphite/carbonapi/expr"
 f "github.com/go-graphite/carbonapi/expr/functions/removeBelowSeries"
 "github.com/go-graphite/carbonapi/expr/metadata"
 "github.com/go-graphite/carbonapi/expr/types"
 "github.com/go-graphite/carbonapi/pkg/parser"
)
func main(){
 for _,m:=range f.New(""){metadata.RegisterFunction(m.Name,m.F)}
 for _,cut:=range []int{-1,0,1,10}{
  q:=fmt.Sprintf("removeAboveValue(net.flow,%d)",cut)
  e,_,err:=parser.ParseExpr(q)
  if err!=nil{panic(err)}
  values:=map[parser.MetricRequest][]*types.MetricData{
   {Metric:"net.flow",From:0,Until:6}:{types.MakeMetricData("net.flow",[]float64{-1,0,1,10,20,math.NaN()},1,0)},
  }
  out,err:=expr.EvalExpr(context.Background(),expr.Evaluator{},e,0,6,values)
  if err!=nil{panic(err)}
  fmt.Println("Flow",cut,out[0].Values)
 }
}`,
`import "github.com/antchfx/xpath"
type amount string
func (n amount) NodeType() xpath.NodeType{return xpath.TextNode}
func (n amount) LocalName() string{return ""}
func (n amount) Prefix() string{return ""}
func (n amount) Value() string{return string(n)}
func (n amount) Copy() xpath.NodeNavigator{return n}
func (n amount) MoveToRoot(){}
func (n amount) MoveToParent() bool{return false}
func (n amount) MoveToNextAttribute() bool{return false}
func (n amount) MoveToChild() bool{return false}
func (n amount) MoveToFirst() bool{return false}
func (n amount) MoveToNext() bool{return false}
func (n amount) MoveToPrevious() bool{return false}
func (n amount) MoveTo(o xpath.NodeNavigator) bool{return n==o}
func main(){
 for _,approved:=range []string{"true","false"}{
  for _,net:=range []int{-1,0,1,2,14}{
   for _,floor:=range []int{-1,0,1,2,14}{
    q:=fmt.Sprintf("%s() and (number(.) - 2 > number('%d'))",approved,floor)
    out:=xpath.MustCompile(q).Evaluate(amount(fmt.Sprint(net+2)))
    fmt.Println("Margin",approved,net,floor,out)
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
