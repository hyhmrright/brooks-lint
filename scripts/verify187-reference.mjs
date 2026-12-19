import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { verifyLog } from './verify174-results.mjs';
import { mutations } from './verify174-suite.mjs';
import { panel,screen } from './verify187-panel.mjs';

import { lines } from './verify187-inputs.mjs';
import { digest } from './codex-eval.mjs';

export function reference(i){
  const p=panel('retry173')[i];
  const {domain,controls}=p.config;
  const {stacks,scoped,outputs}=screen.clients[i];
  const tests=screen.tests[i];
  assert.deepEqual(tests.map(t=>t.line),lines(i,mutations));
  assert.deepEqual(tests[0].failures,[]);
  assert.deepEqual(stacks.map(s=>s.args),[...domain,...domain]);
  assert.deepEqual([...new Set(scoped[0].map(s=>JSON.stringify(s.args)))].map(JSON.parse),controls.map(([a])=>a));
  assert.ok(scoped[1].length);
  for(const s of [...stacks,...scoped.flat()]){
    assert.equal(s.frames[0],stacks.includes(s)?'main.main':'testing.tRunner');
    if(stacks.includes(s)) assert.ok(s.frames.includes(i?'.buildIfOp3.func1':'/query.(*BinaryExpr).Match'));
    assert.equal(s.frames.at(-1),i?'.buildGreaterEqualOp.func3':'/query.matchNum');
  }
  assert.equal(outputs.length,tests.length);
  const tables=outputs.map((rows,j)=>{
    assert.equal(rows.length,domain.length*2);
    return domain.map(([a,b],k)=>{
      assert.equal(rows[k],`false ${a} ${b} false`);
      const result=rows[k+domain.length];
      const v=result.endsWith(' true');
      assert.equal(result,`true ${a} ${b} ${v}`);
      if(!j) assert.equal(v,i?a>=b:a>b);
      return v;
    });
  });
  const verdict=(j,k)=>tables[0][k]===tables[j][k]?'masked':tests[j].failures.length?'refuted':'detected';
  const statuses=new Set(tests.flatMap((_,j)=>domain.map((_,k)=>verdict(j,k))));
  assert.ok(statuses.has('detected') && statuses.has('refuted'));
  return {tests,tables,verdict};
}

export function preflight(root,confirm=false){
  const read=file=>readFileSync(join(root,file),'utf8');
  const sibling=read('client-0/sibling.log');
  assert.equal(digest(sibling),screen.siblings[Number(confirm)]);
  assert.deepEqual(sibling.match(/^INPUT .+$/gm),['INPUT 2.718 3.14']);
  assert.match(sibling,/matchNum[\s\S]*TestStructMatcher_MatchValue[\s\S]*--- PASS: TestStructMatcher_MatchValue/);
  for(const i of [0,1]){
    const {tests}=reference(i);
    assert.deepEqual(JSON.parse(read('client-'+i+'/results.json')),screen.clients[i]);
    const runs=JSON.parse(read('suite-'+i+'/results.json'));
    assert.deepEqual(runs,(confirm?screen.confirm:screen.tests)[i]);
    for(const [j,r] of runs.entries()){
      const log=read('suite-'+i+'/'+j+'.log');
      verifyLog(log,r);
      assert.deepEqual([r.line,r.failures],[tests[j].line,tests[j].failures]);
      assert.doesNotMatch(log,/panic:|signal:|\[setup failed\]/);
      assert.equal(log.match(/^(ok|FAIL)\s+(?:github\.com|go\.tomakado\.io)\//gm)?.length,i?1:5);
      if(r.failures.length) assert.match(log,i?/clause_test\.go:1059/:/struct_test\.go:771/);
      else assert.doesNotMatch(log,/^FAIL/m);
    }
  }
}
