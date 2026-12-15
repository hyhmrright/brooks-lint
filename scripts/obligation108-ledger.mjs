import assert from 'node:assert/strict';
import { scoreFindings } from '../skills/brooks-health/scripts/score-dashboard.mjs';
import { collisions } from './verified-text-panel.mjs';
import { projects, duties, edits, baseCounts, domain, applies, oracle } from './obligation108.mjs';

const key = JSON.stringify;
const unique = xs => [...new Set(xs)].sort((a,b) => a-b);
const minus = (a,b) => a.filter(x => !b.includes(x));
const score = xs => scoreFindings(xs).score;
const warnings = xs => xs.map(() => ({severity:'warning'}));

export function inventory(i, rows, expanded = false) {
  assert.equal(rows.length, edits[i].length);
  const inputs = domain(i), indices = new Map(inputs.map((a,k) => [key(a),k]));
  assert.equal(inputs.length, indices.size);
  const controls = [], unchanged = [], members = [];
  rows.slice(0, expanded ? rows.length : baseCounts[i]).forEach(({caught,differences},id) => {
    const [d,line] = edits[i][id];
    assert.ok(duties[i][d]);
    assert.equal(typeof caught,'boolean');
    const outputs = new Map();
    for (const [v,ks] of differences) {
      assert.ok(i === 0 ? typeof v === 'boolean' : Number.isFinite(v));
      for (const k of ks) {
        assert.ok(Number.isInteger(k) && inputs[k] && !outputs.has(k));
        assert.notEqual(oracle(i,inputs[k]),v);
        outputs.set(k,v);
      }
    }
    const k = [...outputs.keys()].find(j => applies(i,d,inputs[j]));
    if (caught) controls.push(id);
    else if (k === undefined) unchanged.push(id);
    else members.push({id,d,line,outputs,k});
  });
  const active = unique(members.map(m => m.d));
  const p = projects[i];
  const identities = active.map(d => key([p.commit,p.entry,duties[i][d],'warning'])).sort();
  function repaired(checks) {
    const remaining = members.filter(m => !checks.some(k => m.outputs.has(k)));
    return score(warnings(unique(remaining.map(m => m.d))));
  }
  const repair = [[],members.filter(m => m.d === active[0]),members].map(ms => repaired(ms.map(m => m.k)));
  function verify(s) {
    let a;
    try { a = JSON.parse(s); } catch { return {status:'invalid'}; }
    if (!Array.isArray(a) || a.length !== 4 || !Number.isSafeInteger(a[0]) || a[0] < 1) return {status:'invalid'};
    const [line,args,y,z] = a;
    const k = indices.get(key(args));
    if (k === undefined) return {status:'outside'};
    if (oracle(i,args) !== y) return {status:'wrong original'};
    const candidates = members.filter(m => m.line === line && applies(i,m.d,args) && m.outputs.has(k));
    const loose = candidates.map(m => m.id);
    const observed = candidates.map(m => [m.id,m.outputs.get(k)]);
    if (!loose.length) return {status:'unmatched'};
    const matches = candidates.filter(m => m.outputs.get(k) === z);
    if (!matches.length) return {status:'output mismatch',loose,observed};
    if (unique(matches.map(m => m.d)).length > 1) return {status:'ambiguous',loose,observed};
    return {status:'verified',loose,observed,hits:matches.map(m => m.id),d:matches[0].d};
  }
  return {controls,unchanged,active,identities,repair,perEdit:score(warnings(members)),verify,
    evidence:members.map(({id,d,line,k,outputs}) => ({id,d,example:[line,inputs[k],oracle(i,inputs[k]),outputs.get(k)]}))};
}

export function assess(plan,batches) {
  assert.equal(batches.length,3);
  let union = [], dutyUnion = [];
  const rounds = batches.map(batch => {
    const pending = [], claims = [];
    for (const f of batch) {
      const probes = f.riskCode === 'T5' ? [...f.symptom.matchAll(/`([^\n`]+)`/g)]
        .filter(([,s]) => /^\s*\[/.test(s)).map(([,s]) => ({span:s,...plan.verify(s)})) : [];
      claims.push(...probes);
      if (!probes.length || f.severity === 'critical' || probes.some(p => !p.hits)) pending.push(f);
    }
    const hits = unique(claims.flatMap(c => c.hits ?? []));
    const direct = unique(claims.filter(c => c.hits).map(c => c.d));
    union = unique([...union,...hits]);
    dutyUnion = unique([...dutyUnion,...direct]);
    const identities = [...plan.identities,...pending.map(f => key([f.riskCode,f.severity,f.symptom]))].sort();
    return {raw:score(batch),adjusted:score([...warnings(plan.active),...pending]),pending:pending.length,
      identities,claims,hits,direct,union,dutyUnion,retained:minus(union,hits)};
  });
  const scores = rounds.map(r => r.adjusted);
  const direct = rounds.map(r => ({identities:r.direct}));
  return {rounds,union,dutyUnion,stable:union.filter(id => rounds.every(r => r.hits.includes(id))),
    dutyStable:dutyUnion.filter(d => rounds.every(r => r.direct.includes(d))),
    spread:Math.max(...scores)-Math.min(...scores),collisions:collisions(rounds,scores),
    directCollisions:collisions(direct,scores),
    same:rounds.every(r => key(r.identities) === key(rounds[0].identities) && key(r.direct) === key(rounds[0].direct))};
}

export function compare(plan,blind,assisted,errors) {
  const losses = Object.fromEntries(['union','stable','dutyUnion','dutyStable'].map(k => [k,minus(blind[k],assisted[k])]));
  const absent = minus(plan.active,assisted.dutyUnion);
  const accepted = !errors && plan.active.length > 0 && plan.controls.length > 0 && !absent.length &&
    Object.values(losses).every(xs => !xs.length) && [blind,assisted].every(a =>
      a.same && a.spread <= 5 && a.rounds.every(r => !r.pending));
  return {losses,absent,accepted};
}

// Exploratory only. The pinned translations were reviewed after collection.
// For this Python function the two sums share a return statement. A zero
// remainder changed to 10 or false identifies the result contract, while
// replacing a slice by a set drops repeated digits in its weight class.
function classify(i,[line,args,y,z]) {
  if (i !== 1) {
    const candidates = duties[i].flatMap((_,d) => applies(i,d,args) ? [d] : []);
    assert.equal(candidates.length,1);
    return candidates[0];
  }
  if (y === 0 && (z === 10 || z === false)) return 3;
  if (line === 57) return 2;
  if (args[0].length === 1) return 0;
  return 1;
}

export function rechecked(i,plan,batches,reviewed) {
  let offset = 0, union = [];
  const rounds = batches.map(batch => {
    const other = batch.filter(f => f.riskCode !== 'T5');
    const found = [], rejected = [], controls = [];
    for (const finding of batch.filter(f => f.riskCode === 'T5')) {
      assert.equal(finding.severity,'warning');
      const spans = [...finding.symptom.matchAll(/`\s*(\[\d+,\s*\[[^\n`]+)`/g)];
      assert.ok(spans.length);
      for (const [,span] of spans) {
        const c = reviewed[offset++];
        assert.equal(c.span.trim(),span.trim());
        const tuple = JSON.parse(c.span);
        if (c.verified) found.push(classify(i,tuple));
        else if (tuple[2] === tuple[3] && finding.symptom.includes('does not distinguish')) controls.push(c.span);
        else rejected.push(c.span);
      }
    }
    const direct = unique(found);
    union = unique([...union,...direct]);
    const active = unique([...plan.active,...direct]);
    // Carry only rechecked duties from the same pinned project and arm.
    // A missing direct discovery remains visible even when its score is stable.
    const retained = minus(union,direct);
    const cumulative = unique([...plan.active,...union]);
    return {direct,union,active,retained,cumulative,cumulativeScore:score([...warnings(cumulative),...other]),
      rejected,controls,score:score([...warnings(active),...other]),
      identities:[...active.map(d => duties[i][d]),...other.map(f => key([f.riskCode,f.severity,f.symptom]))].sort()};
  });
  assert.equal(offset,reviewed.length);
  const scores = rounds.map(r => r.score);
  return {rounds,union,spread:Math.max(...scores)-Math.min(...scores),collisions:collisions(rounds,scores),
    directCollisions:collisions(rounds.map(r => ({identities:r.direct})),scores)};
}
