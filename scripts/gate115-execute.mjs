import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { snapshot } from './test-upstream-blind.mjs';
import { projects, rules, domain, oracle } from './gate115-design.mjs';

function go(source,test,inputs) {
  const cwd=mkdtempSync(join(tmpdir(),'round-'));
  try {
    const files={
      'go.mod':'module github.com/montanaflynn/stats\ngo 1.20\n',
      'round.go':source+'\nvar NaNErr = &nanError{}\ntype nanError struct{}\nfunc (*nanError) Error() string {return "NaN"}',
      'round_test.go':test,
      'observe_test.go':`package stats
import ("testing";"encoding/json";"fmt";"math")
func TestObserve(t *testing.T) {
  rows:=[][]any{}
  for _,x:=range []struct{v float64;p int}{${inputs.map(([x,p])=>'{'+(x==='NaN'?'math.NaN()':x)+','+p+'}').join(',')}} {
    y,e:=Round(x.v,x.p)
    var out any=y
    if math.IsNaN(y){out="NaN"}
    rows=append(rows,[]any{out,e!=nil})
  }
  b,err:=json.Marshal(rows)
  if err!=nil {t.Fatal(err)}
  fmt.Println(string(b))
}`,
    };
    for(const [name,s] of Object.entries(files)) writeFileSync(join(cwd,name),s);
    let log;
    try {log=execFileSync('go',['test','-v','-count=1'],{cwd,encoding:'utf8',timeout:30000});}
    catch(e) {
      if(e.status!==1||!/^--- FAIL: (TestRound|ExampleRound) /m.test(e.stdout)) throw e;
      log=e.stdout;
    }
    for(const name of ['ExampleRound','TestRound','TestObserve'])
      assert.match(log,new RegExp('--- (PASS|FAIL): '+name+' '));
    assert.match(log,/--- PASS: TestObserve /);
    return [/--- FAIL:/.test(log),JSON.parse(log.split('\n').find(s=>s.startsWith('[[')))];
  } finally {rmSync(cwd,{recursive:true,force:true});}
}

function python(source,test,inputs) {
  const script=`import ast,json,sys,types,pytest
source,test,inputs=json.load(sys.stdin)
node,=[f for f in ast.parse(source).body if isinstance(f,ast.FunctionDef) and f.name=='check_version']
exec(compile(ast.Module(body=[node],type_ignores=[]),'util.py','exec'))
util=types.SimpleNamespace(check_version=check_version)
exec(test.replace('from qrcode import util',''))
caught=False
try: test_check_wrong_version()
except pytest.fail.Exception: caught=True
def run(args):
    try: return check_version(*args)
    except ValueError: return 'ValueError'
print(json.dumps([caught,list(map(run,inputs))]))`;
  return JSON.parse(execFileSync(process.env.BROOKS_PYTHON,['-I','-c',script],
    {input:JSON.stringify([source,test,inputs]),timeout:10000}));
}

export function typescript(source,test,inputs) {
  const ts=createRequire(import.meta.url)(process.env.BROOKS_TEST_TYPESCRIPT);
  const options={strict:true,types:[],target:ts.ScriptTarget.ES2020,skipLibCheck:true};
  const host=ts.createCompilerHost(options);
  const read=host.getSourceFile.bind(host);
  host.getSourceFile=(name,...args)=>name==='target.ts'?ts.createSourceFile(name,source,options.target):read(name,...args);
  const program=ts.createProgram(['target.ts'],options,host);
  assert.deepEqual(ts.getPreEmitDiagnostics(program).map(d=>d.messageText),[]);
  const combined=source.replace(/^export /gm,'')+'\n'+test.replace(/^import .*$/gm,'');
  const js=ts.transpileModule(combined,{compilerOptions:options}).outputText;
  const results=[], invoke=(_,fn)=>fn();
  const values=runInNewContext(js+'\ninputs.map(a=>getOppositeAxisPlacements(...a))',{
    inputs:structuredClone(inputs),test:invoke,describe:invoke,
    expect:x=>({toEqual:y=>results.push(JSON.stringify(x)===JSON.stringify(y))}),
  },{timeout:2000});
  assert.equal(results.length,48);
  return [results.includes(false),JSON.parse(JSON.stringify(values))];
}

export function execute(parent,i,edits=rules[i]) {
  const [{content:source},{content:test}]=snapshot(parent,projects[i]);
  const inputs=domain(i), expected=inputs.map(a=>oracle(i,a));
  const run=code=>[go,python,typescript][i](code,test,inputs);
  assert.equal(JSON.stringify(run(source)),JSON.stringify([false,expected]));
  const lines=source.split('\n');
  const start=lines.findIndex(l=>l.startsWith(['func ','def ','export function '][i]+projects[i].entry+'('));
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
