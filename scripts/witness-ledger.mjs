import assert from 'node:assert/strict';
import { scoreFindings } from '../skills/brooks-health/scripts/score-dashboard.mjs';
import { collisions } from './verified-text-panel.mjs';
import { changes, domain, expected } from './witness-design.mjs';

const key = JSON.stringify;
const unique = xs => [...new Set(xs)].sort((a,b) => a-b);
const difference = (a,b) => a.filter(id => !b.includes(id));
const score = findings => scoreFindings(findings).score;
const grades = groups => groups.map(() => ({severity: 'warning'}));

// Exploratory repair cost for these small panels. Distinct groups can share
// one witness. Keep the shortest list for each reachable coverage mask.
function minimumChecks(rows, groups) {
  assert.ok(groups.length <= 12);
  const masks = new Map();
  groups.forEach(([id], bit) => {
    for (const k of rows[id].delta) masks.set(k, (masks.get(k) ?? 0) | (1 << bit));
  });
  const examples = new Map();
  for (const [k, mask] of masks) if (!examples.has(mask)) examples.set(mask,k);
  const best = new Map([[0, []]]);
  for (const [mask,k] of examples) {
    for (const [prior, checks] of [...best]) {
      const next = prior | mask;
      if (!best.has(next) || best.get(next).length > checks.length + 1) best.set(next, [...checks,k]);
    }
  }
  return best.get((1 << groups.length)-1);
}

// Member numbers index the frozen edit table within this project.
export function inventory(i, rows, additions = []) {
  const edits = [...changes[i], ...additions];
  const inputs = domain(i);
  assert.equal(rows.length, edits.length);
  const sets = new Map(), controls = [], unchanged = [];
  rows.forEach(({caught, delta, example}, id) => {
    assert.equal(typeof caught, 'boolean');
    assert.deepEqual(delta, unique(delta));
    assert.ok(delta.every(k => Number.isInteger(k) && k >= 0 && k < inputs.length));
    if (delta.length) {
      assert.ok(i === 1 ? typeof example === 'string' : Number.isFinite(example));
      assert.notEqual(example, expected(i, inputs[delta[0]]));
    } else assert.equal(example, null);
    if (caught) controls.push(id);
    else if (!delta.length) unchanged.push(id);
    else {
      const signature = key(delta);
      if (!sets.has(signature)) sets.set(signature, []);
      sets.get(signature).push(id);
    }
  });
  const groups = [...sets.values()];
  const members = unique(groups.flat());
  const witnesses = groups.map(g => rows[g[0]].delta[0]);
  const remaining = ks => groups.filter(g => !ks.some(k => rows[g[0]].delta.includes(k)));
  const repair = [0,1,groups.length].map(n => score(grades(remaining(witnesses.slice(0,n)))));
  const lookup = new Map(inputs.map((args,k) => [key(args), k]));
  function probe(span) {
    let triple;
    try { triple = JSON.parse(span); } catch { return {status:'invalid'}; }
    if (!Array.isArray(triple) || triple.length !== 3 || !Number.isSafeInteger(triple[0]) ||
        triple[0] < 1 || !Array.isArray(triple[1])) return {status:'invalid'};
    const [line,args,y] = triple, k = lookup.get(key(args));
    if (k === undefined) return {status:'outside'};
    if (expected(i,args) !== y) return {status:'wrong'};
    const distinguishes = id => edits[id][0] === line && rows[id].delta.includes(k);
    const hits = members.filter(distinguishes);
    if (hits.length) return {status:'verified', hits, multiple:groups.filter(g => g.some(id => hits.includes(id))).length > 1};
    return {status:controls.some(distinguishes) ? 'caught only' : 'unmatched'};
  }
  return { groups, members, controls, unchanged, ungrouped:score(grades(members)), repair, probe,
    minimum:minimumChecks(rows,groups).map(k => [inputs[k],expected(i,inputs[k])]),
    assertions:witnesses.map(k => [inputs[k], expected(i,inputs[k])]) };
}

export function assess(plan, batches) {
  assert.equal(batches.length, 3);
  let union = [];
  const rounds = batches.map(batch => {
    const pending = [], claims = [];
    for (const f of batch) {
      const probes = f.riskCode === 'T5' ? [...f.symptom.matchAll(/`([^\n`]+)`/g)]
        .filter(([,s]) => /^\s*\[/.test(s)).map(([,s]) => plan.probe(s)) : [];
      claims.push(...probes);
      if (!probes.length || f.severity === 'critical' || probes.some(p => !p.hits)) pending.push(f);
    }
    const hits = unique(claims.flatMap(p => p.hits ?? []));
    union = unique([...union, ...hits]);
    const identities = [...plan.groups.map(g => key(['T5','warning',g])),
      ...pending.map(f => key([f.riskCode,f.severity,f.symptom]))].sort();
    return { hits, union, retained:difference(union,hits), statuses:claims.map(p => p.status), pending:pending.length, multiple:claims.filter(c => c.multiple).length, identities,
      raw:score(batch), adjusted:score([...grades(plan.groups), ...pending]) };
  });
  const stable = union.filter(id => rounds.every(r => r.hits.includes(id)));
  const values = rounds.map(r => r.adjusted);
  const direct = rounds.map(r => ({identities:r.hits}));
  return { rounds, union, stable, directCollisions:collisions(direct,rounds.map(r => r.raw)), spread:Math.max(...values)-Math.min(...values),
    collisions:collisions(rounds,values), same:new Set(rounds.map(r => key(r.identities))).size === 1 };
}

export function compare(plan, blind, assisted, errors) {
  const lost = difference(blind.union, assisted.union);
  const stableLost = difference(blind.stable, assisted.stable);
  const absent = difference(plan.members, assisted.union);
  const accepted = !errors && !lost.length && !stableLost.length && !absent.length &&
    plan.controls.length > 0 && plan.unchanged.length > 0 &&
    plan.repair[0] < plan.repair[1] && plan.repair[2] === 100 &&
    [blind,assisted].every(a => a.same && a.spread <= 5 && a.rounds.every(r => !r.pending));
  const provenance = plan.members.map(id => {
    const seen = arm => arm.rounds.flatMap((r,k) => r.hits.includes(id) ? [k+1] : []);
    return {id, blind:seen(blind), assisted:seen(assisted)};
  });
  return { lost, stableLost, absent, accepted, provenance };
}
