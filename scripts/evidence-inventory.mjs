import assert from 'node:assert/strict';
import { digest } from './codex-eval.mjs';
const key=JSON.stringify;
const hash=x=>digest(key(x));
const unique=xs=>[...new Set(xs)].sort();

export function buildInventory(i,observations,{projects,rules,labels,domain,oracle,valid,rejectCaught=false}) {
  const inputs=domain(i), baseline=inputs.map(a=>oracle(i,a));
  const indices=new Map(inputs.map((a,k)=>[key(a),k]));
  assert.equal(indices.size,inputs.length);
  const scope=hash([projects[i],rules[i],labels[i],inputs,baseline,observations]);
  const rows=observations.rows.map(r=>{
    assert.ok(labels[i][r.d] && typeof r.caught==='boolean');
    let previous=-1;
    for(const [k,v] of r.delta) {
      assert.ok(Number.isInteger(k)&&inputs[k]&&k>previous&&key(v)!==key(baseline[k]));
      assert.ok(valid(v,k));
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
    if(rejectCaught && r.caught) return {status:'caught',rejected:true,id:r.id,edit:r.edit,d:r.d};
    const k=indices.get(key(args));
    if(k===undefined) return {status:'outside'};
    const changed=r.delta.has(k)?r.delta.get(k):baseline[k];
    const status=r.caught?'caught':key(y)!==key(baseline[k])?'wrong original':
      key(z)!==key(changed)?'wrong changed':!r.delta.has(k)?'unchanged':'verified';
    return {id:r.id,edit:r.edit,d:r.d,status,original:baseline[k],changed,rejected:status!=='verified'};
  }
  return {scope,labels:labels[i],active:unique(witnesses.map(w=>w.d)),witnesses,verify};
}
