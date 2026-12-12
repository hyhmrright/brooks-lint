/** Compare two independent checks of a fixed candidate list. No code execution. */
import { scoreFindings } from '../skills/brooks-health/scripts/score-dashboard.mjs';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const grades = new Set(['critical', 'warning', 'suggestion']);
const dispositions = new Set(['covered', 'current', 'unresolved']);
const disposition = status => grades.has(status) ? 'escape' : status;

function normalize(check, count) {
  const { rows, reversed } = check;
  if (typeof reversed !== 'boolean' || !Array.isArray(rows) || rows.length !== count) {
    throw new Error('Expected a direction and a complete set of results');
  }
  const ordered = new Array(count);
  for (const { id, status, evidence } of rows) {
    if (!Number.isInteger(id) || id < 1 || id > count || ordered[id - 1]) {
      throw new Error('Invalid or repeated candidate ID');
    }
    if (!grades.has(status) && !dispositions.has(status)) throw new Error('Unknown status');
    if (typeof evidence !== 'string' || !evidence.trim()) throw new Error('Missing evidence');
    ordered[id - 1] = status;
  }
  return reversed ? ordered.reverse() : ordered;
}

// Observations are supplied by the caller. Never infer coverage from an exit
// code alone or treat a surviving change as proof of contract or severity.
function validateObservation(row) {
  const text = s => typeof s === 'string' && s.trim().length > 0;
  if (!row || !text(row.baseline) || !text(row.source)) throw new Error('Missing observation or source');
  if (row.outcome === 'current') {
    if (row.changed !== undefined) throw new Error('Unexpected changed output');
  } else if (!['covered', 'escape'].includes(row.outcome) || !text(row.changed)
    || row.changed === row.baseline || row.baselinePassed !== true
    || (row.outcome === 'covered' && !text(row.assertion))) {
    throw new Error('Incomplete change evidence');
  }
}

function checkObservation(row, a, b) {
  validateObservation(row);
  return [a, b].some(status => disposition(status) !== row.outcome);
}

export function reconcileProbes({ candidates, first, second, observations }) {
  if (!Array.isArray(candidates) || !candidates.length || new Set(candidates).size !== candidates.length
    || candidates.some(c => typeof c !== 'string' || !c.trim())) {
    throw new Error('Expected distinct nonempty candidate descriptions');
  }
  if (observations !== undefined && (!Array.isArray(observations) || observations.length !== candidates.length)) {
    throw new Error('Expected one observation per candidate');
  }
  const left = normalize(first, candidates.length);
  const right = normalize(second, candidates.length);
  return candidates.map((candidate, i) => {
    const a = left[i], b = right[i];
    const reason = disposition(a) !== disposition(b) ? 'disposition'
      : a !== b ? 'severity' : a === 'unresolved' ? 'unresolved' : null;
    const result = { candidate, first: a, second: b, reason };
    if (observations) {
      result.conflict = checkObservation(observations[i], a, b);
      result.observation = observations[i];
    }
    return result;
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const pair = JSON.parse(readFileSync(process.argv[2], 'utf8'));
  console.log(JSON.stringify(reconcileProbes(pair), null, 2));
}

// Caller groups claims by obligation and supplies a reviewed grade for each
// surviving group. Never infer severity from a mutation or a vote.
export function scoreVerifiedGroups(groups, strictness = 'balanced') {
  const seen = new Set();
  const retained = [];
  let scope;
  for (const { claims, severity } of groups) {
    if (!Array.isArray(claims) || !claims.length) throw new Error('Missing claims');
    let survives = false;
    for (const row of claims) {
      validateObservation(row);
      if (row.outcome === 'current' || (row.outcome === 'escape' && row.assertion != null)
        || ![row.testHash, row.mutationHash].every(
        h => typeof h === 'string' && /^[a-f0-9]{64}$/.test(h))) throw new Error('Expected scoped mutation evidence');
      const key = JSON.stringify([row.source, row.testHash]);
      scope ??= key;
      if (key !== scope || seen.has(row.mutationHash)) throw new Error('Mixed scope or duplicate mutation');
      seen.add(row.mutationHash);
      survives ||= row.outcome === 'escape';
    }
    if (survives) retained.push({ severity });
  }
  return scoreFindings(retained, strictness);
}
