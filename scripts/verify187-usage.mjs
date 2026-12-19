// Explicit offline check against the original traces, including failed slots.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { digest } from './codex-eval.mjs';
import { load } from './equivalence-panel.mjs';
import { usageSchedule } from './usage-schedule.mjs';
import { results } from './verify187-results.mjs';

const data=JSON.parse(readFileSync(new URL('../evals/codex/verify187.json',import.meta.url)));
const report=results(data);
const setup=load('verify186','2da1275c2e0a7d4b87869325c6bc65196802614ba8e14fbab57a007a4666729f');
const compact=load('verify185','7f5559dcdaf4375b3bf3eb5d481a05af09331dde47d0118b030095f9f625ad9a');

function compare(root,study,base,deltas){
  const projects=study.manifest.at(-1).map(p=>p.repo);
  const observations=[];
  const trace=r=>{
    const raw=readFileSync(join(root,r.arm,r.i+'-'+r.round,'events.jsonl'),'utf8');
    assert.equal(digest(raw),r.trace);
    const events=raw.trim().split('\n').map(JSON.parse);
    assert.equal(events.at(-1).type,r.failure?'turn.failed':'turn.completed');
    assert.deepEqual(events.at(-1).usage,r.usage);
    return events;
  };
  for(const [j,c] of study.records.slice(-6).entries()){
    const b=base.records[j];
    assert.deepEqual([b.i,b.round,b.arm],[c.i,c.round,'retry173']);
    const baseline=trace(b),candidate=trace(c);
    if(!b.failure && !c.failure) observations.push({project:projects[c.i],round:c.round,baseline,candidate});
  }
  const schedule=usageSchedule(projects,3,observations);
  for(const [j,{comparison}] of schedule.rows.entries()){
    assert.deepEqual([comparison?.delta.uncached??null,comparison?.delta.total??null],
      [deltas[j].uncached,deltas[j].tokens]);
  }
  return schedule;
}

const [fresh,retained,errors]=process.argv.slice(2);
console.log(JSON.stringify({
  blind:compare(fresh,data.blind,data.blind,report.comparisons),
  delivery:compare(retained,data.delivery,setup.blind,report.retained),
  errors:compare(errors,data.errors,compact.compact,report.frozen)
},null,2));
