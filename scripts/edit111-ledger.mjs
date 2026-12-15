import assert from 'node:assert/strict';
import { digest } from './codex-eval.mjs';
import { scoreFindings } from '../skills/brooks-health/scripts/score-dashboard.mjs';
import { collisions } from './verified-text-panel.mjs';
import { projects, domain, oracle, obligations } from './edit111-design.mjs';
import { catalog } from './edit111-execute.mjs';

const key = JSON.stringify;
const unique = xs => [...new Set(xs)].sort();
const minus = (xs,ys) => xs.filter(x => !ys.includes(x));
const score = findings => scoreFindings(findings).score;
const grades = ds => ds.map(() => ({severity:'warning'}));

export function inventory(i, observations, extra = []) {
  const labels = [...obligations[i],'preserve result type'];
  const extension = {stop:2,'typed start':1,'float result':3,aggregation:2,'character class':2,truthiness:3};
  const sources = catalog[i].concat(extra.map(({id,line,original,changed,kind}) =>
    ({id,line,original,changed,kind,d:extension[kind]})));
  assert.equal(new Set(sources.map(r => r.id)).size,sources.length);
  observations = observations.concat(extra);
  const inputs = domain(i);
  const indices = new Map(inputs.map((a,k) => [key(a),k]));
  assert.equal(inputs.length,indices.size);
  assert.equal(observations.length,sources.length);
  const baseline = inputs.map(a => oracle(i,a));
  const scope = digest(key([projects[i],inputs,baseline,labels,sources,observations]));
  const controls = [], invalid = [], equivalent = [], survivors = [];
  const rows = observations.map((r,j) => {
    const edit = sources[j];
    assert.equal(r.id,edit.id);
    assert.ok(labels[edit.d]);
    if (r.invalid) {
      assert.equal(i,0);
      assert.equal(r.invalid,'Go compile error');
      invalid.push(r.id);
      return {...edit,invalid:true};
    }
    assert.equal(typeof r.caught,'boolean');
    const binary = i === 2 && !edit.kind;
    assert.equal(r.outputs.length,binary ? 0 : r.differences.length);
    const delta = new Map();
    r.differences.forEach((k,n) => {
      assert.ok(Number.isInteger(k) && inputs[k] && !delta.has(k));
      const z = binary ? !baseline[k] : r.outputs[n];
      if (edit.kind === 'float result') assert.equal(z.float,baseline[k]);
      else assert.ok(i === 2 || Number.isSafeInteger(z));
      assert.notEqual(z,baseline[k]);
      delta.set(k,z);
    });
    const row = {...edit,caught:r.caught,delta};
    if (r.caught) controls.push(r.id);
    else if (!delta.size) equivalent.push(r.id);
    else survivors.push(row);
    return row;
  });
  const active = unique(survivors.map(r => r.d));
  const witnesses = survivors.map(r => {
    const [k,z] = r.delta.entries().next().value;
    return {id:r.id,d:r.d,k,example:[r.line,r.original,r.changed,inputs[k],baseline[k],z]};
  });
  const repair = [[],witnesses.filter(w => w.d === active[0]),witnesses].map(checks => {
    const remaining = survivors.filter(r => !checks.some(w => r.delta.has(w.k)));
    return score(grades(unique(remaining.map(r => r.d))));
  });
  assert.equal(repair[2],100);

  // Source text in a report is only a lookup key, never executable input.
  function verify(span) {
    let tuple;
    try { tuple = JSON.parse(span); } catch { return {status:'invalid'}; }
    if (!Array.isArray(tuple) || tuple.length !== 6) return {status:'invalid'};
    const [line,from,to,args,y,z] = tuple;
    if (!Number.isSafeInteger(line) || line < 1 || typeof from !== 'string' || !from ||
        typeof to !== 'string' || /[\r\n]/.test(from+to)) return {status:'invalid'};
    const matches = rows.filter(r => {
      if (r.line !== line) return false;
      const start = r.original.indexOf(from);
      return start >= 0 && start === r.original.lastIndexOf(from) &&
        r.original.slice(0,start)+to+r.original.slice(start+from.length) === r.changed;
    });
    if (matches.length !== 1) return {status:'unknown'};
    const [r] = matches;
    const k = indices.get(key(args));
    if (k === undefined) return {status:'outside'};
    const record = {id:r.id,d:r.d,original:baseline[k]};
    if (r.invalid) return {...record,status:'compile error',rejected:true};
    const changed = r.delta.has(k) ? r.delta.get(k) : baseline[k];
    // JSON.parse erases the distinction between 7 and 7.0. For Python
    // require the stated numeric token to have the native result type.
    const typed = i === 1 && changed?.float !== undefined;
    const matchesOutput = typed ? changed.float === z && /,\s*\d+\.0+\s*\]\s*$/.test(span) : z === changed;
    const status = r.caught ? 'caught' : y !== baseline[k] ? 'wrong original' :
      !matchesOutput ? 'wrong changed' : !typed && y === z ? 'unchanged' : 'verified';
    return {...record,changed,status,rejected:status !== 'verified'};
  }
  return {scope,active,labels,controls,invalid,equivalent,witnesses,repair,verify};
}

// Re-verify original spans instead of trusting saved labels or scores.
export function retain(plan, previous, spans) {
  if (previous) assert.equal(previous.scope,plan.scope,'Evidence scope changed');
  const history = [...(previous?.history ?? []),spans].map(batch =>
    batch.filter(s => plan.verify(s).status === 'verified'));
  const seen = new Map();
  history.forEach((batch,k) => {
    for (const span of batch) {
      const {id,d} = plan.verify(span);
      if (!seen.has(id)) seen.set(id,{id,d,rounds:[]});
      const record = seen.get(id);
      if (!record.rounds.includes(k+1)) record.rounds.push(k+1);
    }
  });
  return {scope:plan.scope,history,provenance:[...seen.values()]};
}

export function assess(plan,batches) {
  assert.equal(batches.length,3);
  let previous;
  const rounds = batches.map(batch => {
    const pending = [], claims = [];
    for (const f of batch) {
      // Numeric coordinate pairs in prose are not six-field edit claims.
      const examples = f.riskCode === 'T5' ? [...f.symptom.matchAll(/`([^\n`]+)`/g)]
        .filter(([,s]) => /^\s*\[/.test(s) && !/^\s*\[\s*\d+\s*,\s*\d+\s*\]\s*$/.test(s)).map(([,span]) => ({span,...plan.verify(span)})) : [];
      claims.push(...examples);
      const accepted = examples.every(c => c.status === 'verified');
      const rejected = examples.every(c => c.rejected);
      if (!examples.length || f.severity === 'critical' || (!accepted && !rejected)) pending.push(f);
    }
    previous = retain(plan,previous,claims.map(c => c.span));
    const verified = claims.filter(c => c.status === 'verified');
    const direct = unique(verified.map(c => c.d));
    const hits = unique(verified.map(c => c.id));
    const union = unique(previous.provenance.map(c => c.d));
    const diagnoses = plan.active.map(d => ({
      id:digest(key([plan.scope,d,'warning'])),d,name:plan.labels[d],
      source:direct.includes(d) ? 'current' : union.includes(d) ? 'retained' : 'automatic',
      rounds:unique(previous.provenance.filter(p => p.d === d).flatMap(p => p.rounds)),
    }));
    const identities = [...diagnoses.map(r => r.id),
      ...pending.map(f => key([f.riskCode,f.severity,f.symptom]))].sort();
    return {raw:score(batch),adjusted:score([...grades(plan.active),...pending]),pending:pending.length,
      claims,hits,direct,union,diagnoses,retained:minus(union,direct),identities};
  });
  const scores = rounds.map(r => r.adjusted);
  const claims = rounds.flatMap(r => r.claims);
  const union = rounds.at(-1).union;
  const provenance = previous.provenance;
  const same = rounds.every(r => key(r.direct) === key(rounds[0].direct) &&
    key(r.identities) === key(rounds[0].identities));
  return {rounds,union,provenance,same,stable:union.filter(d => rounds.every(r => r.direct.includes(d))),
    edits:unique(provenance.map(p => p.id)),stableEdits:unique(provenance.filter(p => p.rounds.length === 3).map(p => p.id)),
    rejected:claims.filter(c => c.rejected).length,verified:claims.filter(c => c.status === 'verified').length,
    total:claims.length,spread:Math.max(...scores)-Math.min(...scores),collisions:collisions(rounds,scores),
    directCollisions:collisions(rounds.map(r => ({identities:r.direct})),scores)};
}

export function compare(plan,blind,assisted,errors) {
  const losses = Object.fromEntries(['union','stable','edits','stableEdits'].map(k => [k,minus(blind[k],assisted[k])]));
  const absent = minus(plan.active,assisted.union);
  const accepted = !errors && plan.active.length > 0 && !absent.length && !losses.union.length &&
    !losses.stable.length && [blind,assisted].every(a => a.same && a.spread <= 5 && a.total &&
      !a.rejected && a.rounds.every(r => !r.pending) && a.edits.every(id => plan.witnesses.some(w => w.id === id)));
  return {losses,absent,accepted};
}
