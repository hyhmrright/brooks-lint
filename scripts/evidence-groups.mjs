import assert from 'node:assert/strict';
import { scoreFindings } from '../skills/brooks-health/scripts/score-dashboard.mjs';
import { collisions } from './verified-text-panel.mjs';
import { bind } from './inventory-match.mjs';

const key = JSON.stringify;
const duty = ({ group, reason }) => key([group, reason]);
const spread = xs => Math.max(...xs) - Math.min(...xs);

// Scope is one immutable project and entry. A shared consequence alone
// cannot merge independently changeable decisions. Keep exact witnesses
// even when several edits exercise the same decision.
export function groupRound(matrix, decisions, findings) {
  const duties = new Map(), hits = new Set(), residual = [], identities = [], followup = new Set();
  const unsupported = [];
  for (const { severity, riskCode, symptom, records } of findings) {
    const evidence = [];
    let unresolved = false;
    for (const row of records) {
      const match = bind(matrix, row?.length === 6 ? row : null);
      const decision = match.status === 'verified' && decisions.find(d => d.change === match.change);
      if (!decision?.reason) {
        unresolved = true;
        const status = decision ? 'pending' : match.status;
        unsupported.push(status);
        evidence.push([status, symptom]);
        continue;
      }
      const { change, reason, group, exploratory } = decision;
      (exploratory ? followup : hits).add(change);
      evidence.push([change, reason]);
      const id = key([riskCode, group, reason]);
      if (!duties.has(id)) duties.set(id, new Set());
      duties.get(id).add(severity);
    }
    // A mixed finding retains its original weight in the residual control.
    // A partial match must never silently excuse its other claims.
    if (unresolved) residual.push({ severity });
    identities.push(key([riskCode, severity, evidence.map(key).sort()]));
  }
  const disputed = [...duties].filter(([, grades]) => grades.size > 1).map(([id]) => id);
  const verified = [...duties.values()].map(grades => ({ severity: [...grades][0] }));
  const grouped = disputed.length || !verified.length ? null : scoreFindings(verified).score;
  return { raw: scoreFindings(findings).score, grouped, residual: scoreFindings(residual).score,
    hits: [...hits].sort(), followup: [...followup].sort(), unsupported, disputed, identities: identities.sort() };
}

export function compareRounds(decisions, rounds, arithmeticErrors = 0) {
  assert.equal(rounds.length, 3);
  const supported = decisions.filter(d => d.reason && !d.exploratory).map(d => d.change);
  const stable = supported.filter(c => rounds.every(r => r.hits.includes(c)));
  // Report site-level agreement separately. A follow-up may explain a
  // discovery, but cannot rescue a missed exact edit in the primary panel.
  const byChange = new Map(decisions.filter(d => d.reason).map(d => [d.change, duty(d)]));
  const sites = rounds.map(r => new Set([...r.hits, ...r.followup].map(c => byChange.get(c))));
  const stableSites = [...new Set(supported.map(c => byChange.get(c)))].filter(id => sites.every(s => s.has(id)));
  const raw = rounds.map(r => r.raw), grouped = rounds.map(r => r.grouped);
  const residual = rounds.map(r => r.residual);
  const same = rounds.every(r => key(r.identities) === key(rounds[0].identities));
  const accepted = supported.length > 0 && supported.length === stable.length && same &&
    !arithmeticErrors && decisions.every(d => d.reason && !d.exploratory) &&
    rounds.every(r => !r.unsupported.length && r.grouped > 0) &&
    [raw, grouped, residual].every(xs => spread(xs) <= 5);
  return { accepted, arithmeticErrors, supported, stable, stableSites, raw, grouped, residual, rawSpread: spread(raw),
    groupedSpread: grouped.includes(null) ? null : spread(grouped), residualSpread: spread(residual),
    rawConflicts: collisions(rounds, raw), groupedConflicts: collisions(rounds, grouped),
    rounds: rounds.map(({ identities, ...r }) => r) };
}
