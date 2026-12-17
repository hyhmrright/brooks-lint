// Diagnostic only. A mixed edit may motivate a search but cannot serve
// as independent proof of either acceptance or rejection coverage.
import assert from 'node:assert/strict';
import { verifyProposal } from '../skills/brooks-test/scripts/check-witness.mjs';
import { adjudicate,decision } from './verify168-review.mjs';

function* alternatives({source,ast,range:[lo,hi]}) {
  const m=source.match(/^\s*return (\(?([a-zA-Z_]\w*) % (\d+)\)? (===?) 0);?$/);
  if (!m) return;
  const [,predicate,x,raw,eq]=m;
  const python=ast.language==='python',d=Number(raw);
  // Decimal width and binary truncation boundaries.
  for (const radix of [10,2]) for (let cap=radix;cap<=hi;cap*=radix)
    if (cap>lo) yield [predicate,predicate+(python?' and ':' && ')+x+' < '+cap];
  // Alternate period and adjacent residue on either half of a double cycle.
  if (d>1 && d<=1e6) {
    yield [predicate,x+' % '+2*d+' !'+eq.slice(1)+' 1'];
    for (const r of [1,d+1]) yield [predicate,predicate+(python?' or ':' || ')+x+' % '+2*d+' '+eq+' '+r];
  }
}

export function isolate(config,groups,obligation=decision) {
  const {first,range:[lo,hi]}=config;
  assert.ok(Number.isSafeInteger(lo) && Number.isSafeInteger(hi) && lo>=0 && hi>=lo && hi-lo<512);
  for (const t of Object.values(groups).flat()) assert.equal(verifyProposal(config,t).status,'survives');
  const initial=adjudicate(config,groups,obligation);
  const proofs=[];
  let audit=initial;
  if (initial.unresolved.length) {
    assert.ok(!Object.hasOwn(groups,'proofs'));
    const controls=Array.from({length:hi-lo+1},(_,i)=>[[lo+i],false]);
    for (const [from,to] of alternatives(config)) {
      const edit=[first,from,to];
      const trial=[...edit,[lo],false,true];
      const {checks}=verifyProposal({...config,controls},trial);
      const i=checks.findIndex(([[a],[b]])=>a!==b);
      if (i<0) continue;
      const tuple=[...edit,[lo+i],...checks[i].map(([v])=>v)];
      if (verifyProposal(config,tuple).status!=='survives') continue;
      const next=adjudicate(config,{...groups,proofs:[...proofs,tuple]},obligation);
      if (next.unresolved.length>=audit.unresolved.length) continue;
      proofs.push(tuple);
      audit=next;
      if (!audit.unresolved.length) break;
    }
  }
  return {initial,proofs,audit};
}
