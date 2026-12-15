import assert from 'node:assert/strict';
import { digest } from './codex-eval.mjs';
import { load } from './equivalence-panel.mjs';
import { evaluate } from './typed112-ledger.mjs';
import { history } from './typed112-history.mjs';
import { collisions } from './verified-text-panel.mjs';
import { scoreTestReport } from './score-test-report.mjs';
import { parseReport } from './report-parse.mjs';
import { projects, labels, domain, oracle, rules } from './poly114-design.mjs';

export const data=load('poly114-data','d90dcbfa1e60f9a06843c3584d2f11875b8584707478405c3791983e0035d91f');
const key=JSON.stringify;
const hash=x=>digest(key(x));
const unique=xs=>[...new Set(xs)].sort();
const minus=(a,b)=>a.filter(x=>!b.includes(x));

export function inventory(i,observations=data[i]) {
  const inputs=domain(i), baseline=inputs.map(a=>oracle(i,a));
  const indices=new Map(inputs.map((a,k)=>[key(a),k]));
  assert.equal(indices.size,inputs.length);
  const scope=hash([projects[i],rules[i],labels[i],inputs,baseline,observations]);
  const rows=observations.rows.map(r=>{
    assert.ok(labels[i][r.d] && typeof r.caught==='boolean');
    let previous=-1;
    for(const [k,v] of r.delta) {
      assert.ok(Number.isInteger(k)&&inputs[k]&&k>previous&&key(v)!==key(baseline[k]));
      assert.ok(i===0 ? typeof v==='boolean' : i===1 ? Number.isInteger(v)||v==='ValueError' :
        Array.isArray(v)&&v.length===inputs[k][0].length&&v.every(x=>x===null||Number.isInteger(x)));
      previous=k;
    }
    return {...r,id:hash([scope,r.d,r.type,r.delta]),edit:hash([scope,r.line,r.changed]),delta:new Map(r.delta)};
  });
  assert.equal(unique(rows.map(r=>r.edit)).length,rows.length);
  const witnesses=rows.filter(r=>!r.caught&&r.delta.size).map(r=>{
    const [k,y]=r.delta.entries().next().value;
    return {d:r.d,id:r.id,edit:r.edit,example:[r.line,r.original,r.changed,inputs[k],baseline[k],y]};
  });
  function verify(span) {
    let tuple;
    try {tuple=JSON.parse(span);} catch {return {status:'invalid'};}
    if(!Array.isArray(tuple)||tuple.length!==6) return {status:'invalid'};
    const [line,from,to,args,y,z]=tuple;
    if(typeof from!=='string'||!from||typeof to!=='string'||/[\r\n]/.test(from+to)) return {status:'invalid'};
    const r=rows.find(r=>r.line===line&&r.original.includes(from)&&
      r.original.indexOf(from)===r.original.lastIndexOf(from)&&r.original.replace(from,()=>to)===r.changed);
    if(!r) return {status:'unknown'};
    const k=indices.get(key(args));
    if(k===undefined) return {status:'outside'};
    const changed=r.delta.has(k)?r.delta.get(k):baseline[k];
    const status=r.caught?'caught':key(y)!==key(baseline[k])?'wrong original':
      key(z)!==key(changed)?'wrong changed':!r.delta.has(k)?'unchanged':'verified';
    return {id:r.id,edit:r.edit,d:r.d,status,original:baseline[k],changed,rejected:status!=='verified'};
  }
  return {scope,labels:labels[i],active:unique(witnesses.map(w=>w.d)),witnesses,verify};
}

export function analyze(plan,reports) {
  const scores=reports.map(text=>scoreTestReport(text));
  const batches=scores.map(s=>parseReport(s.report,{mode:'test'}).findings);
  const arm=evaluate(plan,batches);
  const trail=history(plan,arm);
  const identities=arm.rounds.map((r,j)=>{
    assert.equal(r.raw,scores[j].score);
    return {identities:[...r.identities,...r.hits].sort()};
  });
  const computed=scores.map(s=>s.score);
  const spread=xs=>Math.max(...xs)-Math.min(...xs);
  return {...arm,trail,corrections:scores.map(s=>[s.reported,s.score]),
    reportedSpread:spread(scores.map(s=>s.reported)),computedSpread:spread(computed),
    computedCollisions:collisions(identities,computed),
    complete:trail.every(batch=>batch.every(w=>w.source==='current')),
    unresolved:arm.total-arm.verified-arm.rejected};
}

export function compare(plan,blind,guided) {
  const losses=Object.fromEntries(['union','stable','classes','stableClasses','exact'].map(k=>[k,minus(blind[k],guided[k])]));
  const passed=guided.complete && guided.same && guided.sameClasses && !guided.unresolved &&
    !guided.rounds.some(r=>r.pending) && guided.rejected===0 && guided.rejected<=blind.rejected &&
    guided.computedSpread<=5 && guided.spread<=5 && !guided.computedCollisions.length &&
    Object.values(losses).every(xs=>!xs.length) && plan.active.length>0;
  return {losses,passed};
}
