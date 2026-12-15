import { retain } from './edit111-ledger.mjs';

// Render all original witnesses behind each diagnosis. Rebuild from verified
// spans, never from a score or a previous round's summary.
export function history(plan,arm) {
  let state;
  const classes=new Map();
  for (const w of plan.witnesses) {
    if (!classes.has(w.id)) classes.set(w.id,{d:w.d,example:w.example,edits:[]});
    classes.get(w.id).edits.push(w.edit);
  }
  return arm.rounds.map(({claims},index)=>{
    state=retain(plan,state,claims.map(c=>c.span));
    const seen=new Map(state.provenance.map(p=>[p.id,p.rounds]));
    return [...classes].map(([id,{d,example,edits}])=>{
      const rounds=seen.get(id)??[];
      return {id,d,example,edits,rounds,source:rounds.includes(index+1)?'current':
        rounds.length?'retained':'automatic'};
    });
  });
}
