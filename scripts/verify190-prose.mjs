// Opt-in postflight. Challenge exclusivity outside the three original rows.
// With the original filter, crossing the threshold changes Match for c=4 too.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync,writeFileSync,rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join,resolve } from 'node:path';
import { originals } from './verify162-panel.mjs';
import { projects } from './verify189-panel.mjs';

const root=resolve(process.argv[2]);
originals(root,projects[0]);
const dir=mkdtempSync(join(tmpdir(),'verify190-'));
try {
  const main=join(dir,'main.go');
  writeFileSync(main,`
package main
import "fmt"
import q "github.com/sdghchj/sql-rules-engine/filter"
func main(){
 f:=q.NewFieldFilter(nil)
 if err:=f.Parse("a < 2 && b == 5 || c == 2");err!=nil{panic(err)}
 for _,b:=range []int{5,6}{
  for _,c:=range []int{2,3,4}{
   match:=func(a int)bool{return f.Match(map[string]interface{}{"a":a,"b":b,"c":c})}
   fmt.Println(b,c,match(1),match(2))
  }
 }
}`);
  const probe=spawnSync('go',['run',main],{cwd:join(root,'sql-rules-engine'),encoding:'utf8',
    env:{...process.env,GOWORK:'off',GOPROXY:'off',GOFLAGS:'',GOTOOLCHAIN:'local'}});
  assert.equal(probe.status,0,probe.stderr);
  assert.deepEqual(probe.stdout.trim().split('\n'),[
    '5 2 true true','5 3 true false','5 4 true false',
    '6 2 true true','6 3 false false','6 4 false false'
  ]);
  console.log(probe.stdout.trim());
} finally {
  rmSync(dir,{recursive:true,force:true});
}
