import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { snapshot } from './test-upstream-blind.mjs';
import { projects, rules, domain, oracle } from './poly114-design.mjs';

function typescript(source,test,entry,grammar,inputs) {
  const ts=createRequire(import.meta.url)(process.env.BROOKS_TEST_TYPESCRIPT);
  const options={strict:true,noEmit:true,types:[],target:ts.ScriptTarget.ES2020,skipLibCheck:true};
  const host=ts.createCompilerHost(options);
  const read=host.getSourceFile.bind(host);
  const file='target.ts';
  let current;
  host.getSourceFile=(name,...args)=>name===file ? current : read(name,...args);
  function check(code) {
    current=ts.createSourceFile(file,code,options.target,true);
    const program=ts.createProgram([file],options,host);
    if(ts.getPreEmitDiagnostics(program).length) return null;
    return program.getTypeChecker();
  }
  function run(code) {
    const combined=code.replaceAll('export function','function')+'\n'+test.replace(/^import .*$/gm,'');
    const js=ts.transpileModule(combined,{compilerOptions:{target:options.target}}).outputText;
    const results=[], invoke=(_,fn)=>fn();
    const values=runInNewContext(js+'\ninputs.map(([a,k])=>wrapArray(a,k))',{
      inputs:structuredClone(inputs),it:invoke,describe:invoke,expect:x=>({
        toEqual:y=>results.push(JSON.stringify(x)===JSON.stringify(y)),
        not:{toBe:y=>results.push(x!==y)},
      }),
    },{timeout:2000});
    assert.equal(results.length,8);
    return [results.includes(false),JSON.parse(JSON.stringify(values))];
  }
  const checker=check(source), root=current;
  assert.ok(checker);
  const fn=root.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name.text===entry);
  const nodes=[];
  function visit(n) { if(ts.isExpression(n)) nodes.push(n); ts.forEachChild(n,visit); }
  visit(fn.body);
  const rows=[], skipped=[];
  for(const [j,[before,choices]] of grammar.entries()) {
    const found=nodes.filter(n=>n.getText(root)===before);
    assert.equal(found.length,1);
    const [node]=found, start=node.getStart(root);
    const type=checker.typeToString(checker.getTypeAtLocation(node));
    assert.ok(['number','boolean'].includes(type));
    const line=root.getLineAndCharacterOfPosition(start).line+1;
    const original=source.split('\n')[line-1];
    for(const after of choices) {
      const code=source.slice(0,start)+after+source.slice(node.end);
      const next=check(code);
      let compatible=false;
      function inspect(n) {
        if(ts.isExpression(n)&&n.getStart(current)===start&&n.end===start+after.length) {
          const t=next.getBaseTypeOfLiteralType(next.getTypeAtLocation(n));
          compatible=next.typeToString(t)===type;
        }
        ts.forEachChild(n,inspect);
      }
      if(next) inspect(current);
      if(!compatible) { skipped.push([before,after]); continue; }
      rows.push({line,original,changed:code.split('\n')[line-1],type,d:j,result:run(code)});
    }
  }
  return {baseline:run(source),rows,skipped};
}

// Inputs here come only from hash-pinned Git blobs and the frozen grammar.
export function execute(parent,i) {
  const p=projects[i], [source,test]=snapshot(parent,p).map(f=>f.content);
  const inputs=domain(i), args=[source,test,p.entry,rules[i],inputs];
  const {baseline,rows,skipped}=i===2 ? typescript(...args) :
    JSON.parse(execFileSync(process.env.BROOKS_PYTHON||'python3',
      ['-I','-B',fileURLToPath(new URL('./poly114-python.py',import.meta.url))],
      {input:JSON.stringify(args),encoding:'utf8',timeout:30000}));
  const expected=inputs.map(a=>oracle(i,a));
  assert.deepEqual(baseline,[false,expected]);
  return {skipped,rows:rows.map(({result:[caught,out],...edit})=>{
    assert.equal(out.length,inputs.length);
    return {...edit,caught,delta:out.flatMap((y,k)=>JSON.stringify(y)===JSON.stringify(expected[k])?[]:[[k,y]])};
  })};
}
