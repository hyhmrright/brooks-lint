// Read private traces only. A reconnect is recoverable only with a final
// answer and terminal usage. Missing sessions fail the entire collection.
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { analyzeTrace, digest } from './codex-eval.mjs';
import { request } from './verify134-design.mjs';
import { projects, protectedProjects } from './verify159-panel.mjs';
import { deliveryGate } from '../skills/brooks-test/scripts/deliver.mjs';

const records=[];
for (const arm of ['base','candidate','clean','compact']) {
  const protectedArm=['clean','compact'].includes(arm);
  const panel=protectedArm?protectedProjects:projects;
  for (const [index,p] of panel.entries()) for (const round of [1,2,3]) {
    const dir=join(process.argv[2],arm+'astra','blind',index+'-'+round);
    const read=name=>readFileSync(join(dir,name),'utf8');
    const raw=read('events.jsonl');
    const events=raw.trim().split('\n').map(JSON.parse);
    const trace=analyzeTrace(raw);
    assert.ok(trace.errors.every(e=>e.startsWith('Reconnecting...')));
    assert.equal(events.at(-1).type,'turn.completed');
    assert.equal(events.filter(e=>e.type==='turn.completed').length,1);
    const completed=events.filter(e=>e.type==='item.completed').map(e=>e.item);
    const finals=completed.filter(item=>item.type==='agent_message' && item.phase==='final_answer');
    assert.equal(finals.length,1);
    const answer=finals[0].text.trim();
    assert.ok(read('prompt-input.json').includes(JSON.stringify(request(p)).slice(1,-1)));
    const receipt=deliveryGate(p.config,{audit:true})(answer);
    const recovered=!existsSync(join(dir,'answer.txt'));
    if (!recovered) {
      assert.equal(read('answer.txt'),answer);
      const {markdown,...saved}=receipt;
      assert.deepEqual(JSON.parse(read('receipt.json')),saved);
    } else assert.ok(trace.errors.length);
    const score=Number(answer.match(/\*\*Health Score:\*\* (\d+)\/100/)?.[1]);
    const interactive=completed.some(item=>{
      if(item.type!=='command_execution'||item.exit_code!==0||
         !item.command.includes('check-witness.mjs')) return false;
      try {
        const result=JSON.parse(item.aggregated_output);
        return result.sha256===receipt.sha256 && result.score===score && result.issues?.length===0;
      } catch { return false; }
    });
    // One compound command printed the complete skill before a grep miss.
    // Keep the stricter successful-command read count separate.
    const visible=completed.some(item=>item.type==='command_execution' &&
      item.command.includes('brooks-test/SKILL.md') &&
      item.aggregated_output.includes('name: brooks-test') &&
      item.aggregated_output.includes('**Mode line in report:** `Test Quality Review`'));
    records.push({visible,arm,index,round,commit:p.commit,prompt:digest(request(p)),trace:digest(raw),
      reads:trace.skill_reads.map(x=>x.skill),reconnects:trace.errors.length,recovered,
      usage:events.at(-1).usage,interactive,accepted:receipt.accepted,score,answer});
  }
}
console.log(JSON.stringify(records,null,2));
