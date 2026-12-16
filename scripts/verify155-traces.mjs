// Read traces as data. Never replay a command from a model session.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { digest } from './codex-eval.mjs';
import { analyzeBlind } from './portable-panel.mjs';
import { request } from './verify134-design.mjs';
import { deliveryGate } from '../skills/brooks-test/scripts/deliver.mjs';

const load=name=>JSON.parse(readFileSync('evals/codex/verify155-'+name+'.json'));
const rows=[];
for(const arm of process.argv[3]==='repeat'?['repeat']:['baseline','candidate']) {
  const data=load(arm);
  const dir=join(process.argv[2],arm,'blind');
  const panel=analyzeBlind(load('projects'),data,dir,request,{retainIncomplete:true});
  for(const r of data.runs) {
    const folder=join(dir,r.index+'-'+r.round);
    const read=name=>readFileSync(join(folder,name),'utf8');
    const draft=read('answer.txt');
    const events=read('events.jsonl').trim().split('\n').map(JSON.parse);
    const score=panel[r.index].scores[r.round-1].computed;
    const interactive=events.some(({type,item})=>{
      if(type!=='item.completed'||item.type!=='command_execution'||item.exit_code!==0||
        !/check-witness\.mjs --joint/.test(item.command)||!item.command.includes('---REPORT---')) return false;
      try {
        const result=JSON.parse(item.aggregated_output);
        return result.sha256===digest(draft) && result.score===score && result.issues?.length===0;
      } catch { return false; }
    });
    if (arm!=='baseline') {
      const config=load('controls')[r.index];
      if (arm==='repeat') config.ast.probes='extended';
      const {markdown,...receipt}=deliveryGate(config)(draft);
      assert.deepEqual(receipt,r.receipt);
      assert.deepEqual(receipt,JSON.parse(read('receipt.json')));
      if (receipt.accepted) assert.equal(markdown,read('accepted.md'));
    }
    rows.push({arm,index:r.index,round:r.round,trace:r.trace_sha256,answer:digest(draft),score,interactive});
  }
}
console.log(JSON.stringify(rows,null,2));
