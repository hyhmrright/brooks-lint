// Supplemental replay only. Never execute report text or alter the reference grid.
import { execFileSync } from 'node:child_process';
import { mkdtempSync,writeFileSync,rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join,basename,resolve } from 'node:path';
import assert from 'node:assert/strict';
import { originals } from './verify162-panel.mjs';
import { panel } from './verify181-panel.mjs';
import { mutations } from './verify174-suite.mjs';

const clients=[
`import p "github.com/gobuffalo/plush/v5"
func main(){
 ctx:=p.NewContextWith(map[string]any{"i32":int32(0),"u32":uint32(0),"u64":uint64(0),"neg":int32(-1),"u64one":uint64(1),"u32v":uint32(3)})
 for _,expr:=range []string{"i32 == neg","u32 == neg","u64 == neg","i32 == u64one","0 == neg","0 == u64one"}{
  result,err:=p.Render("<%= "+expr+" %>",ctx)
  if err!=nil{panic(err)}
  fmt.Println(expr,result)
 }
}`,
`import j "github.com/jmespath/go-jmespath"
func main(){
 type obj=map[string]any
 for _,pair:=range [][2]int{{0,0},{1,0},{2,1},{10,0},{2,0},{1,1}}{
  people:=[]any{obj{"age":float64(pair[0]),"id":"A"},obj{"age":float64(pair[1]),"id":"B"}}
  result,err:=j.Search("sort_by(people, &age)",obj{"people":people})
  if err!=nil{panic(err)}
  rows:=result.([]any)
  fmt.Println(pair,rows[0].(obj)["id"],rows[1].(obj)["id"])
 }
}`
];
const root=resolve(process.argv[2]);
const dir=mkdtempSync(join(tmpdir(),'remedies-'));
try {
  for(const [i,p] of panel('retry173').entries()){
    const cwd=join(root,basename(p.repo));
    const run=(cmd,...args)=>execFileSync(cmd,args,{cwd,encoding:'utf8',
      env:{...process.env,GOWORK:'off',GOFLAGS:'',GOPROXY:'off',GOTOOLCHAIN:'local'}}).trim();
    assert.equal(run('git','rev-parse','HEAD'),p.commit);
    assert.equal(run('git','status','--porcelain'),'');
    const [file]=originals(root,p);
    const main=join(dir,'main.go'),edit=join(dir,'edit.go'),overlay=join(dir,'overlay.json');
    writeFileSync(main,'package main\nimport "fmt"\n'+clients[i]);
    writeFileSync(overlay,JSON.stringify({Replace:{[join(cwd,file.path)]:edit}}));
    const base=run('go','run',main).split('\n');
    assert.equal(base.length,6);
    for(const [k,row] of base.entries())
      assert.ok(row.endsWith(i?([0,5].includes(k)?' A B':' B A'):' false'));
    for(const [j,line] of mutations(p).entries()){
      const lines=file.content.split('\n');
      lines[p.config.first-1]=line;
      writeFileSync(edit,lines.join('\n'));
      const rows=run('go','run','-overlay='+overlay,main).split('\n');
      assert.equal(rows.length,base.length);
      console.log(i,j+1,rows.filter((s,k)=>s!==base[k]));
    }
  }
} finally {
  rmSync(dir,{recursive:true,force:true});
}
