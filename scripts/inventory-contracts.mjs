import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

// Join promises an argv round trip through /bin/sh. Only check syntax
// for the fixed one-character grid, never interpolate a report or run it.
function parses(word) {
  const { status, error } = spawnSync('/bin/sh', ['-n'], {
    input: 'for arg in ' + word + '; do :; done\n', env: {}, timeout: 2000,
  });
  if (error) throw error;
  assert.ok(status === 0 || status === 2);
  return status === 0;
}

function violation(index, args, original, changed) {
  const [word] = args;
  if (args.length !== 1 || !word || typeof changed !== 'string') return;
  if (index === 0 && changed === word && word.length === 1) {
    if (['\t', '\n'].includes(word) && original === "'" + word + "'") return 'lost argument';
    if ('\\"\x60|&;<>'.includes(word) && original === '\\' + word &&
        parses(original) && !parses(changed)) return 'invalid shell word';
  }
  if (index === 1) {
    // test_ltsv.py declares these valid. The sanitizer promises to
    // replace all invalid symbols, but run coalescing is unspecified.
    const valid = /^[0-9A-Za-z_.-]+$/;
    if (valid.test(word) && original === word && changed !== word) return 'valid label altered';
    if (word.includes('!') && valid.test(original) && changed.includes('!')) return 'invalid symbol retained';
  }
}

export function adjudicate(index, matrix) {
  return matrix.rows.filter(row => !row.failures).map(({ change, group, delta }) => {
    for (let k = 0; k < matrix.budget; k++) {
      if (!Object.hasOwn(delta, k)) continue;
      const reason = violation(index, matrix.inputs[k], matrix.baseline[k], delta[k]);
      if (reason) return { change, group, reason, position: k };
    }
    return { change, group, reason: null };
  });
}

export function compare(decisions, arm) {
  const supported = decisions.filter(d => d.reason).map(d => d.change);
  const pending = decisions.filter(d => !d.reason).map(d => d.change);
  const rounds = arm.evidence.rounds.map(({ verified }, i) => ({
    scored: supported.filter(c => verified.includes(c)),
    observed: supported.filter(c => arm.observations[i].observed.includes(c)),
    pendingScored: pending.filter(c => verified.includes(c)),
    blockedFindings: arm.blocked[i],
    unresolvedFindings: arm.scores.unresolved[i],
  }));
  const stable = key => supported.filter(c => rounds.every(r => r[key].includes(c)));
  const stableScored = stable('scored'), stableObserved = stable('observed');
  return { supported, pending, rounds, stableScored, stableObserved,
    accepted: arm.accepted && supported.length > 0 && !pending.length &&
      stableScored.length === supported.length && !arm.observationConflicts.length };
}
