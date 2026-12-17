// Experimental host delivery. Keep the reviewer's exact report as the source
// of the qualitative review. Never attest a host rewrite as an interactive pass.
import assert from 'node:assert/strict';
import { check,verifyProposal } from '../skills/brooks-test/scripts/check-witness.mjs';
import { strictDelivery } from '../skills/brooks-test/scripts/confirm-delivery.mjs';
import { freezeReplay,prepareDelivery } from '../skills/brooks-test/scripts/joint-gate.mjs';
import { reviewOverlap } from '../skills/brooks-test/scripts/range-plan.mjs';
import { scoreFindings } from '../skills/brooks-health/scripts/score-dashboard.mjs';
import { discover } from './verify166-probes.mjs';

export function render(config,scope,groups,overlap,original,caught) {
  const lines=['# Brooks-Lint Review','','**Mode:** Test Quality Review','**Scope:** '+scope];
  const entries=Object.entries(groups);
  const {score}=scoreFindings(entries.map(()=>({severity:'warning'})),config.preset);
  lines.push('**Health Score:** '+score+'/100','','## Test Suite Map','',
    'Static review of line '+config.first+' over integers '+config.range.join(' through ')+
    '. The '+config.controls.length+' direct controls still pass under each edit.',
    'See the attached original review for T1–T4, T6 and caller context (SHA-256 '+original+').',
    'This provisional score counts each replay group once. The earlier T5 section and score are superseded.',
    '', '## Findings','','### 🟡 Warning','');
  if (caught.length) lines.splice(lines.indexOf('## Findings'),0,
    'Scope limit: '+caught.length+' edits are caught by other supplied tests. Do not generalize these findings or this score to the wider suite.','');
  const numbers=new Map(entries.map(([key],i)=>[key,i+1]));
  for (const [key,tuples] of entries) {
    const assertions=[...new Set(tuples.map(([, , ,[x],expected])=>x+' → '+expected))];
    const effects=new Set(tuples.map(t=>t[4]?'rejected valid':'accepted invalid'));
    lines.push('**T5 Coverage Illusion — Group '+numbers.get(key)+' '+key+' (Warning)**',
      'Symptom: These edits change the decision while passing the scoped assertions. '+
        tuples.map(t=>'`'+JSON.stringify(t)+'`').join(' '),
      'Source: How Google Tests Software — Change coverage',
      'Consequence: The suite can miss '+[...effects].join(' or ')+' inputs on this path.',
      'Remedy: Add direct cases for '+config.ast.params[0]+' with expected results '+assertions.join(', ')+'.','');
  }
  lines.push('## Summary','',overlap.needsReview?
    'Review shared assertions and business obligations before relying on the score.':'No shared corrective input found.');
  for (const {groups:pair,input,complete} of overlap.pairs)
    lines.push('- Input '+input+' detects '+(complete?'all':'some')+' edits across groups '+pair.map(k=>numbers.get(k)).join(' and ')+'.');
  return lines.join('\n');
}

export function reconcile(config,lock,{answer,checks},{checksum=true,additional=[]}={}) {
  const draft=strictDelivery(config,lock)(answer,checks);
  assert.ok(draft.interactive,'exact original review required');
  const {inventory}=check({...config,markdown:answer},{inventory:true});
  assert.ok(inventory.length && inventory.every(row=>{
    const [code,,severity]=JSON.parse(row);
    return code==='T5' && severity==='warning';
  }),'mixed findings need manual review');
  // Reclassify the union. New anchors can move an old multi-path edit.
  const probe=discover(config,{checksum});
  const history={draft:Object.values(draft.groups).flat(),probe:Object.values(probe.groups).flat()};
  const {groups}=check({...config,history});
  const combined={...config,history:groups};
  const gate=prepareDelivery(combined,freezeReplay(combined));
  const overlap=reviewOverlap(config,groups);
  const scope=answer.match(/^\*\*Scope:\*\* +(.+)$/m)[1];
  const caught=[];
  if (additional.length) {
    const wider={...config,controls:[...config.controls,...additional]};
    for (const [id,tuples] of Object.entries(groups)) for (const [index,t] of tuples.entries()) {
      const {status}=verifyProposal(wider,t);
      assert.ok(['survives','caught'].includes(status),status);
      if (status==='caught') caught.push({id,index});
    }
  }
  const markdown=render(config,scope,groups,overlap,draft.sha256,caught);
  const final=gate(markdown);
  assert.ok(final.accepted && !final.proposals.truncated,JSON.stringify(final.issues));
  assert.deepEqual(final.groups,groups);
  const behaviors=new Set(final.proposals.examples.map(e=>{
    assert.equal(e.status,'survives');
    return e.behavior;
  }));
  for (const key of [...probe.vectors.keys(),...draft.proposals.examples.map(e=>e.behavior)])
    assert.ok(behaviors.has(key),'missing evidence in final body');
  return {original:answer,originalHash:draft.sha256,originalScore:draft.score,overlap,caught,final};
}
