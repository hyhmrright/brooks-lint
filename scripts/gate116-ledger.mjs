import { digest } from './codex-eval.mjs';
import { load } from './equivalence-panel.mjs';
import { buildInventory } from './evidence-inventory.mjs';
import { adjacentEvidence } from './evidence-score.mjs';
import { compare as compareDirect, summarize as direct } from './gate115-ledger.mjs';
import { projects, rules, labels, domain, oracle } from './gate116-design.mjs';

export const data=load('gate116-data','59fe87fe37982b6f5cd39b52baf7665c0abf40e215272f271d7c09b6c82f08cf');

// Only allow spacing around ordinary operators in the frozen expressions.
// Keep indentation, quoted bytes and contiguous operator runs significant.
// Refuse comments, template strings, escapes and unsupported syntax.
export function tokens(line) {
  if(/[^\x20-\x7e\t]|\d\s+\.|\.\s+\d/.test(line)) return null;
  const parts=line.match(/^[ \t]+|'[^'\\\r\n]*'|"[^"\\\r\n]*"|[A-Za-z_]\w*|\d+(?:\.\d+)?|[!<>=&|+*?-]+|[.,():;{}\[\]]|\S/g);
  if(!parts||parts.some(t=>/^[^'"\w \t!<>=&|+*?.,():;{}\[\]-]/.test(t))||
     parts.some(t=>/^['"]/.test(t)&&t.length<2)) return null;
  return JSON.stringify(parts);
}

export function spaced(plan,rows,tokenize=tokens) {
  function verify(span) {
    const exact=plan.verify(span);
    if(exact.status!=='unknown') return exact;
    const [line,from,to,...rest]=JSON.parse(span);
    const matches=rows.filter(r=>{
      if(r.line!==line||r.original.split(from).length!==2) return false;
      const target=tokenize(r.changed);
      return target&&target===tokenize(r.original.replace(from,()=>to));
    });
    if(matches.length!==1) return exact;
    const [r]=matches;
    return plan.verify(JSON.stringify([line,r.original,r.changed,...rest]));
  }
  return {...plan,scope:digest(JSON.stringify([plan.scope,tokenize===tokens?'spacing-v1':'go-division-v1',rows])),verify};
}

export function inventory(i) {
  const valid=v=>i===0?typeof v==='boolean':i===1?
    Array.isArray(v)&&v.length===2&&Array.isArray(v[0])&&typeof v[1]==='boolean':
    Array.isArray(v)&&v.length===3&&v.every(x=>typeof x==='string'||x===null);
  const plan=buildInventory(i,data[i],{projects,rules,labels,domain,oracle,valid,rejectCaught:true});
  return adjacentEvidence(spaced(plan,data[i].rows));
}

const minus=(a,b)=>a.filter(id=>!b.includes(id));
export function transitions(rounds) {
  return rounds.map(({direct,cumulative},i)=>{
    const prior=rounds[i-1]?.cumulative.classes??[];
    const last=rounds[i-1]?.direct.classes??[];
    return {
      newClasses:minus(direct.classes,prior),
      recovered:minus(direct.classes,last).filter(id=>prior.includes(id)),
      carried:minus(cumulative.classes,direct.classes),
      missing:minus(prior,direct.classes),
      invalidated:minus(prior,cumulative.classes),
    };
  });
}

export function summarize(plan,reports) {
  const result=direct(plan,reports);
  return result&&{...result,history:transitions(result.rounds)};
}

export function compare(plan,baseline,candidate) {
  const gate=compareDirect(plan,baseline,candidate);
  if(!baseline||!candidate) return gate;
  const failures=candidate.history.filter(h=>h.missing.length||h.invalidated.length);
  return {...gate,passed:gate.passed&&!failures.length,retentionFailures:failures.length};
}
