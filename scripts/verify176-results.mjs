import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { collect,replay } from './verify173-results.mjs';
import { join } from 'node:path';
import { verifyLog,coverage,summary as aggregate } from './verify174-results.mjs';
import * as panel from './verify176-panel.mjs';

const suite=[panel,'screened.json','9a7067b8e532b4c011760c180d5e5807158e53ed610d04df9762cc11a93f0485'];
const inputs=panel.panel('retry173');

export function preflight(root) {
  const {controls,screen}=panel;
  controls(screen.chains);
  const read=(...path)=>readFileSync(join(root,...path),'utf8');
  assert.deepEqual(JSON.parse(read('stacks/results.json')),screen.chains);
  for (const [i,p] of inputs.entries()) {
    const runs=screen.tests[i];
    const logs=JSON.parse(read('suite-'+i,'results.json'));
    const clients=JSON.parse(read('public-'+i,'results.json'));
    assert.deepEqual(JSON.parse(read('public-'+i,'stacks.json')),screen.publicStacks[i]);
    assert.deepEqual(clients,runs.map(({line,changes})=>({line,changes})));
    assert.equal(logs.length,runs.length);
    for (const [j,r] of logs.entries()) {
      verifyLog(read('suite-'+i,j+'.log'),r);
      assert.deepEqual([r.line,r.failures],[runs[j].line,runs[j].failures]);
    }
    const audit=coverage(p,runs,r=>r.changes.length>0);
    assert.ok(audit({answer:''},{}).available>0);
  }
}

export function results(data) {
  const {chains,tests,publicStacks}=panel.screen;
  panel.controls(chains);
  assert.equal(new Set(data.records.map(r=>r.trace)).size,data.records.length);
  const audits=inputs.map((p,i)=>{
    const runs=tests[i];
    const frames=i?['main.main','.Run','/vm.Run','/vm.(*VM).Run','/vm/runtime.Less']:
      ['main.main','/proto.(*Field).SubFieldSubstitution','/proto.(*Field).isValueEqualTo'];
    for (const s of publicStacks[i]) assert.deepEqual(s.frames,frames);
    assert.ok(publicStacks[i].length);
    return [coverage(p,runs),coverage(p,runs,r=>r.changes.length>0)];
  });
  return replay(data,suite).map((row,j)=>{
    const [base,business]=audits[row.i].map(fn=>fn(data.records[j],row));
    assert.ok(business.available>0);
    return {...base,business:business.surviving,businessTotal:business.available};
  });
}

export function summary(rows) {
  return aggregate(rows).map(total=>{
    const group=rows.filter(r=>r.arm===total.arm);
    for (const key of ['business','businessTotal']) total[key]=group.reduce((s,r)=>s+r[key],0);
    return total;
  });
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const root=process.argv[2];
  if (root) preflight(root);
  const data=root?collect(root,suite):JSON.parse(readFileSync(new URL('../evals/codex/verify176.json',import.meta.url)));
  const rows=results(data);
  if (root) console.log(JSON.stringify(data,null,2));
  else {
    console.table(rows);
    for (const round of [1,2,3,0]) console.table(summary(rows.filter(r=>!round || r.round===round)));
  }
}
