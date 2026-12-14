import assert from 'node:assert/strict';
import { scoreFindings } from '../skills/brooks-health/scripts/score-dashboard.mjs';
import { digest } from './codex-eval.mjs';
import { parseReport } from './report-parse.mjs';
import { collisions } from './verified-text-panel.mjs';
import { oracle, valid } from './ast-design.mjs';

const key = JSON.stringify;
const unique = xs => [...new Set(xs)].sort();
const difference = (a, b) => a.filter(x => !b.includes(x));

export function assertions(text, i) {
  const spans = [...text.matchAll(/` *([[] *\d+ *,[^\n`]*?) *`/g)];
  return spans.length ? spans.map(([, raw]) => {
    let r;
    try { r = JSON.parse(raw); } catch { return null; }
    if (!Array.isArray(r) || r.length !== 3 || !Number.isSafeInteger(r[0]) || r[0] < 1 ||
        !valid(i, r[1]) || !(typeof r[2] === 'string' || Number.isFinite(r[2]))) return null;
    if (i === 1) {
      // Python isinstance distinguishes 5 from 5.0. Retain the lexical
      // type for flat numeric arguments, without evaluating any expression.
      const tokens = raw.match(/^\[\s*\d+\s*,\s*\[([^\]]*)\]/)?.[1].split(',');
      if (tokens?.length !== r[1].length) return null;
      r[1] = r[1].map((x, j) => Number.isInteger(x) && /[.eE]/.test(tokens[j]) ? { float: x } : x);
    }
    return r;
  }) : [null];
}

export function reports(data, i) {
  return data.runs.filter(r => r.index === i).map(r => {
    const report = parseReport(r.answer, { mode: 'test' });
    assert.ok(report.valid, JSON.stringify(report.errors));
    return report.findings.map(f => ({ ...f, probes: f.riskCode === 'T5' ? assertions(f.symptom, i) : [null] }));
  });
}

export function validReplay(i, args) {
  if (!Array.isArray(args)) return false;
  return valid(i, args.map(x => {
    if (i !== 1 || !x || typeof x !== 'object') return x;
    return Object.keys(x).length === 1 && Number.isInteger(x.float) ? x.float : NaN;
  }));
}

export function compile(matrix, i) {
  const { rows, inputs, baseline, budget } = matrix;
  assert.equal(inputs.length, baseline.length);
  assert.ok(budget > 0 && budget <= inputs.length);
  const conflicts = [], fixed = [], checked = [];
  inputs.forEach((args, k) => {
    assert.ok(validReplay(i, args));
    if (oracle(i, args) !== baseline[k]) conflicts.push(k);
    else {
      checked.push(k);
      if (k < budget) fixed.push(k);
    }
  });
  const groups = new Map(), unresolved = [];
  for (const [j, row] of rows.entries()) {
    if (row.failures) continue;
    const first = fixed.find(k => Object.hasOwn(row.delta, k));
    if (first === undefined) { unresolved.push(j); continue; }
    const signature = digest(key([row.id, row.family, fixed.map(k => row.delta[k] ?? null)]));
    if (!groups.has(signature)) groups.set(signature, { signature, family: row.family, line: row.line,
      members: [], witness: [inputs[first], baseline[first], row.delta[first]] });
    groups.get(signature).members.push(j);
  }
  const duties = [...groups.values()];
  for (const group of duties) {
    group.disagreements = checked.filter(k => new Set(group.members.map(j => rows[j].delta[k])).size > 1);
  }
  function verify(probe) {
    if (!probe) return { status: 'unparsed' };
    const [line, args, expected] = probe;
    const k = inputs.findIndex(a => key(a) === key(args));
    if (k < 0) return { status: 'unmeasured' };
    if (conflicts.includes(k)) return { status: 'reference conflict' };
    if (expected !== baseline[k]) return { status: 'wrong expected' };
    const matches = duties.filter(g => g.line === line && g.members.some(j => Object.hasOwn(rows[j].delta, k)));
    if (matches.length > 1 || matches.some(g => g.disagreements.length)) return { status: 'ambiguous' };
    if (matches.length === 1) return { status: 'verified assertion', id: matches[0].signature };
    const changed = rows.filter(r => r.line === line && Object.hasOwn(r.delta, k));
    return { status: changed.length && changed.every(r => r.failures) ? 'caught only' : 'unmatched' };
  }
  return { verify, duties, unresolved, conflicts };
}

export function evaluate(plan, batches, scores) {
  assert.equal(batches.length, 3);
  const rounds = batches.map((batch, n) => {
    const raw = scoreFindings(batch).score;
    assert.equal(raw, scores[n].computed);
    const hits = [], labels = [], pending = [], statuses = [];
    for (const f of batch) {
      const claims = f.probes.map(plan.verify);
      for (const c of claims) {
        statuses.push(c.status);
        if (c.id) {
          hits.push(c.id);
          labels.push(key([f.riskCode, f.severity, c.id]));
        }
      }
      if (!claims.length || claims.some(c => !c.id)) {
        pending.push(f);
        labels.push(key([f.riskCode, f.severity, f.symptom]));
      }
    }
    const identities = unique(labels);
    // Isolate severity drift without dropping a single finding. This
    // sensitivity control never replaces the reported or acceptance score.
    const uniform = scoreFindings(batch.map(f => f.riskCode === 'T5' && f.severity === 'suggestion'
      ? { severity: 'warning' } : f)).score;
    return { raw, uniform, reported: scores[n].reported, hits: unique(hits), pending: pending.length,
      statuses, identities, diagnosis: digest(key(identities)) };
  });
  const history = plan.duties.map(d => ({ ...d,
    rounds: rounds.flatMap((r, n) => r.hits.includes(d.signature) ? [n + 1] : []) }));
  const raw = rounds.map(r => r.raw);
  const union = history.filter(d => d.rounds.length).map(d => d.signature);
  const coverage = [1, 2, 3].map(n => history.filter(d => d.rounds.length >= n).length);
  const spread = Math.max(...raw) - Math.min(...raw);
  const same = new Set(rounds.map(r => r.diagnosis)).size === 1;
  const contradictions = rounds.flatMap(r => r.statuses).filter(s => s === 'wrong expected').length;
  const uniform = rounds.map(r => r.uniform);
  const frequency = id => rounds.filter(r => r.hits.includes(id)).length;
  const disagreements = union.filter(id => frequency(id) !== 3);
  return { raw, spread, same, contradictions, coverage, union, history, disagreements,
    uniform, uniformSpread: Math.max(...uniform) - Math.min(...uniform),
    uniformCollisions: collisions(rounds, uniform),
    collisions: collisions(rounds, raw), rounds: rounds.map(({ identities, ...r }) => r) };
}

export function compare(plan, base, assisted) {
  const lost = difference(base.union, assisted.union);
  const retained = unique([...base.union, ...assisted.union]);
  const gained = difference(assisted.union, base.union);
  const stableLost = base.history.filter(d => d.rounds.length === 3 &&
    !assisted.history.some(g => g.signature === d.signature && g.rounds.length === 3)).map(d => d.signature);
  const accepted = !lost.length && !stableLost.length && assisted.contradictions <= base.contradictions &&
    assisted.same && assisted.spread <= 5 && assisted.rounds.every(r => !r.pending && r.reported === r.raw) &&
    plan.duties.length > 0 && assisted.coverage[2] === plan.duties.length && !plan.unresolved.length &&
    !plan.conflicts.length && plan.duties.every(d => !d.disagreements.length);
  return { accepted, lost, stableLost, gained, retained, base, assisted };
}
