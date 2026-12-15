import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { snapshot } from './test-upstream-blind.mjs';
import { projects, rules, inputs, expected } from './typed112-design.mjs';

export function go(path, data) {
  return JSON.parse(execFileSync('go',['run',path],{
    input:JSON.stringify(data),encoding:'utf8',timeout:60000,maxBuffer:4000000,
    env:{...process.env,GOWORK:'off',GOENV:'off',GOFLAGS:'',GOPROXY:'off',GOTOOLCHAIN:'local'},
  }));
}
export const generator = fileURLToPath(new URL('./typed112/generate.go',import.meta.url));

function assertions(i,test) {
  if (i === 0) {
    assert.match(test,/func TestWordsNeededUnboundLarge[^]*?i := uint\(1\) << \(bits.UintSize - 1\)\s+want := int\(i >> log2WordSize\)\s+if got := wordsNeededUnbound\(i\); got != want/);
    return 'if ^uint(0)>>63 != 1 {panic("need 64-bit uint")}; caught := f(uint(1)<<63) != 1<<57';
  }
  const section = test.split(i === 1 ? 'func TestClamp(' : 'func TestInterleaving(')[1];
  const table = section.split(':= ')[1].split('for _,')[0];
  assert.equal((table.match(/\{[^{}\n]+\},/g) || []).length,i === 1 ? 11 : 10);
  return 'caught:=false; cases:='+table+'\nfor _,c:=range cases { if '+
    (i === 1 ? 'f(c.f)!=c.u' : 'f(c.x,c.y)!=c.X')+' {caught=true} }';
}

// Only pinned declarations and locally generated edits enter the executable.
export function execute(parent,i) {
  const p = projects[i];
  const [{content:source},{content:test}] = snapshot(parent,p);
  const decl = name => source.match(new RegExp('^func '+name+'[(][^]*?\\n}', 'm'))[0];
  const body = decl(p.entry);
  const support = i === 0 ? source.match(/^const (?:wordSize|wordMask|log2WordSize) = .*$/gm).join('\n') :
    i === 2 ? decl('spread') : '';
  const prefix = 'package main\n'+support+'\n';
  const {edits,skipped} = go(generator,{Code:prefix+body,Entry:p.entry,Rules:rules[i]});
  const base = source.slice(0,source.indexOf(body)).split('\n').length - prefix.split('\n').length;
  const rows = edits.map(({Line,Original,Changed,Kind}) => {
    const line = base+Line, original = source.split('\n')[line-1];
    assert.ok(original.includes(Original) && original.indexOf(Original) === original.lastIndexOf(Original));
    const d = Number(Original !== ['wordMask','0.5','x'][i]);
    return {line,original,changed:original.replace(Original,()=>Changed),type:Kind,d};
  });
  const functions = [body,...rows.map(r=>body.replace(r.original,()=>r.changed))]
    .map((code,j)=>code.replace('func '+p.entry,'func variant'+j));
  const signature = ['(uint)int','(float64)uint8','(uint32,uint32)uint64'][i];
  const args = ['uint(a[0])','a[0]','uint32(a[0]),uint32(a[1])'][i];
  const program = `package main
import ("encoding/json"; "os")
${support}
${functions.join('\n')}
func main(){
 var inputs [][]float64
 if err:=json.NewDecoder(os.Stdin).Decode(&inputs);err!=nil{panic(err)}
 var records [][]any
 for _,f:=range []func${signature}{${functions.map((_,j)=>'variant'+j).join(',')}}{
   ${assertions(i,test)}
   var out []any
   for _,a:=range inputs {out=append(out,f(${args}))}
   records=append(records,[]any{caught,out})
 }
 if err:=json.NewEncoder(os.Stdout).Encode(records);err!=nil{panic(err)}
}`;
  const cwd = mkdtempSync(join(tmpdir(),'typed112-'));
  try {
    const file = join(cwd,'main.go'), domain = inputs(i);
    writeFileSync(file,program);
    const [[failed,baseline],...results] = go(file,domain);
    assert.equal(failed,false);
    assert.deepEqual(baseline,domain.map(a=>expected(i,a)));
    assert.equal(results.length,rows.length);
    return {skipped,rows:results.map(([caught,out],j)=>{
      assert.equal(out.length,domain.length);
      return {...rows[j],caught,delta:out.flatMap((y,k)=>y===baseline[k]?[]:[[k,y]])};
    })};
  } finally { rmSync(cwd,{recursive:true,force:true}); }
}
