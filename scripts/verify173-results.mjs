import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { digest } from './codex-eval.mjs';
import { observed } from './verify162-run.mjs';
import { verifyProposal } from '../skills/brooks-test/scripts/check-witness.mjs';
import { strictDelivery } from '../skills/brooks-test/scripts/confirm-delivery.mjs';
import { prepareDelivery } from '../skills/brooks-test/scripts/joint-gate.mjs';
import * as blind from './verify173-panel.mjs';
import { development,retry } from './verify173-anchors.mjs';

const suites=[
  [blind,'manifest.json','83fd162a3ef592c93c46466b93bcd9d3681929efd014a31e9aa1e18273618793'],
  [development,'development.json','eee5b7c20ff4a5016831dced133700da0c95b9390b3fed6faf9cf71a9c1be211'],
  [retry,'retry.json','1cd32b04e99a1c5a92ac4696a47183c7be01ab17ad521aeca1634e8923e1aa69']
];

export function collect(root,[{arms,panel,prompt},file,pin],{keepFailures=false}={}) {
  const manifest=readFileSync(join(root,file),'utf8');
  assert.equal(digest(manifest),pin);
  const records=[];
  for (const arm of arms) for (const [i,p] of panel(arm).entries()) for (const round of [1,2,3]) {
    const read=name=>readFileSync(join(root,arm,i+'-'+round,name),'utf8');
    assert.equal(JSON.parse(read('prompt-input.json')).at(-1).content.at(-1).text,prompt(p,arm));
    const raw=read('events.jsonl');
    const events=raw.trim().split('\n').map(JSON.parse);
    if(keepFailures && events.at(-1).type==='turn.failed'){
      assert.ok(!events.some(e=>e.type==='turn.completed'));
      records.push({arm,i,round,trace:digest(raw),failure:events.at(-1).error.message});
      continue;
    }
    assert.equal(events.at(-1).type,'turn.completed');
    assert.equal(events.filter(e=>e.type==='turn.completed').length,1);
    const finals=events.filter(e=>e.type==='item.completed' && e.item.phase==='final_answer');
    assert.ok(finals.length,'missing final answer');
    const answer=finals.at(-1).item.text.trim();
    assert.equal(read('answer.txt'),answer);
    const checks=finals.length===1?observed(events,answer):[];
    const calls=events.filter(e=>e.type==='item.completed' && e.item.type==='command_execution');
    records.push({arm,i,round,trace:digest(raw),usage:events.at(-1).usage,calls:calls.length,
      joint:calls.filter(e=>e.item.command.includes('--joint')).length,finals:finals.length,answer,checks});
  }
  return {manifest:JSON.parse(manifest),records};
}

// Independent scope challenge from region_test.go:132-151. Skip the
// MaxInt64 case, which is outside the calculator's safe integer range.
export function widerLoki(config) {
  const spans=[[-1,10,200],[8,-1,200],[108,200,200],[308,1,200]];
  return {...config,controls:[...config.controls,...spans.map(args=>[args,false])]};
}

export function replay({manifest,records},[{arms,panel,prompt,projects=blind.projects},,pin],{keepFailures=false}={}) {
  assert.equal(digest(JSON.stringify(manifest,null,2)),pin);
  const rows=[];
  const size=projects.length*3*arms.length;
  assert.equal(records.length,size);
  for (const [a,arm] of arms.entries()) for (const [i,p] of panel(arm).entries()) {
    const {lock,prompt:hash,repo,commit,files}=manifest[a][i];
    assert.deepEqual([repo,commit,files],[p.repo,p.commit,p.files]);
    assert.equal(digest(prompt(p,arm)),hash);
    const gate=prepareDelivery(p.config,lock);
    const strict=strictDelivery(p.config,lock);
    const {vectors}=blind.inventory(projects[i].config);
    const wider=p.repo==='grafana/loki'?widerLoki(p.config):null;
    for (const round of [1,2,3]) {
      const r=records[rows.length];
      assert.deepEqual([r.arm,r.i,r.round],[arm,i,round]);
      if(keepFailures && r.failure){
        rows.push({arm,i,round,strict:false,failure:r.failure,score:null,tokens:null,uncached:null});
        continue;
      }
      assert.ok(r.finals===1 || !r.checks.length);
      const {examples,truncated}=gate(r.answer).proposals;
      assert.ok(!truncated);
      const invalid=examples.filter(e=>e.status!=='survives').length;
      const receipt=strict(r.answer,r.checks);
      const body=new Set(examples.map(e=>e.behavior));
      // Distinct edits can agree on the small domain but diverge on new controls.
      // Replay the actual submitted edits, not a representative from the inventory.
      const caught=new Set();
      if (wider && receipt.interactive) for (const t of Object.values(receipt.groups).flat()) {
        if (verifyProposal(wider,t).status==='caught')
          caught.add(verifyProposal(p.config,t,{fingerprint:true}).behavior);
      }
      const raw=[...vectors.keys()].filter(key=>body.has(key)).length;
      const {input_tokens:input,output_tokens:output,cached_input_tokens:cached}=r.usage;
      assert.ok([input,output,cached].every(n=>Number.isSafeInteger(n)&&n>=0) && cached<=input);
      const passed=receipt.interactive && !invalid && r.finals===1;
      rows.push({arm,i,round,strict:receipt.interactive,recovered:receipt.recovered,
        score:receipt.score??null,invalid,raw,delivered:passed?raw:0,total:vectors.size,
        widerCaught:caught.size,calls:r.calls,joint:r.joint,tokens:input+output,uncached:input+output-cached});
    }
  }
  return rows;
}

export function results(data) {
  assert.equal(data.length,suites.length);
  const traces=data.flatMap(batch=>batch.records.map(r=>r.trace));
  assert.equal(new Set(traces).size,traces.length);
  return suites.flatMap((suite,i)=>replay(data[i],suite));
}

export function totals(rows) {
  return [...new Set(rows.map(r=>r.arm))].map(arm=>{
    const batch=rows.filter(r=>r.arm===arm);
    const sum=k=>batch.reduce((s,r)=>s+Number(r[k]),0);
    const keys=['strict','recovered','invalid','raw','delivered','total','widerCaught','calls','joint','tokens','uncached'];
    return {arm,...Object.fromEntries(keys.map(k=>[k,sum(k)]))};
  });
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const root=process.argv[2];
  const data=root?suites.map(suite=>collect(root,suite)):JSON.parse(readFileSync(new URL('../evals/codex/verify173.json',import.meta.url)));
  const rows=results(data);
  if (root) console.log(JSON.stringify(data,null,2));
  else { console.table(rows); console.table(totals(rows)); }
}
