import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { snapshot } from './test-upstream-blind.mjs';
import { extraEdits } from './edit111-extra.mjs';
import { projects, generate, domain, oracle } from './edit111-design.mjs';
import { load } from './equivalence-panel.mjs';

function native(cwd, command, args, inputs) {
  return JSON.parse(execFileSync(command, args, {
    cwd, stdio:'pipe', encoding: 'utf8', timeout: 60000, input: JSON.stringify(inputs),
    env: { ...process.env, GOWORK: 'off', GOENV: 'off', GOFLAGS: '', GOPROXY: 'off', GOTOOLCHAIN: 'local' },
  }));
}

export const catalog = load('edit111-edits','a1b1e69015d8897213b59553c14014ca1dc5e346798255915ac68072483ec4dc');

// Isolate compilation failures from constant folding in shift expressions.
function bits(cwd, programs, test, inputs) {
  return programs.map((code,j) => {
    try { return compile(cwd,[code],test,inputs)[0]; }
    catch (error) {
      if (j && error.status === 1 && /overflows uint64|mismatched types int and uint/.test(error.stderr)) return null;
      throw error;
    }
  });
}

function compile(cwd, programs, test, inputs) {
  const functions = programs.map((code,j) => code.match(/func getBits[^]*?\n}/)[0].replace('getBits','bits'+j));
  const table = test.split('func TestBits(')[1].split('bits := ')[1].split('for _, c')[0];
  writeFileSync(join(cwd,'main.go'),`package main
import ("encoding/json"; "math"; "os")
${functions.join('\n')}
func main() {
 tests := ${table}
 if len(tests)!=4 { panic("missing cases") }
 var args [][3]uint
 if err := json.NewDecoder(os.Stdin).Decode(&args); err != nil { panic(err) }
 var rows [][]any
 for _, fn := range []func(uint,uint,uint)uint64{${functions.map((_,j)=>'bits'+j).join(',')}} {
   caught := false
   for _, c := range tests {
     if fn(c.min,c.max,c.step) != c.expected { caught = true }
   }
   var values []uint64
   for _, a := range args { values = append(values,fn(a[0],a[1],a[2])) }
   rows = append(rows,[]any{caught,values})
 }
 json.NewEncoder(os.Stdout).Encode(rows)
}`);
  return native(cwd,'go',['run','main.go'],inputs);
}

function distance(cwd, programs, test, inputs) {
  const sources = programs.map(s => s.slice(s.indexOf('def square_file('),s.indexOf('def square_manhattan_distance(')));
  const cases = [...test.split('def test_square_distance(self):')[1].split('def test_square_manhattan')[0]
    .matchAll(/self.assertEqual\(chess.square_distance\(chess\.([A-H][1-8]), chess\.([A-H][1-8])\), (\d+)\)/g)];
  assert.equal(cases.length,5);
  const square = s => s.charCodeAt(0)-65 + (+s[1]-1)*8;
  return native(cwd,process.env.BROOKS_PYTHON || 'python3',['-I','-B','-c',`
from __future__ import annotations
import json, sys
def tag(v):
    return {'float':v} if type(v) is float else v
sources, cases, inputs = json.load(sys.stdin)
rows = []
for source in sources:
    ns = {}
    exec(compile(source, 'distance.py', 'exec'), ns)
    f = ns['square_distance']
    rows.append([any(f(a,b) != y for a,b,y in cases), [tag(f(*p)) for p in inputs]])
print(json.dumps(rows))
`],[sources,cases.map(([,a,b,y]) => [square(a),square(b),+y]),inputs]);
}

function keys(cwd, programs, test, inputs) {
  const ts = createRequire(import.meta.url)(process.env.BROOKS_TEST_TYPESCRIPT);
  return programs.map(code => {
    const source = code.replace('export default ','const isKey = ') + '\n' + test.replace(/^import .*$/m,'');
    const js = ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2020}}).outputText;
    const checks = [], run = (_,fn) => fn();
    const values = runInNewContext(js+'\ninputs.map(([x]) => isKey(x))',{
      inputs,describe:run,it:run,expect:x => ({
        toBeTruthy:() => checks.push(!!x), toBeFalsy:() => checks.push(!x),
      }),
    },{timeout:2000});
    assert.equal(checks.length,6);
    return [checks.includes(false),Array.from(values)];
  });
}

export function execute(parent,i,extra = false) {
  const [source,test] = snapshot(parent,projects[i]).map(f => f.content);
  const rows = extra ? extraEdits(i,source) : generate(i,source);
  if (!extra) assert.deepEqual(rows,catalog[i]);
  const programs = rows.map(r => {
    const lines = source.split('\n');
    assert.equal(lines[r.line-1],r.original);
    lines[r.line-1] = r.changed;
    return lines.join('\n');
  });
  const inputs = domain(i);
  const cwd = mkdtempSync(join(tmpdir(),'edit111-'));
  try {
    const [base,...results] = [bits,distance,keys][i](cwd,[source,...programs],test,inputs);
    assert.deepEqual(base,[false,inputs.map(a => oracle(i,a))]);
    assert.equal(results.length,rows.length);
    return results.map((result,j) => {
      if (!result) return {id:rows[j].id,invalid:'Go compile error'};
      const [caught,values] = result;
      assert.equal(values.length,inputs.length);
      const differences = values.flatMap((v,k) => v === base[1][k] ? [] : [k]);
      // Boolean differences need only their input indices.
      return {...(extra ? rows[j] : {id:rows[j].id}),caught,differences,outputs:i === 2 && !extra ? [] : differences.map(k => values[k])};
    });
  } finally { rmSync(cwd,{recursive:true,force:true}); }
}
