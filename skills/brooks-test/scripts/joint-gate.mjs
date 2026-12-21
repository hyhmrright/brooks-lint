// Trusted host API. Load from the same immutable skill tree as the reviewer.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { check, verifyProposal } from './check-witness.mjs';
import { deliveryGate } from './deliver.mjs';

const digest=value=>createHash('sha256').update(value).digest('hex');
const files=['joint-gate','compact-report','path-screen','history-screen',
  'deliver','check-witness','source-edits','decision-ast',
  'compound-edits','numeric-edits','../../brooks-health/scripts/score-dashboard'];
const engine=digest(JSON.stringify([
  digest(readFileSync(new URL('../../_shared/source-coverage.md',import.meta.url))),
  ...files.map(file=>[file,digest(readFileSync(new URL(file+'.mjs',import.meta.url)))])]));

export function freezeReplay(config) {
  const configuration=digest(JSON.stringify(config));
  if (!config.ast || !config.source || Object.hasOwn(config,'markdown'))
    throw Error('expected typed source without a draft');
  const {issues,lost}=check(config);
  if (issues.length || lost.length) throw Error('resolve replay issues and lost groups before collection');
  return {engine,configuration};
}

// Use parsed group IDs and severity, independent of title, order and example
// spelling. Compare evidence separately so additional edits remain visible.
export function prepareDelivery(config,lock) {
  const snapshot=JSON.parse(JSON.stringify(config));
  const pinned=freezeReplay(snapshot);
  if (lock?.engine!==engine || lock.configuration!==pinned.configuration)
    throw Error('calculator or configuration differs from frozen replay');
  const gate=deliveryGate(snapshot,{audit:true});
  return markdown=>{
    const receipt={...gate(markdown),engine};
    if (!receipt.accepted) return receipt;
    const {inventory}=check({...snapshot,markdown},{inventory:true});
    const groups=Object.entries(receipt.groups).sort(([a],[b])=>a.localeCompare(b))
      .map(([id,tuples])=>[id,[...new Set(tuples.map(t=>
        verifyProposal(snapshot,t,{fingerprint:true}).behavior))].sort()]);
    return {...receipt,diagnosis:digest(JSON.stringify(inventory)),
      evidence:digest(JSON.stringify(groups))};
  };
}
