import assert from 'node:assert/strict';
import { literalClaim } from './replay-rounds.mjs';

// The supported observation domain is one string argument. Keep all other
// findings in the report, including boolean passthrough and exception details.
export function stringClaim(finding) {
  return literalClaim(finding, 'single-string');
}

// This supplemental sweep knows only the positive vocabulary. No seed,
// permutation, witness, expression, test result or report is available here.
export function probes(words) {
  const values = new Set(['on', 'yes', 'true', 'ok', 'enabled', '1', 't', 'y']);
  for (const word of words) {
    values.add(word);
    values.add(word + 'x');
    values.add('x' + word);
    for (let i = 1; i < word.length; i++) {
      values.add(word.slice(0, i));
      values.add(word.slice(i));
    }
  }
  return [...values];
}

const families = ['prefix', 'suffix', 'fragment', 'alias'];
export function measure(matrix, arms, transfer = []) {
  const { words, baseline, inputs, edits } = matrix;
  const generated = probes(words);
  const expected = [...new Set([...edits.map(e => e.witness), ...generated, ...transfer,
    ...arms.flat(2).filter(Boolean).map(c => c[0][0])])];
  assert.deepEqual(inputs, expected);
  assert.ok(words.length >= 3 && new Set(words).size === words.length && words.every(w => typeof w === 'string' && w));
  const valid = a => a.length === inputs.length && a.every(v => typeof v === 'boolean' || v === 'ValueError');
  assert.ok(valid(baseline));
  const groups = [...words.map(w => 'omit:' + w), ...families];
  assert.deepEqual(edits.map(e => [e.group, e.slot]),
    groups.flatMap(g => (families.includes(g) ? [0, 1, 2] : [0]).map(n => [g, n])));
  for (const e of edits) {
    const i = inputs.indexOf(e.witness);
    assert.ok(Number.isSafeInteger(e.failures) && e.failures >= 0 && valid(e.outputs));
    assert.ok(typeof e.witness === 'string' && e.outputs[i] !== baseline[i]);
  }
  for (const name of families) {
    const variants = edits.filter(e => e.group === name);
    assert.equal(new Set(variants.map(e => e.expression)).size, 3);
    assert.equal(new Set(variants.map(e => JSON.stringify(e.outputs))).size, 3);
  }
  const open = edits.filter(e => !e.failures);
  const covered = (e, indices) => e.failures || indices.some(i => e.outputs[i] !== baseline[i]);
  function protection(indices) {
    const seen = groups.filter(g => edits.filter(e => e.group === g && !e.slot).every(e => covered(e, indices)));
    const robust = groups.filter(g => edits.filter(e => e.group === g).every(e => covered(e, indices)));
    return { seen: seen.length, robust: robust.length, total: groups.length };
  }
  const automatic = generated.map(s => inputs.indexOf(s));
  const byArm = arms.map(rounds => {
    const all = new Set();
    const perRound = rounds.map(round => {
      const hits = new Set();
      const claims = round.map(c => {
        if (!c) return { status: 'unsupported' };
        const [[s], original, changed] = c;
        const k = inputs.indexOf(s);
        if (baseline[k] !== original) return { status: 'wrong baseline' };
        const matches = open.filter(e => e.outputs[k] === changed);
        for (const e of matches) { all.add(e); hits.add(e); }
        return { status: matches.length === 1 ? 'unique' : matches.length ? 'ambiguous' : 'outside',
          matches: matches.map(e => [e.group, e.slot]) };
      });
      return { claims, hits: hits.size };
    });
    // Count only incremental hits. Keep generated assertions out of model recall.
    const added = open.filter(e => !all.has(e) && covered(e, automatic)).map(e => ({
      group: e.group, slot: e.slot, input: inputs[automatic.find(i => e.outputs[i] !== baseline[i])],
    }));
    const missed = open.filter(e => !all.has(e) && !covered(e, automatic)).map(e => [e.group, e.slot]);
    return { perRound, union: all.size, added, missed, remaining: missed.length };
  });
  return { open: open.length, byArm, suite: protection([]), sweep: protection(automatic),
    transfer: protection(transfer.map(s => inputs.indexOf(s))),
    targeted: protection(edits.filter(e => !e.slot).map(e => inputs.indexOf(e.witness))),
    controls: protection(edits.map(e => inputs.indexOf(e.witness))) };
}
