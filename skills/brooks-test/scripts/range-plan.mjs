// Experimental audit only. Do not feed these counts to the scorer.
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { check,verifyProposal } from './check-witness.mjs';

// Exact minimum number of additional direct assertions for small panels.
// Each bit represents a failure set already hit. A state reached by a
// shorter sequence dominates all longer sequences with the same mask.
function minimumCover(sets) {
  if (sets.length>12) return null;
  const masks=new Map();
  for (const [i,set] of sets.entries()) for (const x of set)
    masks.set(x,(masks.get(x)??0)|(1<<i));
  const best=Array(1<<sets.length);
  best[0]=[];
  for (let mask=0;mask<best.length;mask++) {
    if (!best[mask]) continue;
    for (const [x,hits] of masks) {
      const next=mask|hits;
      if (!best[next] || best[next].length>best[mask].length+1)
        best[next]=[...best[mask],x];
    }
  }
  return best.at(-1);
}

// A direct assertion detects an edit exactly on its failure set. A strict
// superset is covered by any assertion for the narrower edit. Incomparable
// overlaps need adjudication, even when the displayed witnesses differ.
export function classify(sets) {
  const distinct=new Map();
  for (const values of sets) {
    const set=new Set(values);
    assert.ok(set.size && [...set].every(Number.isSafeInteger));
    distinct.set(JSON.stringify([...set].sort((a,b)=>a-b)),set);
  }
  const all=[...distinct.values()];
  const minimal=all.filter(a=>!all.some(b=>b.size<a.size && [...b].every(x=>a.has(x))));
  const ambiguous=minimal.some((a,i)=>minimal.slice(i+1).some(b=>[...a].some(x=>b.has(x))));
  return {edits:sets.length,distinct:all.length,minimal:minimal.length,
    independent:ambiguous?null:minimal.length,
    cover:ambiguous?minimumCover(minimal):minimal.map(set=>set.values().next().value)};
}

function failureSets(config,groups) {
  const [lo,hi]=config.range;
  assert.ok(Number.isSafeInteger(lo) && Number.isSafeInteger(hi) && hi>=lo && hi-lo<512);
  assert.ok(!config.caller && config.controls.every(c=>c.length===2));
  const domain=Array.from({length:hi-lo+1},(_,i)=>[lo+i]);
  const tuples=Object.values(groups).flat();
  assert.ok(tuples.length<=64);
  return tuples.map(tuple=>{
    assert.equal(verifyProposal(config,tuple).status,'survives');
    // Read both raw outputs. The synthetic expected value has no bearing
    // on this comparison and its validation status is deliberately unused.
    const {checks}=verifyProposal({...config,controls:domain.map(args=>[args,false])},tuple);
    return checks.flatMap(([[before],[after]],i)=>before===after?[]:[lo+i]);
  });
}

export function auditRange(config,groups) {
  return {groups:Object.keys(groups).length,...classify(failureSets(config,groups))};
}

// Host diagnostic for verified groups. Preserve every group and tuple index.
// A common input can expose some edits in two groups without covering either
// group completely. Never infer a business obligation from the cover size.
export function reviewOverlap(config,groups) {
  const sets=failureSets(config,groups);
  const audit=classify(sets);
  let index=0;
  const rows=Object.entries(groups).map(([id,tuples])=>{
    assert.ok(tuples.length);
    return {id,failures:tuples.map(()=>new Set(sets[index++]))};
  });
  const pairs=[];
  for (const [i,a] of rows.entries()) for (const b of rows.slice(i+1)) {
    const shared=[...new Set(a.failures.flatMap(set=>[...set]))]
      .filter(x=>b.failures.some(set=>set.has(x)));
    if (!shared.length) continue;
    const all=shared.find(x=>[...a.failures,...b.failures].every(set=>set.has(x)));
    pairs.push({groups:[a.id,b.id],input:all??shared[0],complete:all!==undefined});
  }
  const assertions=audit.cover?.map(input=>({
    input,
    hits:rows.flatMap(({id,failures})=>{
      const edits=failures.flatMap((set,i)=>set.has(input)?[i]:[]);
      return edits.length?[{id,edits}]:[];
    })
  }))??null;
  return {pairs,assertions,needsReview:pairs.length>0 || audit.independent!==rows.length};
}

// Shorten only when the same literal replacement remains unambiguous.
function compact([line,from,to,...rest],config) {
  const source=config.source.split('\n')[line-config.first];
  const unique=s=>s.trim() && source.indexOf(s)===source.lastIndexOf(s);
  const left=from.split(' '),right=to.split(' ');
  for (const end of [0,-1]) {
    const remove=words=>end===0?words.slice(1):words.slice(0,-1);
    while (left.at(end)===right.at(end) && unique(remove(left).join(' ')) &&
        remove(right).join(' ').trim()) {
      for (const words of [left,right]) end===0?words.shift():words.pop();
    }
  }
  from=left.join(' ');
  to=right.join(' ');
  return [line,from,to,...rest];
}

export function plan(config) {
  assert.ok(!Object.hasOwn(config,'markdown') && config.ast.probes==='paths');
  const {baseline,groups,issues,lost,retention}=check(config);
  const audit=auditRange(config,groups);
  const findings=Object.values(groups).map(rows=>rows.map(t=>compact(t,config)));
  return {baseline,findings,audit,issues,lost,retention};
}

if (process.argv[1] && realpathSync(process.argv[1])===fileURLToPath(import.meta.url)) {
  let input='';
  process.stdin.setEncoding('utf8');
  for await (const chunk of process.stdin) {
    input+=chunk;
    assert.ok(input.length<=65536);
  }
  console.log(JSON.stringify(plan(JSON.parse(input))));
}
