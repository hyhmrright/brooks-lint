import test from 'node:test';
import assert from 'node:assert/strict';
import { strictDelivery } from '../skills/brooks-test/scripts/confirm-delivery.mjs';
import { freezeReplay,prepareDelivery } from '../skills/brooks-test/scripts/joint-gate.mjs';
import { panel } from './verify162-panel.mjs';
import { observed } from './verify162-run.mjs';

test('strict delivery retries only changed text with matching source groups and score',()=>{
  const {config}=panel[4];
  const lock=freezeReplay(config);
  const gate=strictDelivery(config,lock);
  const text=['**Mode:** Test Quality Review','**Scope:** decimal','**Health Score:** 100/100',
    '## Findings','No findings.','## Summary','All three results asserted.'].join('\n');
  const {sha256,score,groups}=prepareDelivery(config,lock)(text);
  const check={sha256,score,groups,issues:[]};
  assert.equal(gate(text,[check]).interactive,true);
  const changed=text.replace('## Findings','\n## Findings');
  const result=gate(changed,[check]);
  assert.equal(result.markdown,changed);
  assert.equal(result.interactive,false);
  assert.equal(result.recovered,true);
  for (const checks of [[],[{...check,groups:{extra:[]}}],[{...check,score:95}],
    [{...check,issues:['bad']}],[{...check,sha256:'missing'}]]) {
    const rejected=gate(text,checks);
    assert.equal(rejected.accepted,false);
    assert.equal(rejected.markdown,undefined);
  }
  assert.equal(gate(text.replace('100/100','95/100'),[check]).markdown,undefined);
});

test('trace extraction ignores failed commands, prose and receipts after the answer',()=>{
  const item=i=>({type:'item.completed',item:i});
  const cmd={type:'command_execution',command:`/bin/zsh -lc "printf '%s' '{}' | node .agents/skills/brooks-test/scripts/check-witness.mjs"`,
    exit_code:0,aggregated_output:JSON.stringify({sha256:'a'.repeat(64),groups:{},score:100,issues:[]})};
  const end=item({type:'agent_message',phase:'final_answer',text:'done'});
  assert.deepEqual(observed([item({...cmd,exit_code:1}),item({...cmd,command:'echo node check-witness.mjs'}),
    item({...cmd,command:cmd.command.replace('.agents/skills','untrusted')}),
    item({...cmd,aggregated_output:'broken'}),end,item(cmd)],'done'),[]);
  assert.equal(observed([item(cmd),end],'done').length,1);
  assert.throws(()=>observed([end],'edited'));
});

test('batch regrouping keeps a new endpoint example with the fallback and rejects caught edits',async()=>{
  const {check}=await import('../skills/brooks-test/scripts/check-witness.mjs');
  const {config}=panel[2];
  const endpoint=[10,'min {','min || value == max {',[1,0,1],1,0];
  const caught=[13,'value','max',[0.25,0,1],0.25,1];
  const {groups,retention}=check({...config,history:{extra:[endpoint,caught]}});
  assert.deepEqual(retention.map(r=>r.status),['review grouping','caught']);
  assert.deepEqual(groups['paths:FF'].at(-1),endpoint);
  assert.equal(Object.keys(groups).length,1);
});

test('a positive coordinate can expose equality even away from the last valid cell',async()=>{
  const {verifyProposal}=await import('../skills/brooks-test/scripts/check-witness.mjs');
  const {config}=panel[0];
  for (const [axis,args] of [['row',[1,0,3,2]],['col',[0,1,2,3]]]) {
    const probe=[30,'0 <= '+axis,'0 == '+axis,args,true,false];
    assert.equal(verifyProposal(config,probe).status,'survives');
    assert.notEqual(verifyProposal(config,[...probe.slice(0,3),[0,0,5,5],true,false]).status,'survives');
  }
});

test('original-file runs keep rejected answers and detect losses hidden by stable totals',async()=>{
  const {load}=await import('./equivalence-panel.mjs');
  const {compare,summarize}=await import('./verify162-results.mjs');
  const data=load('verify162','55d372c954668ee56c884610c86741c537e9b4521b6a2794b14133255d854e42');
  const rows=summarize(data);
  const result=compare(rows);
  for (const [arm,strict,spread,losses,tokens,uncached] of [
    ['base',14,15,0,3048174,334173],
    ['candidate',14,10,6,3183386,346254],
    ['followup',15,0,2,3213748,335734],
    ['batch',15,0,4,3105109,346862]
  ]) {
    const batch=result.filter(r=>r.arm===arm);
    const sum=k=>batch.reduce((n,r)=>n+r[k],0);
    assert.deepEqual(['strict','recovered','invalid','retained','reference','pairedLosses','tokens','uncached'].map(sum),
      [strict,0,0,24,24,losses,tokens,uncached]);
    assert.equal(Math.max(...batch.map(r=>r.spread)),spread);
    assert.equal(batch[4].scores,'100/100/100');
    assert.equal(batch[4].examples,0);
    if (strict===15) {
      assert.ok(batch.every(r=>r.diagnosis===1));
      assert.ok(batch.some(r=>r.evidence>1));
    }
  }
});
