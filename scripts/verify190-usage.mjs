// Explicit offline check against the original traces, including failed slots.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { digest } from './codex-eval.mjs';
import { load } from './equivalence-panel.mjs';
import { usageSchedule } from './usage-schedule.mjs';
import { results } from './verify190-results.mjs';

const data=JSON.parse(readFileSync(new URL('../evals/codex/verify190.json',import.meta.url)));
const report=results(data);
const guard=load('verify189','ad190de30c055118ec90f25bb7edd71716ed8e995b7e677b72ca737842ddcccc');
const concise=load('verify188','d7660c87c2e0139733286d1bb775a82457202e0a001bd4ab46aa7d065d718a8e');
const prior=load('verify187','e356c059390afe2a7e117656a8d9b364c8bee6ffe77dd4db046134b71b554977');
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

const [fresh,recent,again,known,retained,errors]=process.argv.slice(2);
const {comparisons}=report;
console.log(JSON.stringify({
  blind:compare(fresh,data.blind,data.blind,comparisons.blind),
  recent:compare(recent,data.recent,guard.blind,comparisons.recent),
  again:compare(again,data.again,concise.blind,comparisons.again),
  known:compare(known,data.known,prior.blind,comparisons.known),
  delivery:compare(retained,data.delivery,setup.blind,comparisons.delivery),
  errors:compare(errors,data.errors,compact.compact,comparisons.errors)
},null,2));
