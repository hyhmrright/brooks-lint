import { isDeepStrictEqual as same } from 'node:util';
import { sourceEdits } from '../skills/brooks-test/scripts/source-edits.mjs';
import { check } from '../skills/brooks-test/scripts/check-witness.mjs';

// Reconstruct the frozen candidate inventory from its original tuples.
// Later targeted probes may not be used to assess the earlier drafts.
export function evaluate(r,arm,load) {
  const config=load('controls')[r.index],markdown=r.answer;
  if (arm==='connectors') return check({...config,markdown});
  const history=load(arm==='candidate'?'frozen':'expanded')[r.index];
  const current=check({...config,history});
  if (current.issues.length) throw Error('frozen evidence drift');
  const {source,first,ast,controls:tests}=config;
  const {edits,lines}=sourceEdits(source,first,tests.map(c=>c[0]),ast);
  const rows=Object.entries(history).flatMap(([id,tuples])=>tuples.map(tuple=>{
    const {before,after}=edits.find(e=>same(e.edit,tuple.slice(0,3)));
    return {id,before,after,tuple,controls:tests};
  }));
  return check({lines,rows,markdown});
}
