// Offline only. Rejected drafts count in both evidence and cost denominators.
import assert from 'node:assert/strict';
import { deliveryGate } from '../skills/brooks-test/scripts/deliver.mjs';
import { verifyProposal } from '../skills/brooks-test/scripts/check-witness.mjs';
import { experiments } from './verify160-panel.mjs';
import { digest } from './codex-eval.mjs';
import { request } from './verify134-design.mjs';

export function summarize(records) {
  const traces=new Set(),results=[];
  for (const {name,arm,index,p,rounds} of experiments()) {
    const rows=records.filter(r=>r.panel===name && r.arm===arm && r.index===index);
    assert.deepEqual(rows.map(r=>r.round),rounds);
    const scores=[],inputs=[],explicit=[],exceptions=[];
    let host=0,tokens=0,uncached=0,valid=0,total=0,accepted=0,interactive=0;
    const {config}=p;
    const gate=deliveryGate(config,{audit:true});
    for (const r of rows) {
      assert.equal(r.commit,p.commit);
      assert.equal(r.prompt,digest(request(p)));
      traces.add(r.trace);
      const receipt=gate(r.answer);
      assert.equal(receipt.accepted,r.accepted);
      assert.equal(Number(r.answer.match(/\*\*Health Score:\*\* (\d+)\/100/)?.[1]),r.score);
      assert.equal(r.hostAccepted,arm!=='refined' && receipt.accepted);
      if (r.hostAccepted) host++;
      if (receipt.accepted) {
        assert.equal(receipt.score,r.score);
        accepted++;
      }
      if (r.interactive) interactive++;
      scores.push(r.score);
      const {input_tokens,output_tokens,cached_input_tokens}=r.usage;
      assert.ok(input_tokens>0 && output_tokens>0 && cached_input_tokens<=input_tokens);
      tokens+=input_tokens+output_tokens;
      uncached+=input_tokens+output_tokens-cached_input_tokens;
      const covered=new Set(),shown=new Set();
      const spans=[...r.answer.matchAll(/`(\s*\[\s*\d+\s*,\s*"[^\n`]*)`/g)];
      assert.ok(!receipt.proposals.truncated);
      assert.equal(receipt.proposals.examples.length,spans.length);
      for (const [i,{status}] of receipt.proposals.examples.entries()) {
        total++;
        if (status!=='survives') { exceptions.push([r.round,status]); continue; }
        valid++;
        const tuple=JSON.parse(spans[i][1]);
        // A displayed witness can establish only one point. Replay its
        // substitution on every legal row to measure additional effects.
        for (const [j,args] of config.domain.entries()) {
          if (JSON.stringify(args)===JSON.stringify(tuple[3])) shown.add(j);
          const probe=[...tuple.slice(0,3),args,...tuple.slice(4)];
          const {outputs:[before,after]}=verifyProposal(config,probe);
          if (before!==after) covered.add(j);
        }
      }
      inputs.push([...covered].sort().join(','));
      explicit.push([...shown].sort().join(','));
    }
    results.push({name,arm,index,scores,host,accepted,interactive,valid,total,inputs,explicit,tokens,uncached,exceptions});
  }
  assert.equal(traces.size,records.length);
  assert.equal(records.length,results.reduce((n,r)=>n+r.scores.length,0));
  return results;
}
