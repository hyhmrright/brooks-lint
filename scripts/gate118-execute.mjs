import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { snapshot } from './test-upstream-blind.mjs';
import { projects, rules, duties, domain, oracle } from './gate118-design.mjs';
function go(source,test,inputs) {
  const cwd=mkdtempSync(join(tmpdir(),'fixed-'));
  try {
    const files={'go.mod':'module golang.org/x/image/math/fixed\ngo 1.20\n','fixed.go':source,
      'fixed_test.go':test,'observe_test.go':`package fixed
import ("testing";"fmt")
func TestObserve(t *testing.T) {
  for _,v:=range [][2]Int26_6{${inputs.map(a=>'{'+a+'}').join(',')}} {
    fmt.Println(int(v[0].Mul(v[1])))
  }
}`};
    for(const [path,body] of Object.entries(files)) writeFileSync(join(cwd,path),body);
    let log;
    try {
      log=execFileSync('go',['test','-run','^Test(Int26_6Mul|Observe)$','-v','-count=1'],
        {cwd,encoding:'utf8',timeout:30000,env:{...process.env,GOWORK:'off'}});
    } catch(e) {
      if(e.status!==1||!/^--- FAIL: TestInt26_6Mul /m.test(e.stdout)) throw e;
      log=e.stdout;
    }
    assert.match(log,/--- PASS: TestObserve /);
    assert.match(log,/--- (PASS|FAIL): TestInt26_6Mul /);
    return [log.includes('--- FAIL:'),log.match(/^-?\d+$/gm).map(Number)];
  } finally {rmSync(cwd,{recursive:true,force:true});}
}

function python(source,test,inputs,exceptions) {
  const script=`import json,sys,pytest
source,test,inputs,exceptions=json.load(sys.stdin)
exec(exceptions)
exec(source.replace('from .exceptions import InvalidTableIndex',''))
exec(test[test.index('class TestPackageFunctions'):])
caught=False
count=0
for cls in (TestPackageFunctions,TestHeaderTable):
    for name in dir(cls):
        if name.startswith('test_'):
            count+=1
            try: getattr(cls(),name)()
            except (AssertionError,pytest.fail.Exception): caught=True
assert count==17
def run(limit,prior,value):
    t=HeaderTable()
    t.maxsize=limit
    if prior:
        t.dynamic_entries.appendleft((b'x',b'A'))
        t._current_size=34
    t.add(b'x',value.encode())
    return [[v.decode() for _,v in t.dynamic_entries],t._current_size]
print(json.dumps([caught,[run(*a) for a in inputs]]))`;
  return JSON.parse(execFileSync(process.env.BROOKS_PYTHON,['-I','-c',script],
    {input:JSON.stringify([source,test,inputs,exceptions]),timeout:10000}));
}

function typescript(source,test,inputs) {
  const ts=createRequire(import.meta.url)(process.env.BROOKS_TEST_TYPESCRIPT);
  const code='declare const __DEV__: boolean;\n'+source;
  const options={strict:true,types:[],target:ts.ScriptTarget.ES2020,skipLibCheck:true};
  const host=ts.createCompilerHost(options);
  const read=host.getSourceFile.bind(host);
  host.getSourceFile=(name,...args)=>name==='target.ts'?ts.createSourceFile(name,code,options.target):read(name,...args);
  const program=ts.createProgram(['target.ts'],options,host);
  assert.deepEqual(ts.getPreEmitDiagnostics(program).map(d=>d.messageText),[]);
  const suite=test.slice(test.indexOf('describe('));
  const js=ts.transpileModule(code.replace('export ','')+'\n'+suite,{compilerOptions:options}).outputText;
  const warnings=[], results=[], asserted=[];
  const values=runInNewContext(js+`\ninputs.map(([x])=>{
    warnings.length=0
    return [normalizeCssVarValue(x),warnings.length]
  })`,{__DEV__:true,inputs,warnings,console:{warn:msg=>warnings.push(msg)},
    describe:(_,fn)=>fn(),test:(_,fn)=>{
      warnings.length=asserted.length=0;
      fn();
      results.push(warnings.every(msg=>asserted.some(x=>msg.includes(x))));
    },
    expect:x=>({toBe:y=>results.push(Object.is(x,y)),toHaveBeenWarnedTimes:n=>{
      results.push(warnings.filter(msg=>msg.includes(x)).length===n);
      asserted.push(x);
    }}),
  },{timeout:2000});
  assert.equal(results.length,18);
  return [results.includes(false),JSON.parse(JSON.stringify(values))];
}

export function execute(parent,i,edits=rules[i]) {
  const [source,test,...deps]=snapshot(parent,projects[i]).map(f=>f.content);
  const inputs=domain(i), expected=inputs.map(a=>oracle(i,a));
  const run=code=>[go,python,typescript][i](code,test,inputs,...deps);
  assert.deepEqual(run(source),[false,expected]);
  const lines=source.split('\n');
  const start=lines.findIndex(l=>l.startsWith(['func (x Int26_6) Mul(','    def add(','export function normalizeCssVarValue('][i]));
  assert.ok(start>=0);
  const rows=[];
  for(const [d,[before,choices]] of edits.entries()) {
    const index=lines.findIndex((s,k)=>k>start&&s.includes(before));
    assert.ok(index>start);
    const original=lines[index];
    assert.equal(original.split(before).length,2);
    for(const after of choices) {
      const changed=original.replace(before,()=>after);
      const code=lines.map((l,j)=>j===index?changed:l).join('\n');
      const [caught,values]=run(code);
      assert.equal(values.length,inputs.length);
      const delta=values.flatMap((v,k)=>JSON.stringify(v)===JSON.stringify(expected[k])?[]:[[k,v]]);
      rows.push({line:index+1,original,changed,d:duties[i][d],caught,delta});
    }
  }
  return {rows};
}
