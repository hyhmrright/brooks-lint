import { digest } from './codex-eval.mjs';
import { scoreFindings } from '../skills/brooks-health/scripts/score-dashboard.mjs';
import { retain } from './edit111-ledger.mjs';

// Exploratory only. Grade actual direct evidence, never fill gaps from the
// automatic inventory. Keep incomplete findings visible without publishing
// a settled score for them.
export function evidenceScore(plan,findings,previous) {
  const locations=[], pending=[], rejected=[], spans=[], other=[], current=new Map();
  for(const f of findings) {
    if(f.riskCode!=='T5') {
      other.push(f);
      continue;
    }
    const examples=[...f.symptom.matchAll(/`([^\n`]+)`/g)].map(m=>m[1]).filter(s=>/^\s*\[/.test(s));
    let unresolved=!examples.length || f.severity==='critical';
    for(const span of examples) {
      const claim=plan.verify(span);
      if(claim.status==='verified') {
        if(claim.location) locations.push({...claim.location,span});
        spans.push(span);
        current.set(claim.id,claim.d);
      } else if(claim.rejected) rejected.push({span,...claim});
      else unresolved=true;
    }
    if(unresolved) pending.push(f);
  }
  const state=retain(plan,previous,spans);
  const summarize=entries=>{
    const duties=[...new Set(entries.map(e=>e.d))].sort();
    const classes=[...new Set(entries.map(e=>e.id))].sort();
    const identity=digest(JSON.stringify([plan.scope,duties,classes,
      other.concat(pending).map(f=>JSON.stringify([f.riskCode,f.severity,f.symptom])).sort()]));
    const grades=duties.map(()=>({severity:'warning'}));
    const score=pending.length?null:scoreFindings([...grades,...other]).score;
    return {score,identity,duties,classes};
  };
  return {direct:summarize([...current].map(([id,d])=>({id,d}))),
    cumulative:summarize(state.provenance),state,pending,rejected,locations};
}

export function evidenceRounds(plan,batches) {
  let previous;
  return batches.map(findings=>{
    const {state,...result}=evidenceScore(plan,findings,previous);
    previous=state;
    return result;
  });
}

// Recovery is diagnostic only. A location typo cannot override a known
// rejection, a partial match, an ambiguous location or a failed replay.
export function adjacentEvidence(plan) {
  function verify(span) {
    const result=plan.verify(span);
    if(result.status!=='unknown') return result;
    const [line,...fields]=JSON.parse(span);
    if(!Number.isSafeInteger(line)||line<1) return result;
    const matches=[line-1,line+1].map(actual=>({
      actual,claim:plan.verify(JSON.stringify([actual,...fields])),
    })).filter(x=>x.claim.status!=='unknown');
    if(matches.length!==1||matches[0].claim.status!=='verified') return result;
    const [{actual,claim}]=matches;
    return {...claim,location:{reported:line,actual}};
  }
  return {...plan,scope:digest(JSON.stringify([plan.scope,'adjacent-v1'])),verify};
}
