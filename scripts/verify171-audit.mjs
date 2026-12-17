// Experimental sidecar. The strict report and its scoring inputs stay immutable.
import assert from 'node:assert/strict';
import { discover } from './verify166-probes.mjs';
import { isolate } from './verify170-isolate.mjs';
import { strictDelivery } from '../skills/brooks-test/scripts/confirm-delivery.mjs';
import { verifyProposal } from '../skills/brooks-test/scripts/check-witness.mjs';

function* edges({source,range:[lo,hi],controls,ast}) {
  const py=ast.language==='python';
  const or=py?' or ':' || ',and=py?' and ':' && ';
  const sites=[...source.matchAll(/\b(\w+) % (\d+) (===?) 0\b/g)];
  for (const [predicate,x,raw,eq] of sites) {
    const d=Number(raw);
    if (sites.length>1) {
      yield [predicate,'('+predicate+or+x+' % '+d+' '+eq+' '+(d-1)+')'];
      for (const edge of [lo,hi])
        yield [predicate,'('+predicate+or+x+' '+eq+' '+edge+')'];
      if (lo>2 && lo%2===0)
        yield [predicate,'('+predicate+or+x+' % '+lo/2+' '+eq+' 0)'];
      continue;
    }
    const valid=controls.flatMap(([[n],ok])=>ok?[n]:[]);
    const last=Math.max(...valid);
    const limit=Math.max(...controls.map(([[n]])=>n));
    if (!Number.isSafeInteger(limit) || !valid.length) continue;
    const half=Math.floor(d/2);
    yield [predicate,x+' % '+d+' <= '+half];
    for (const n of [half,hi,hi-1]) if (n>=lo && n<=hi)
      yield [predicate,predicate+or+x+' '+eq+' '+n];
    const decade=Math.floor(hi/100)*100;
    for (const n of [decade,last+1,limit+1]) if (n>lo && n<=hi)
      yield [predicate,predicate+and+x+' < '+n];
    if (limit<hi) yield [predicate,predicate+or+x+' > '+(limit+1)];
    for (const n of [limit+2,hi-1]) if (n>1 && n<=hi)
      yield [predicate,'('+x+' % '+n+') % '+d+' '+eq+' 0'];
  }
}

export function audit(config,lock,{answer,checks},obligation,extra) {
  const report=strictDelivery(config,lock)(answer,checks);
  assert.ok(report.interactive,'strict review required');
  const {history,...base}=config;
  const {vectors}=discover(base,{checksum:true,extra:extra?[...edges(base),...extra(base)]:edges(base)});
  const submitted=Object.values(report.groups).flat();
  const seen=new Set(submitted.map(t=>verifyProposal(base,t,{fingerprint:true}).behavior));
  const supplement=[...vectors].filter(([key])=>!seen.has(key)).map(([,t])=>t);
  const groups={submitted,supplement};
  const {audit:labels}=isolate(base,groups,obligation);
  return {groups,labels,behaviors:new Set([...seen,...vectors.keys()])};
}
