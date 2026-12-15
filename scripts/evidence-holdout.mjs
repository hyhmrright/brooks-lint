import assert from 'node:assert/strict';
import { evidenceScore } from './evidence-score.mjs';
import { retain } from './edit111-ledger.mjs';

// A prior state is an audit record. Never silently drop stale spans or
// relabel an old discovery under a different verifier.
export function recheck(plan, previous, findings) {
  assert.equal(previous.scope, plan.scope, 'Evidence scope changed');
  const rebuilt = previous.history.reduce((state, batch) => retain(plan, state, batch), undefined);
  assert.deepEqual(rebuilt, previous, 'Evidence history or class identity changed');
  const {direct, cumulative, state, pending, rejected} = evidenceScore(plan, findings, rebuilt);
  const prior = rebuilt.provenance.map(p => p.id);
  const retained = prior.filter(id => !direct.classes.includes(id));
  assert.ok(prior.every(id => cumulative.classes.includes(id)));
  return {direct, cumulative, retained, state, pending, rejected};
}

export function holdouts(plan, batches) {
  assert.ok(batches.length >= 2);
  return batches.map((findings, index) => {
    const training = batches.map((_,i) => i).filter(i => i !== index);
    let previous;
    for (const i of training) previous = evidenceScore(plan,batches[i],previous).state;
    const {direct,cumulative,retained,state,pending,rejected} = recheck(plan,previous,findings);
    const order = [...training,index].map(i => i+1);
    const provenance = state.provenance.map(p => ({
      ...p, rounds:p.rounds.map(r => order[r-1]).sort((a,b) => a-b),
    }));
    return {heldOut:index+1, direct, cumulative, retained, provenance,
      pending:pending.length, rejected:rejected.length};
  });
}
