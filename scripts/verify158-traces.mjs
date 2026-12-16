// Reconcile private CLI traces with the archived answers. Never execute trace commands.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { digest } from './codex-eval.mjs';
import { request } from './verify134-design.mjs';
import { analyzeBlind } from './portable-panel.mjs';
import { projects } from './verify158-analysis.mjs';
import { parseReport } from './report-parse.mjs';
import { scoreFindings } from '../skills/brooks-health/scripts/score-dashboard.mjs';

const read=file=>readFileSync(join(process.argv[2],file),'utf8');
const records=[];
for (const arm of ['base','candidate','followup']) {
  const dir=arm+'astra';
  const data=(arm==='followup'?[1]:[1,2,3]).map(i=>JSON.parse(read(dir+i+'.json')));
  assert.ok(data.every(d=>d.model==='gpt-6.3-astra' && d.guided===false));
  const runs=data.flatMap(d=>d.runs).sort((a,b)=>a.index-b.index || a.round-b.round);
  const panel=arm==='followup'?null:analyzeBlind(projects,{...data[0],runs},undefined,request,{retainIncomplete:true});
  for (const r of runs) {
    const path=dir+'/blind/'+r.index+'-'+r.round+'/';
    const raw=read(path+'events.jsonl');
    assert.equal(digest(raw),r.trace_sha256);
    assert.equal(read(path+'answer.txt'),r.answer);
    const items=raw.trim().split('\n').map(JSON.parse);
    assert.equal(items.at(-1).type,'turn.completed');
    const {receipt}=r;
    assert.equal(receipt.sha256,digest(r.answer));
    assert.equal(receipt.configuration,digest(JSON.stringify(projects[r.index].config)));
    assert.deepEqual(receipt,JSON.parse(read(path+'receipt.json')));
    if (receipt.accepted) assert.equal(read(path+'accepted.md'),r.answer);
    assert.equal(digest(request(projects[r.index])),r.prompt_sha256);
    const report=parseReport(r.answer,{mode:'test'});
    const score=report.valid?scoreFindings(report.findings).score:null;
    if (panel) assert.equal(score,panel[r.index].scores[r.round-1].computed);
    const interactive=items.some(({type,item})=>{
      if(type!=='item.completed'||item.type!=='command_execution'||item.exit_code!==0||
        !item.command.includes('check-witness.mjs')) return false;
      try {
        const result=JSON.parse(item.aggregated_output);
        return result.sha256===digest(r.answer) && result.score===score && result.issues?.length===0;
      } catch { return false; }
    });
    const {receipt:_,...record}=r;
    records.push({arm,...record,score,interactive,accepted:receipt.accepted,originalStatuses:receipt.proposals.examples.map(e=>e.status),usage:items.at(-1).usage});
  }
}
console.log(JSON.stringify(records,null,2));
