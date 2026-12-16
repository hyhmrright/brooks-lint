// Reconstruct the paired study from private traces. Never run trace commands.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { digest } from './codex-eval.mjs';
import { request } from './verify134-design.mjs';
import { analyzeBlind } from './portable-panel.mjs';
import { deliveryGate } from '../skills/brooks-test/scripts/deliver.mjs';

const root=process.argv[2];
const read=file=>readFileSync(join(root,file),'utf8');
const load=name=>JSON.parse(readFileSync('evals/codex/verify156-'+name+'.json'));
const [config]=load('controls');
config.ast.probes='threshold';
const gate=deliveryGate(config,{audit:true});
function events(dir,record) {
  const raw=read(dir+'/events.jsonl');
  assert.equal(digest(raw),record.trace_sha256);
  assert.equal(read(dir+'/answer.txt'),record.answer);
  const items=raw.trim().split('\n').map(JSON.parse);
  assert.equal(items.at(-1).type,'turn.completed');
  return items;
}

const study=[];
for (const context of ['full','compact','followup']) for (const model of ['terra','astra']) {
  if (context==='followup' && model==='terra') continue;
  const arm=context+model;
  const dir=arm+'/blind';
  const data=[1,2,3].map(i=>JSON.parse(read(arm+i+'.json')));
  const runs=data.flatMap(d=>d.runs);
  assert.ok(data.every(d=>d.model===(model==='terra'?'gpt-6.1-terra':'gpt-6.3-astra')));
  const [panel]=analyzeBlind(load('context'),{...data[0],runs},undefined,request,{retainIncomplete:true});
  for (const r of runs) {
    const folder=dir+'/0-'+r.round;
    const items=events(folder,r);
    const {markdown,...receipt}=gate(r.answer);
    assert.deepEqual(receipt,r.receipt);
    assert.deepEqual(receipt,JSON.parse(read(folder+'/receipt.json')));
    if (receipt.accepted) assert.equal(read(folder+'/accepted.md'),markdown);
    const score=panel.scores[r.round-1].computed;
    const interactive=items.some(({type,item})=>{
      if(type!=='item.completed'||item.type!=='command_execution'||item.exit_code!==0||
        !item.command.includes('check-witness.mjs') ||
        !(context==='followup' && item.command.includes('markdown') ||
          /check-witness\.mjs --joint/.test(item.command) && item.command.includes('---REPORT---'))) return false;
      try {
        const result=JSON.parse(item.aggregated_output);
        return result.sha256===digest(r.answer) && result.score===score && result.issues?.length===0;
      } catch { return false; }
    });
    study.push({context,model:data[0].model,...r,score,interactive,usage:items.at(-1).usage});
  }
}
const instructions=JSON.parse(read('docs.json'));
for(const record of instructions.records) {
  const folder='doc-'+record.revision+'-'+record.i;
  const items=events(folder,record);
  assert.equal(digest(instructions.prompt),record.prompt_sha256);
  assert.deepEqual(items.at(-1).usage,record.usage);
  assert.ok(read(folder+'/prompt-input.json').includes('Mandatory Commit and Push'));
}
console.log(JSON.stringify({study,instructions},null,2));
