// Inspect isolated Codex traces as data. Never run a command from the trace.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isDeepStrictEqual as same } from 'node:util';
import { digest } from './codex-eval.mjs';
import { analyzeBlind } from './portable-panel.mjs';
import { request } from './verify134-design.mjs';
import { evaluate } from './verify154-replay.mjs';

const load=name=>JSON.parse(readFileSync('evals/codex/verify154-'+name+'.json'));
const arm=process.argv[3]??'candidate';
const dir=join(process.argv[2],arm,'blind');
const data=load(arm);
const panel=analyzeBlind(load('projects'),data,dir,request,{retainIncomplete:true});
const results=[];
for(const r of data.runs) {
  const folder=join(dir,r.index+'-'+r.round);
  const trace=readFileSync(join(folder,'events.jsonl'),'utf8');
  const delivered=trace.trim().split('\n').map(JSON.parse)
    .findLast(e=>e.type==='item.completed' && e.item?.type==='agent_message').item.text.trim();
  const score=panel[r.index].scores[r.round-1].computed;
  let replay,receipt=false,executed=false;
  try { replay=evaluate(r,arm,load); } catch { /* unsupported draft */ }
  for (const {type,item} of trace.trim().split('\n').map(JSON.parse)) {
    if (type!=='item.completed'||item.type!=='command_execution'||item.exit_code!==0||
        !/check-witness\.mjs --joint/.test(item.command)||!item.command.includes('---REPORT---')) continue;
    let parsed;
    try { parsed=JSON.parse(item.aggregated_output); } catch { continue; }
    if (parsed?.sha256===digest(delivered) && same(parsed.issues,[]) && parsed.score===score) {
      executed=true;
      if (same(parsed.groups,replay?.groups)) receipt=true;
    }
  }
  const offline=Number.isInteger(score) && replay?.score===score && same(replay.issues,[]);
  results.push({index:r.index,round:r.round,trace:r.trace_sha256,answer:digest(delivered),
    score,executed,offline,joint:offline && receipt});
}
console.log(JSON.stringify(results,null,2));
