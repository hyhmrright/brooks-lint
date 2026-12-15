import assert from 'node:assert/strict';
import { digest } from './codex-eval.mjs';
import { load } from './equivalence-panel.mjs';
import { assess } from './edit111-ledger.mjs';
import { collisions } from './verified-text-panel.mjs';
import { projects, labels, inputs, expected, rules } from './typed112-design.mjs';

export const data = load('typed112-data','38d126bacb1bfe9715e32e58a391312a98d8e705abfaf26300216d3eae05dbec');
const unique = xs => [...new Set(xs)].sort();
const key = JSON.stringify;
const hash = x => digest(key(x));
const minus = (a,b) => a.filter(x=>!b.includes(x));

export function inventory(i, observations=data[i]) {
  const domain = inputs(i), baseline = domain.map(a=>expected(i,a));
  const indices = new Map(domain.map((a,k)=>[key(a),k]));
  const scope = hash([projects[i],rules[i],labels[i],domain,baseline,observations]);
  const rows = observations.rows.map(r=>{
    assert.ok(labels[i][r.d] && typeof r.caught === 'boolean');
    const delta = new Map(r.delta);
    assert.equal(delta.size,r.delta.length);
    let previous = -1;
    for (const [k,v] of delta) {
      assert.ok(Number.isInteger(k) && domain[k] && k>previous && Number.isSafeInteger(v) && v!==baseline[k]);
      previous=k;
    }
    return {...r,delta,edit:hash([scope,r.line,r.changed]),id:hash([scope,r.d,r.delta])};
  });
  assert.equal(new Set(rows.map(r=>r.edit)).size,rows.length);
  const survivors = rows.filter(r=>!r.caught && r.delta.size);
  const active = unique(survivors.map(r=>r.d));
  const witnesses = survivors.map(r=>{
    const [k,v] = r.delta.entries().next().value;
    return {id:r.id,edit:r.edit,d:r.d,example:[r.line,r.original,r.changed,domain[k],baseline[k],v]};
  });
  function verify(span) {
    let tuple;
    try { tuple=JSON.parse(span); } catch { return {status:'invalid'}; }
    if (!Array.isArray(tuple) || tuple.length!==6) return {status:'invalid'};
    const [line,from,to,args,y,z] = tuple;
    if (typeof from!=='string' || !from || typeof to!=='string' || /[\n\r]/.test(from+to)) return {status:'invalid'};
    const r = rows.find(r=>r.line===line && r.original.includes(from) &&
      r.original.indexOf(from)===r.original.lastIndexOf(from) && r.original.replace(from,()=>to)===r.changed);
    if (!r) return {status:'unknown'};
    const k = indices.get(key(args));
    if (k===undefined) return {status:'outside'};
    const changed = r.delta.get(k) ?? baseline[k];
    const status = r.caught ? 'caught' : baseline[k]!==y ? 'wrong original' :
      changed!==z ? 'wrong changed' : y===z ? 'unchanged' : 'verified';
    return {status,rejected:status!=='verified',id:r.id,edit:r.edit,d:r.d,original:baseline[k],changed};
  }
  return {scope,active,labels:labels[i],witnesses,verify};
}

export function evaluate(plan,batches) {
  // The inherited ledger re-verifies all spans. Its edit keys here identify
  // observed behavior classes. Preserve exact patches for separate reporting.
  const a = assess(plan,batches);
  const direct = a.rounds.map(r=>({identities:r.hits}));
  const exact = unique(a.rounds.flatMap(r=>r.claims.filter(c=>c.status==='verified').map(c=>c.edit)));
  const scores = a.rounds.map(r=>r.adjusted);
  return {...a,exact,classes:a.edits,stableClasses:a.stableEdits,
    sameClasses:direct.every(r=>key(r)===key(direct[0])),
    classCollisions:collisions(direct,scores),rawClassCollisions:collisions(direct,a.rounds.map(r=>r.raw))};
}

export function compare(plan,blind,assisted,errors) {
  const losses = Object.fromEntries(['union','stable','classes','stableClasses','exact'].map(k=>[k,minus(blind[k],assisted[k])]));
  const absent = minus(plan.active,assisted.union);
  const clean = a=>a.same && a.sameClasses && a.spread<=5 && !a.rejected &&
    a.rounds.every(r=>!r.pending) && (!plan.active.length || a.verified>0);
  return {losses,absent,accepted:!errors && !absent.length &&
    ['union','stable','classes','stableClasses'].every(k=>!losses[k].length) && clean(blind) && clean(assisted)};
}
