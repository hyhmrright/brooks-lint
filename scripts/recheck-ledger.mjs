import assert from 'node:assert/strict';
import { digest } from './codex-eval.mjs';
import { scoreFindings } from '../skills/brooks-health/scripts/score-dashboard.mjs';
import { collisions } from './verified-text-panel.mjs';
import { valid, reference } from './recheck-execute.mjs';

const key = JSON.stringify;
const unique = xs => [...new Set(xs)].sort();
const spread = scores => Math.max(...scores) - Math.min(...scores);

export function extract(text, i) {
  const spans = [...text.matchAll(/`\s*(\[\s*\d+\s*,\s*\[[^\n`]*\])\s*`/g)];
  return spans.length ? spans.map(([, span]) => {
    let p;
    try { p = JSON.parse(span); } catch { return null; }
    return Array.isArray(p) && p.length === 3 && Number.isSafeInteger(p[0]) && p[0] > 0 &&
      valid(i, p[1]) && (Number.isFinite(p[2]) || (i === 1 && p[2] === 'ValueError')) ? p : null;
  }) : [null];
}

export function ledger(matrix, i, related = false) {
  const { args, outputs, rows } = matrix;
  assert.equal(args.length, outputs.length);
  const groups = new Map();
  const members = rows.map((row, j) => {
    const { line, before, after, caught, panels, delta } = row;
    const id = digest(key([i, line, before, after]));
    assert.equal(typeof caught, 'boolean');
    assert.equal(panels.length, 3);
    for (const panel of panels) {
      assert.match(panel.digest, /^[a-f0-9]{64}$/);
      assert.equal(panel.count > 0, !!panel.witness);
      if (panel.witness) {
        const [a, y, z] = panel.witness;
        assert.ok(valid(i, a) && reference(i, a) === y && y !== z);
      }
    }
    // Same site and identical observed differences on every grid. A later
    // probe can veto a merge but cannot create one across unrelated sites.
    const signature = key([line, panels.map(p => p.digest)]);
    if (!caught && panels.some(p => p.count)) {
      if (!groups.has(signature)) groups.set(signature, []);
      groups.get(signature).push(j);
    }
    return { id, line, caught, panels, delta, related: row.related ?? [] };
  });
  assert.equal(unique(members.map(m => m.id)).length, members.length);
  const duties = [...groups.values()].flatMap(indices => {
    const split = new Set(indices.map(j => key(members[j].delta))).size > 1;
    return (split ? indices.map(j => [j]) : [indices]).map(js => {
      const ids = unique(js.map(j => members[j].id));
      return { id: digest(key(ids)), ids, line: members[js[0]].line, split };
    });
  });
  function verify(probe) {
    if (!probe) return { status: 'unparsed' };
    const [line, a, expected] = probe;
    const k = args.findIndex(x => key(a) === key(x));
    assert.ok(k >= 0);
    if (reference(i, a) !== outputs[k]) return { status: 'contract conflict' };
    if (expected !== outputs[k]) return { status: 'wrong expected' };
    const changed = members.filter(m => m.line === line && Object.hasOwn(m.delta, k));
    const hits = changed.filter(m => !m.caught).map(m => m.id);
    if (hits.length) return { status: 'distinguishes', hits };
    if (related && !changed.length) {
      const linked = members.filter(m => !m.caught && m.related.includes(line) && Object.hasOwn(m.delta, k));
      if (linked.length === 1) return { status: 'linked assertion', hits: [linked[0].id] };
    }
    return { status: changed.length ? 'caught only' : 'unmatched' };
  }
  return { members, duties, verify };
}

// An original finding is replaced only when ALL its examples distinguish
// measured surviving edits. Keep pending and unrelated deductions verbatim.
export function assess(plan, batches, quarantine = false) {
  assert.equal(batches.length, 3);
  const rounds = batches.map((batch, n) => {
    const measured = plan.members.filter(m => !m.caught && m.panels[n].witness).map(m => m.id);
    const discovered = [], pending = [], rejected = [], statuses = [];
    for (const f of batch) {
      const claims = f.riskCode === 'T5' ? f.probes.map(plan.verify) : [];
      for (const c of claims) {
        statuses.push(c.status);
        if (c.hits) discovered.push(...c.hits);
      }
      if (quarantine && f.severity !== 'critical' && claims.length && claims.every(c => c.status === 'wrong expected')) {
        rejected.push(f.probes);
        continue;
      }
      if (!claims.length || f.severity === 'critical' ||
          claims.some(c => !c.hits || c.hits.some(id => !measured.includes(id)))) pending.push(f);
    }
    const active = plan.duties.filter(d => d.ids.every(id => measured.includes(id)));
    const grades = active.map(() => ({ severity: 'warning' }));
    const identities = [...active.map(d => key(['T5', 'warning', d.id])),
      ...pending.map(f => key([f.riskCode, f.severity, f.symptom]))].sort();
    return { raw: scoreFindings(batch).score, rejected, discovered: unique(discovered), statuses,
      measured: unique(measured), identities, pending: pending.length, evidence: scoreFindings(grades).score,
      adjusted: scoreFindings([...grades, ...pending]).score };
  });
  const union = unique(rounds.flatMap(r => r.discovered));
  const stable = union.filter(id => rounds.every(r => r.discovered.includes(id)));
  const missing = unique([...union, ...rounds.flatMap(r => r.measured)])
    .filter(id => !rounds.every(r => r.measured.includes(id)));
  const same = new Set(rounds.map(r => key(r.identities))).size === 1;
  const raw = rounds.map(r => r.raw), scores = rounds.map(r => r.adjusted);
  return { raw, scores, rawSpread: spread(raw), spread: spread(scores), same, union, stable, missing,
    collisions: collisions(rounds, scores), rounds };
}
