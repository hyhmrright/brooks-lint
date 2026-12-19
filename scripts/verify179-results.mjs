import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { collect,replay } from './verify173-results.mjs';
import { join } from 'node:path';
import { verifyLog,coverage,summary as aggregate } from './verify174-results.mjs';
import { audit,gains } from './verify179-audit.mjs';
import { digest } from './codex-eval.mjs';
import * as panel from './verify179-panel.mjs';

const suite=[panel,'structures.json','491fde9d3efc0a62247a6b50edcdf1df600b9faf74a52fda8d784430d1821c65'];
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
  if (archived==='confirm') {
    for (const name of ['flake','flake-4','flake-5','retry-4','retry-5']) {
      const file=name+'.base';
      const log=read('..',file);
      const {hash,failures}=screen.preliminary[file];
      assert.equal(digest(log),hash);
      if (name.startsWith('retry')) {
        assert.equal(hash,screen.confirm[1][Number(name.at(-1))]);
        continue;
      }
      const reversed=log.split('--- FAIL: TestIssue12 ').slice(1);
      assert.equal(reversed.length,name==='flake'?7:1);
      assert.deepEqual(failures.filter(f=>f!=='TestIssue12'),name==='flake-4'?['TestOperator']:[]);
      for (const part of reversed) {
        assert.ok(part.includes('spec_range_test.go:30:'));
        assert.ok(part.includes('expected: []interface {}{">m0:6", ">m1:7"}'));
        assert.ok(part.includes('actual  : []interface {}{">m1:7", ">m0:6"}'));
      }
    }
  }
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
      assert.equal(passed,(i===0?2:5)-Number(r.failures.length>0));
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
      assert.ok(s.frames.includes(i?'/v2.(*TagExpr).Eval':'.(*Evaluator).Evaluate'));
      assert.equal(s.frames.at(-1),chains[i*2].stacks[0].frames.at(-1));
    }
    assert.ok(publicStacks[i].length);
    return [coverage(p,runs),coverage(p,runs,r=>r.changes.length>0)];
  });
  return replay(data,suite).map((row,j)=>{
    const [base,business]=audits[row.i].map(fn=>fn(data.records[j],row));
    const verified=audit(data.records[j].answer,row.i,tests[row.i]);
    assert.equal(verified.caught.length,base.caught);
    if (row.strict && !row.invalid) assert.equal(verified.named.length,business.surviving);
    return {...base,verified,business:business.surviving,businessTotal:business.available};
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
    // A withheld baseline is not an empty baseline. Preserve raw evidence
    // and refuse paired gain credit if either delivery failed.
    const strict=a.strict && b.strict && !a.invalid && !b.invalid;
    const rawGains=gains(a.verified,b.verified);
    return {i,round,strict,rawGains,deliveredGains:strict?rawGains:null,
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
  const data=root?collect(root,suite):JSON.parse(readFileSync(new URL('../evals/codex/verify179.json',import.meta.url)));
  const rows=results(data);
  if (root) console.log(JSON.stringify(data,null,2));
  else {
    console.table(rows);
    console.table(pairs(rows));
    for (const round of [1,2,3,0]) console.table(summary(rows.filter(r=>!round || r.round===round)));
  }
}
