import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { verifyLog,coverage } from './verify174-results.mjs';
import { panel,screen } from './verify182-panel.mjs';
import { classifyClaim } from './caller-evidence.mjs';

export function reference(i,client=screen.clients[i],runs=screen.tests[i]) {
  const p=panel('retry173')[i];
  const {domain,controls}=p.config;
  const {stacks,scoped,outputs}=client;
  const caller=i?'/runtime.(*LuaCont).RunInThread':'/v7/value.Equals';
  const target=i?'/runtime.forPassedInt':'/v7/value.EqualsUsing';
  assert.deepEqual(stacks.map(s=>s.args),domain);
  assert.deepEqual([...new Set(scoped[0].map(s=>JSON.stringify(s.args)))].map(JSON.parse),controls.map(([args])=>args));
  assert.ok(scoped[1].length);
  for(const s of [...stacks,...scoped.flat()]){
    assert.equal(s.frames[0],stacks.includes(s)?'main.main':'testing.tRunner');
    assert.ok(s.frames.includes(caller));
    assert.equal(s.frames.at(-1),target);
  }
  const n=domain.length;
  assert.equal(outputs.length,runs.length);
  const tables=outputs.map((rows,j)=>{
    assert.equal(rows.length,2*n);
    return domain.map(([a,b],k)=>{
      assert.equal(rows[k],'false '+a+' '+b+' false');
      const v=rows[k+n].endsWith(' true');
      assert.equal(rows[k+n],'true '+a+' '+b+' '+v);
      if(!j) assert.equal(v,i?a>b:a===b);
      return v;
    });
  });
  const tests=runs.map((r,j)=>({...r,changes:domain.filter((_,k)=>tables[j][k]!==tables[0][k])}));
  const measure=coverage(p,tests,r=>r.changes.length>0);
  const available=measure({answer:''},{}).available;
  assert.ok(available && tests.some(r=>r.failures.length && r.changes.length));
  function verdict(j,k){
    const site=Object.keys(p.files)[0]+':'+p.config.first;
    const context=i?' active booking window':' active nested policy';
    const claim={revision:p.commit,edit:site+tests[j].line,caller:caller+context,input:domain[k]};
    return classifyClaim(claim,{...claim,input:stacks[k].args,caller:stacks[k].frames.find(f=>f===caller)+context,
      baselinePassed:true,suite:tests[j].failures.length?'assertion-failed':'passed',
      supported:true,reached:true,originalAssertion:'passed',
      editedAssertion:tables[j][k]!==tables[0][k]?'expected-difference':'passed'});
  }
  return {tests,tables,measure,verdict,available};
}

export function preflight(root,confirm,archive=false){
  const read=file=>readFileSync(join(root,file),'utf8');
  for(const i of [0,1]){
    const client=JSON.parse(read('client-'+i+'/results.json'));
    assert.deepEqual(client,screen.clients[i]);
    const runs=JSON.parse(read('suite-'+i+'/results.json'));
    reference(i,client,runs);
    for(const [j,r] of runs.entries()){
      const expected=screen.tests[i][j];
      const log=read('suite-'+i+'/'+j+'.log');
      verifyLog(log,r);
      assert.doesNotMatch(log,/panic:|signal:|\[setup failed\]/);
      assert.equal(log.match(/^(ok|FAIL)\s+(?:github\.com|sigs\.k8s\.io)\//gm)?.length,i?30:7);
      assert.deepEqual([r.line,r.failures],[expected.line,expected.failures]);
      if(r.failures.length) assert.match(log,i?/runtests.go:84: .*expected: .*got:/:/(less_test.go:27[25]: oops|serialize_test.go:47: failed)/);
      else assert.doesNotMatch(log,/^FAIL/m);
      if(archive) assert.equal(r.sha256,confirm?screen.confirm[i][j]:expected.sha256);
    }
  }
}
