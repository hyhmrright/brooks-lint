import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { digest } from './codex-eval.mjs';
import { verifyProposal,check } from '../skills/brooks-test/scripts/check-witness.mjs';
import { inventory } from './verify173-panel.mjs';
import { collect,replay,totals } from './verify173-results.mjs';
import * as panel from './verify174-panel.mjs';
import { mutations } from './verify174-suite.mjs';

const suite=[panel,'holdout.json','7c92030f7ef2cd8bc24df166a60e90ea75d9eddbb45504fb024a07e3405583c1'];
const inputs=panel.panel('retry173');
export function verifyLog(log,run) {
  assert.equal(digest(log),run.sha256);
  assert.deepEqual([...log.matchAll(/^--- FAIL: (\S+)/gm)].map(m=>m[1]),run.failures);
  assert.ok(!log.includes('[build failed]') && /^(ok\s+|FAIL\s+)/m.test(log));
}

export function archive(root,definition=suite) {
  const tests=definition[0].projects.map((_,i)=>{
    const dir=join(root,'suite-'+i);
    const runs=JSON.parse(readFileSync(join(dir,'results.json')));
    const clients=JSON.parse(readFileSync(join(root,'public-'+i,'results.json')));
    assert.deepEqual(clients.map(c=>c.line),runs.map(r=>r.line));
    return runs.map((run,j)=>{
      verifyLog(readFileSync(join(dir,j+'.log'),'utf8'),run);
      return {...run,changes:clients[j].changes};
    });
  });
  const chains=JSON.parse(readFileSync(join(root,'stacks','results.json')));
  return {...collect(root,definition),tests,chains};
}

const edited=(source,[,a,b])=>source.replace(a,()=>b);
export function coverage(p,runs,eligible=()=>true) {
  assert.deepEqual(runs.map(r=>r.line),[null,...mutations(p)]);
  assert.deepEqual(runs[0].failures,[]);
  const killed=new Set(runs.filter(r=>r.failures.length).map(r=>r.line));
  const accepted=new Set(runs.filter(r=>!r.failures.length && eligible(r)).map(r=>r.line));
  const {config}=p;
  const key=t=>verifyProposal(config,t,{fingerprint:true}).behavior;
  // A single domain fingerprint can contain both caught and surviving edits.
  const candidates=[...Object.values(check(config).groups).flat(),...inventory(config).vectors.values()];
  const available=new Set(candidates.filter(t=>accepted.has(edited(config.source,t))).map(key));
  return (record,row)=>{
    const examples=[...record.answer.matchAll(/`(\s*\[\s*\d+\s*,\s*"[^\n`]*)`/g)].map(m=>JSON.parse(m[1]));
    const seen=new Set(),caught=new Set(),lines=new Set();
    for (const t of examples) {
      const line=edited(config.source,t);
      assert.ok(runs.some(run=>run.line===line),'missing upstream run');
      lines.add(line);
      if (killed.has(line)) caught.add(line);
      else if (accepted.has(line) && available.has(key(t))) seen.add(key(t));
    }
    return {...row,edits:lines.size,caught:caught.size,
      surviving:row.strict && !row.invalid?seen.size:0,available:available.size};
  };
}

export function results(data) {
  assert.equal(new Set(data.records.map(r=>r.trace)).size,data.records.length);
  assert.equal(data.tests.length,inputs.length);
  const audits=inputs.map((p,i)=>coverage(p,data.tests[i]));
  return replay(data,suite).map((row,j)=>audits[row.i](data.records[j],row));
}

export function summary(rows) {
  return totals(rows).map(total=>{
    const group=rows.filter(r=>r.arm===total.arm);
    const sum=k=>group.reduce((s,r)=>s+r[k],0);
    return {...total,edits:sum('edits'),caught:sum('caught'),surviving:sum('surviving'),available:sum('available')};
  });
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const root=process.argv[2];
  const data=root?archive(root):JSON.parse(readFileSync(new URL('../evals/codex/verify174.json',import.meta.url)));
  const rows=results(data);
  if (root) console.log(JSON.stringify(data,null,2));
  else {
    console.table(rows);
    for (const round of [1,2,3,0]) console.table(summary(rows.filter(r=>!round || r.round===round)));
  }
}
