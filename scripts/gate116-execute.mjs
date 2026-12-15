import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { snapshot } from './test-upstream-blind.mjs';
import { projects, rules, domain, oracle } from './gate116-design.mjs';

export function go(source,test,inputs,main,time) {
  const cwd=mkdtempSync(join(tmpdir(),'between-'));
  try {
    const files={'go.mod':'module github.com/jinzhu/now\ngo 1.20\n','now.go':source,
      'main.go':main,'time.go':time,'now_test.go':test,'observe_test.go':`package now
import ("testing";"fmt";"time")
func TestObserve(t *testing.T) {
  stamp:=func(x int)string{return fmt.Sprintf("2024-01-%02d 00:00:00",x)}
  for _,v:=range [][3]int{${inputs.map(a=>'{'+a+'}').join(',')}} {
    n:=With(time.Date(2024,1,v[0],0,0,0,0,time.UTC))
    fmt.Println(n.Between(stamp(v[1]),stamp(v[2])))
  }
}`};
    for(const [path,body] of Object.entries(files)) writeFileSync(join(cwd,path),body);
    let log;
    try {
      log=execFileSync('go',['test','-run','^Test(Between|Observe)$','-v','-count=1'],
        {cwd,encoding:'utf8',timeout:30000,env:{...process.env,TZ:'UTC',GOWORK:'off'}});
    } catch(e) {
      if(e.status!==1||!/^--- FAIL: TestBetween /m.test(e.stdout)) throw e;
      log=e.stdout;
    }
    assert.match(log,/--- PASS: TestObserve /);
    assert.match(log,/--- (PASS|FAIL): TestBetween /);
    return [log.includes('--- FAIL:'),log.match(/^(true|false)$/gm).map(v=>v==='true')];
  } finally {rmSync(cwd,{recursive:true,force:true});}
}

function python(source,test,inputs) {
  const script=`import json,sys,pytest
source,test,inputs=json.load(sys.stdin)
exec(source)
exec(test[test.index("import pytest"):])
caught=False
for name in ('test_add','test_remove','test_validation','test_repr'):
    try: getattr(TestFlags(),name)()
    except (ValueError,AssertionError,pytest.fail.Exception): caught=True
def run(initial,value):
    f=Flags([Flag('A',1),Flag('B',2)])
    f._flags=set(initial)
    try: f.add(value)
    except ValueError: return [sorted(f),True]
    return [sorted(f),False]
print(json.dumps([caught,[run(*a) for a in inputs]]))`;
  return JSON.parse(execFileSync(process.env.BROOKS_PYTHON,['-I','-c',script],
    {input:JSON.stringify([source,test,inputs]),timeout:10000}));
}

function typescript(source,test,inputs) {
  const ts=createRequire(import.meta.url)(process.env.BROOKS_TEST_TYPESCRIPT);
  const code=source.match(/export function getFunctionNameInfo\([\s\S]*?^}/m)[0];
  const options={strict:true,types:[],target:ts.ScriptTarget.ES2020,skipLibCheck:true};
  const host=ts.createCompilerHost(options);
  const read=host.getSourceFile.bind(host);
  host.getSourceFile=(name,...args)=>name==='target.ts'?ts.createSourceFile(name,code,options.target):read(name,...args);
  const program=ts.createProgram(['target.ts'],options,host);
  assert.deepEqual(ts.getPreEmitDiagnostics(program).map(d=>d.messageText),[]);
  const suite=test.match(/^describe\('getFunctionNameInfo'[\s\S]*?^}\)/m)[0];
  const js=ts.transpileModule(code.replace('export ','')+'\n'+suite,{compilerOptions:options}).outputText;
  const results=[], invoke=(_,fn)=>fn();
  const values=runInNewContext(js+`\ninputs.map(a=>{
    const {parentName,fnKey,fnName}=getFunctionNameInfo(...a)
    return [parentName,fnKey,fnName]
  })`,{inputs,test:invoke,describe:invoke,
    expect:x=>({toEqual:y=>results.push(JSON.stringify({...x})===JSON.stringify({fnKey:y.fnKey,fnName:y.fnName,parentName:y.parentName}))}),
  },{timeout:2000});
  assert.equal(results.length,3);
  return [results.includes(false),JSON.parse(JSON.stringify(values))];
}

export function execute(parent,i,edits=rules[i]) {
  const [source,test,...deps]=snapshot(parent,projects[i]).map(f=>f.content);
  const inputs=domain(i), expected=inputs.map(a=>oracle(i,a));
  const run=code=>[go,python,typescript][i](code,test,inputs,...deps);
  assert.deepEqual(run(source),[false,expected]);
  const lines=source.split('\n');
  const start=lines.findIndex(l=>l.startsWith(['func (now *Now) Between(','    def add(','export function getFunctionNameInfo('][i]));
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
      rows.push({line:index+1,original,changed,d,caught,delta});
    }
  }
  return {rows};
}
