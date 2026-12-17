// Offline extraction from private CLI events. Keep failed checks in the denominator.
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { digest } from './codex-eval.mjs';
import { experiments } from './verify161-panel.mjs';
import { confirmDelivery } from '../skills/brooks-test/scripts/confirm-delivery.mjs';
import { request } from './verify134-design.mjs';
import { freezeReplay, prepareDelivery } from '../skills/brooks-test/scripts/joint-gate.mjs';

const records=[];
for (const {name,arm,index,p,round} of experiments()) {
  const dir=join(process.argv[2],name,arm+'astra','blind',index+'-'+round);
  const read=file=>readFileSync(join(dir,file),'utf8');
  const raw=read('events.jsonl');
  const events=raw.trim().split('\n').map(JSON.parse);
  assert.equal(events.at(-1).type,'turn.completed');
  assert.equal(events.filter(e=>e.type==='turn.completed').length,1);
  assert.ok(read('prompt-input.json').includes(JSON.stringify(request(p)).slice(1,-1)));
  const items=events.filter(e=>e.type==='item.completed').map(e=>e.item);
  const finals=items.filter(i=>i.type==='agent_message' && i.phase==='final_answer');
  assert.equal(finals.length,1);
  const answer=finals[0].text.trim();
  assert.equal(read('answer.txt'),answer);
  const lock=freezeReplay(p.config);
  const {markdown,engine,diagnosis,evidence,...receipt}=prepareDelivery(p.config,lock)(answer);
  const original=JSON.parse(read('receipt.json'));
  assert.equal(original.configuration,lock.configuration);
  assert.equal(original.sha256,receipt.sha256);
  if (arm!=='base') {
    const frozen=JSON.parse(readFileSync(join(process.argv[2],name+'.json.'+(['fixed','final'].includes(arm)?'fixed':'lock'))));
    assert.equal(original.engine,frozen[index].engine);
    assert.equal(original.configuration,frozen[index].configuration);
  }
  // The old parser blocked Boolean inequality in open proposals. Never
  // substitute a later successful replay for the original host decision.
  if (original.accepted!==receipt.accepted) {
    assert.equal(original.accepted,false);
    assert.equal(name,'fresh');
    assert.equal(index,0);
    assert.ok(['base','lean','packed'].includes(arm));
    assert.deepEqual(original.issues,['unsupported decision AST or domain, use explicit rows']);
    assert.match(answer,/\(x0 > x1\) != \(y0 > y1\)/);
  } else {
    assert.deepEqual(original,arm==='base'?receipt:{...receipt,engine:original.engine,...(markdown?{diagnosis,evidence}:{})});
  }
  const checks=[];
  const interactive=items.some(i=>{
    if (i.type!=='command_execution'||i.exit_code!==0||!i.command.includes('check-witness.mjs')) return false;
    try {
      const result=JSON.parse(i.aggregated_output);
      checks.push(result);
      return result.sha256===receipt.sha256 && result.issues?.length===0 &&
        result.score===Number(answer.match(/\*\*Health Score:\*\* (\d+)\/100/)?.[1]);
    } catch { return false; }
  });
  if (arm==='final') {
    const gate=prepareDelivery(p.config,lock);
    const confirmed=confirmDelivery(gate,answer,checks);
    assert.equal(confirmed.accepted,original.accepted && interactive);
    assert.equal(confirmed.markdown,confirmed.accepted?answer:undefined);
    // Offline recovery is separate from the original interactive measurement.
    const cli=fileURLToPath(new URL('../skills/brooks-test/scripts/check-witness.mjs',import.meta.url));
    const {source,...config}=p.config;
    const input=JSON.stringify(config)+'\n'+source+'\n---REPORT---\n'+answer;
    const replay=JSON.parse(execFileSync(process.execPath,[cli,'--joint'],{input,encoding:'utf8'}));
    assert.equal(confirmDelivery(gate,answer,[replay]).markdown,answer);
  }
  records.push({name,arm,index,round,trace:digest(raw),prompt:digest(request(p)),commit:p.commit,
    interactive,accepted:original.accepted,issues:original.issues,usage:events.at(-1).usage,answer});
}
console.log(JSON.stringify(records,null,2));
