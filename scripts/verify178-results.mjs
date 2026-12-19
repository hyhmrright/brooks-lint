import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { collect,replay } from './verify173-results.mjs';
import { join } from 'node:path';
import { verifyLog,coverage,summary as aggregate } from './verify174-results.mjs';
import * as panel from './verify178-panel.mjs';

const suite=[panel,'within.json','205b5591f984c7efe5ac92416abd9b3ad7f313dbdb416132988db465ccdf8e7f'];
const inputs=panel.panel('retry173');

export function within(tests) {
  assert.equal(tests.length,inputs.length);
  const counts=inputs.map((p,i)=>{
    const runs=tests[i];
    const available=coverage(p,runs,r=>r.changes.length>0)({answer:''},{}).available;
    return {available,refuted:runs.filter(r=>r.failures.length).length};
  });
  assert.ok(counts.every(c=>c.available>0 && c.refuted>0));
  return counts;
}

export function preflight(root,archived=false) {
  const {controls,screen}=panel;
  controls(screen.chains);
  within(screen.tests);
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
      const log=read('suite-'+i,j+'.log');
      verifyLog(log,r);
      assert.doesNotMatch(log,/panic:|^FAIL\s+.*\[setup failed\]/m);
      if (r.failures.length) assert.match(log,/\.go:\d+:/);
      else assert.doesNotMatch(log,/^FAIL/m);
      // Fresh Go runs include new durations. Pin raw bytes only on archive replay.
      if (archived) assert.equal(r.sha256,archived==='confirm'?screen.confirm[i][j]:runs[j].sha256);
      const passed=log.match(/^ok\s+/gm)?.length??0;
      assert.equal(passed,(i===0?130:1)-Number(r.failures.length>0));
      assert.deepEqual([r.line,r.failures],[runs[j].line,runs[j].failures]);
    }
  }
}

export function results(data) {
  const {chains,tests,publicStacks}=panel.screen;
  panel.controls(chains);
  within(tests);
  assert.equal(new Set(data.records.map(r=>r.trace)).size,data.records.length);
  const audits=inputs.map((p,i)=>{
    const runs=tests[i];
    for (const s of publicStacks[i]) {
      assert.equal(s.frames[0],'main.main');
      assert.ok(s.frames.includes(i?'.(*Expr).Evaluate':'/expr.EvalExpr'));
      assert.equal(s.frames.at(-1),chains[i*2].stacks[0].frames.at(-1));
    }
    assert.ok(publicStacks[i].length);
    return [coverage(p,runs),coverage(p,runs,r=>r.changes.length>0)];
  });
  return replay(data,suite).map((row,j)=>{
    const [base,business]=audits[row.i].map(fn=>fn(data.records[j],row));
    return {...base,business:business.surviving,businessTotal:business.available};
  });
}

export function pairs(rows) {
  const half=inputs.length*3;
  assert.equal(rows.length,2*half);
  return rows.slice(0,half).map((a,j)=>{
    const b=rows[half+j];
    const {i,round}=a;
    assert.deepEqual([a.arm,b.arm,b.i,b.round],['exact172','retry173',i,round]);
    assert.equal(a.businessTotal,b.businessTotal);
    return {i,round,strict:a.strict && b.strict,
      score:a.score==null || b.score==null?null:Math.abs(b.score-a.score),
      caught:b.caught-a.caught,business:a.businessTotal?b.business-a.business:null,
      tokens:b.tokens-a.tokens,uncached:b.uncached-a.uncached};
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
  if (root) {
    preflight(root,'first');
    preflight(join(root,'..','confirm'),'confirm');
  }
  const data=root?collect(root,suite):JSON.parse(readFileSync(new URL('../evals/codex/verify178.json',import.meta.url)));
  const rows=results(data);
  if (root) console.log(JSON.stringify(data,null,2));
  else {
    console.table(rows);
    console.table(pairs(rows));
    for (const round of [1,2,3,0]) console.table(summary(rows.filter(r=>!round || r.round===round)));
  }
}
