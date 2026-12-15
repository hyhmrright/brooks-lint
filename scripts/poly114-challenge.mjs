// Post-collection challenges. Keep the frozen grammar and pass decisions intact.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { snapshot } from './test-upstream-blind.mjs';
import { projects, domain, oracle } from './poly114-design.mjs';

export function challenge(parent) {
  const cases=projects.slice(0,2).map((p,i)=>{
    const [source,test]=snapshot(parent,p).map(f=>f.content);
    return [source,test,domain(i),domain(i).map(x=>oracle(i,x))];
  });
  const python=JSON.parse(execFileSync(process.env.BROOKS_PYTHON||'python3',['-I','-B','-c',String.raw`
import ast,json,re,sys
from types import SimpleNamespace
from typing import Any
arrow,werkzeug=json.load(sys.stdin)
src,test,inputs,expected=arrow
fn=src[src.index("def is_timestamp("):src.index("def validate_ordinal(")]
check,=[n for n in ast.walk(ast.parse(test)) if getattr(n,'name','')=='test_is_timestamp']
assert sum(isinstance(n,ast.Assert) for n in ast.walk(check))==8
exec(compile(ast.Module([check],[]),'checks','exec'))
time=SimpleNamespace(time=lambda:1700000000.5)
def changes(f,inputs,baseline):
    out=[]
    for k,(args,y) in enumerate(zip(inputs,baseline,strict=True)):
        try: z=f(*args)
        except ValueError: z="ValueError"
        except TypeError: z="TypeError"
        if type(z)!=type(y) or z!=y:
            out.append([k,z])
    return out
results=[]
for body in [fn,fn.replace("return True","return 1"),
             fn.replace("not isinstance(value,", "value is not None and not isinstance(value,")]:
    exec(body)
    util=SimpleNamespace(is_timestamp=is_timestamp)
    test_is_timestamp(None)
    results.append(changes(is_timestamp,inputs,expected))

src,test,inputs,expected=werkzeug
fn=src[src.index("_plain_int_re ="):]
table,=[n for n in ast.parse(test).body if getattr(n,'name','')=='test_plain_int']
checks=ast.literal_eval(table.decorator_list[0].args[1])
assert len(checks)==13
for expr in ['fullmatch(value)','match(value)','fullmatch(value.rstrip("\\n"))']:
    exec("from __future__ import annotations\n"+fn.replace("fullmatch(value)",expr))
    failures=changes(_plain_int,[[s,b] for s,b,y in checks],[y if y is not None else "ValueError" for s,b,y in checks])
    results.append([failures,changes(_plain_int,inputs,expected)])
print(json.dumps(results))
`],{input:JSON.stringify(cases),encoding:'utf8',timeout:15000}));
  const [source,test]=snapshot(parent,projects[2]).map(f=>f.content);
  const ts=createRequire(import.meta.url)(process.env.BROOKS_TEST_TYPESCRIPT);
  const inputs=domain(2);
  const alias=[];
  for(const modified of [false,true]) {
    const code=modified?source.replace('return [...array];','return index < -1 ? array : [...array];'):source;
    const checks=[], invoke=(_,fn)=>fn();
    const js=ts.transpileModule(code.replaceAll('export function','function')+'\n'+test.replace(/^import .*$/gm,''),
      {compilerOptions:{target:ts.ScriptTarget.ES2020}}).outputText;
    const values=runInNewContext(js+'\ninputs.map(([a,k])=>{const out=wrapArray(a,k);return [out,out===a]})',{
      inputs:structuredClone(inputs),it:invoke,describe:invoke,expect:x=>({
        toEqual:y=>checks.push(JSON.stringify(x)===JSON.stringify(y)),not:{toBe:y=>checks.push(x!==y)},
      }),
    },{timeout:2000});
    assert.deepEqual(checks,Array(8).fill(true));
    JSON.parse(JSON.stringify(values)).forEach(([out,same],k)=>{
      assert.deepEqual(out,oracle(2,inputs[k]));
      assert.equal(same,modified && inputs[k][1]<-1);
      if(same) alias.push(k);
    });
  }
  return [...python,alias];
}

export function summarizeChallenge(results) {
  const [arrow,type,missing,[baseFailures,werkzeug],[prefixFailures,prefix],[trimFailures,trim],alias]=results;
  assert.deepEqual([arrow,werkzeug,baseFailures,trimFailures],[[],[],[],[]]);
  assert.ok(type.length && missing.length && prefix.length && trim.length);
  return {alias,prefixFailures,type:type.length,missing:missing.length,prefix:prefix.length,trim:trim.length,
    same:JSON.stringify(prefix)===JSON.stringify(trim)};
}
