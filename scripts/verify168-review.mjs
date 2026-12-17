// Experimental only. The caller inventories all relevant direct assertions
// in the supplied files before freezing the wider configuration.
import assert from 'node:assert/strict';
import { check,verifyProposal } from '../skills/brooks-test/scripts/check-witness.mjs';
import { freezeReplay,prepareDelivery } from '../skills/brooks-test/scripts/joint-gate.mjs';
import { reviewOverlap } from '../skills/brooks-test/scripts/range-plan.mjs';
import { discover } from './verify166-probes.mjs';
import { reconcile,render } from './verify167-joint.mjs';

// Require an edit isolated to one declared obligation across the entire
// domain. Keep mixed edits as evidence without inventing another charge.
export function adjudicate(config,groups,obligation) {
  const [lo,hi]=config.range;
  const controls=Array.from({length:hi-lo+1},(_,i)=>[[lo+i],false]);
  const isolated=new Map(),mixed=[];
  for (const [id,tuples] of Object.entries(groups)) for (const [index,t] of tuples.entries()) {
    const {checks}=verifyProposal({...config,controls},t);
    const witnesses=new Map();
    for (const [i,[[before],[after]]] of checks.entries()) {
      if (before===after) continue;
      assert.equal(typeof before,'boolean');
      assert.equal(typeof after,'boolean');
      const label=obligation(lo+i,before);
      assert.ok(typeof label==='string' && label.trim());
      if (!witnesses.has(label)) witnesses.set(label,lo+i);
    }
    assert.ok(witnesses.size);
    const evidence={id,index,witnesses:Object.fromEntries(witnesses)};
    if (witnesses.size>1) mixed.push(evidence);
    else {
      const [label]=witnesses.keys();
      if (!isolated.has(label)) isolated.set(label,[]);
      isolated.get(label).push(evidence);
    }
  }
  const unresolved=[...new Set(mixed.flatMap(e=>Object.keys(e.witnesses)))]
    .filter(label=>!isolated.has(label));
  return {isolated:Object.fromEntries(isolated),mixed,unresolved};
}

export const decision=(_,expected)=>expected?'accept valid':'reject invalid';

export function review(panel,lock,record,wideLock,obligation=decision) {
  const {config,additional=[],coverage}=panel;
  assert.ok(coverage?.trim());
  const wide={...config,controls:[...config.controls,...additional]};
  assert.deepEqual(freezeReplay(wide),wideLock);
  const narrow=reconcile(config,lock,record);
  const removed=[],retained=[];
  for (const t of Object.values(narrow.final.groups).flat()) {
    const {status}=verifyProposal(wide,t);
    assert.ok(['caught','survives'].includes(status),status);
    (status==='caught'?removed:retained).push(t);
  }
  const extra=discover(wide,{checksum:true});
  const history={};
  if (retained.length) history.retained=retained;
  if (extra.vectors.size) history.extra=[...extra.vectors.values()];
  const {groups}=check({...wide,history});
  const tuples=Object.values(groups).flat();
  for (const t of [...retained,...extra.vectors.values()]) assert.ok(tuples.some(u=>JSON.stringify(t)===JSON.stringify(u)));
  const audit={original:narrow.original,originalHash:narrow.originalHash,removed,wideLock};
  if (!tuples.length) return {...audit,final:null,hold:'No surviving evidence. Check completeness manually.'};
  const charges=adjudicate(wide,groups,obligation);
  const overlap=reviewOverlap(wide,groups);
  const replay={...wide,history:groups};
  const markdown=render(wide,coverage,groups,overlap,narrow.originalHash,[])
    +'\n\nIndependent obligations with isolated edits (experimental only): '+
      (Object.keys(charges.isolated).join(', ')||'none')+'. Mixed edits: '+charges.mixed.length+
      '. Pending adjudication: '+(charges.unresolved.join(', ')||'none')+'.';
  const final=prepareDelivery(replay,freezeReplay(replay))(markdown);
  assert.ok(final.accepted && !final.proposals.truncated,JSON.stringify(final.issues));
  assert.deepEqual(final.groups,groups);
  assert.ok(final.proposals.examples.every(e=>e.status==='survives'));
  return {...audit,charges,final};
}
