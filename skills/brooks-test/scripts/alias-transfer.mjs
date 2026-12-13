import assert from 'node:assert/strict';
import { stringClaim } from './token-recall.mjs';

// A report may group several counterexamples under one remedy. Keep their
// source finding and span numbers. Never turn extra spans into deductions.
export function witnesses(findings) {
  return findings.flatMap((finding, index) => {
    const spans = [...finding.symptom.matchAll(/`(\[[^\n`]*\])`/g)];
    const claims = spans.flatMap(([symptom], n) => {
      const row = stringClaim({ ...finding, symptom });
      return row ? [{ row, ref: [index + 1, n + 1] }] : [];
    });
    return claims.length ? claims : [{ row: null, ref: [index + 1, null] }];
  });
}

// Only source vocabularies enter this sweep. The comparison first uses
// the local vocabulary, then borrows spellings from independent parsers.
export function candidates(groups, peers = []) {
  const local = groups.flat();
  const values = new Set(local);
  for (const word of local) {
    values.add(word + 'x');
    values.add('x' + word);
    for (let n = 1; n < word.length; n++) {
      values.add(word.slice(0, n));
      values.add(word.slice(n));
    }
  }
  for (const word of peers.flat(2)) values.add(word);
  return [...values];
}

export function summarize(matrix, arms, tables, invalid, transfer = []) {
  const { groups, inputs, baseline, edits } = matrix;
  const kinds = ['alias', 'prefix', 'suffix', 'fragment'];
  const local = candidates(groups), borrowed = candidates(groups, tables);
  const claimed = arms.flat(2).filter(Boolean).map(c => c[0][0]);
  assert.deepEqual(inputs, [...new Set([...edits.map(e => e.witness), ...borrowed, ...transfer, ...claimed])]);
  const valid = values => values.length === inputs.length && values.every(x => typeof x === 'boolean' || x === invalid);
  assert.ok(valid(baseline));
  assert.equal(groups.length, 2);
  groups.forEach((words, i) => {
    for (const word of words) assert.equal(baseline[inputs.indexOf(word)], i === 0);
  });
  const policies = [true, false].flatMap(flag => ['omit', ...kinds].map(kind => [flag, kind]));
  assert.deepEqual(edits.map(e => [e.flag, e.kind, e.slot]),
    policies.flatMap(([flag, kind]) => (kind === 'omit' ? [0] : [0, 1]).map(slot => [flag, kind, slot])));
  const pairs = policies.map(([flag, kind]) => edits.filter(e => e.flag === flag && e.kind === kind));
  for (const pair of pairs) {
    const tokens = pair.flatMap(e => e.tokens);
    assert.equal(new Set(tokens).size, tokens.length);
    for (const e of pair) {
      assert.ok(e.tokens.length && valid(e.outputs) && Number.isSafeInteger(e.failures) && e.failures >= 0);
      const index = inputs.indexOf(e.witness);
      const omit = e.kind === 'omit';
      assert.equal(baseline[index], omit ? e.flag : invalid);
      assert.equal(e.outputs[index], omit ? invalid : e.flag);
    }
  }
  const open = edits.filter(e => !e.failures);
  const id = e => [e.kind, e.flag, e.slot];
  const detects = (e, args) => args.some(s => {
    const i = inputs.indexOf(s);
    assert.ok(i >= 0);
    return baseline[i] !== e.outputs[i];
  });
  function score(args) {
    const pass = e => e.failures || detects(e, args);
    const first = pairs.filter(pair => pass(pair[0])).length;
    const both = pairs.filter(pair => pair.every(pass)).length;
    return { first, both, total: pairs.length };
  }
  const byArm = arms.map(rounds => {
    const union = new Set(), assertions = new Set();
    const reviews = rounds.map(round => {
      const found = new Set();
      const claims = round.map(claim => {
        if (!claim) return { status: 'unsupported' };
        const [[s], original, changed] = claim;
        const i = inputs.indexOf(s);
        if (baseline[i] !== original) return { status: 'wrong baseline' };
        const matches = open.filter(e => e.outputs[i] === changed);
        if (matches.length) assertions.add(s);
        for (const e of matches) { union.add(e); found.add(e); }
        return { status: matches.length === 1 ? 'unique' : matches.length ? 'ambiguous' : 'outside',
          matches: matches.map(id) };
      });
      return { count: found.size, claims };
    });
    const remaining = open.filter(e => !union.has(e) && !detects(e, local));
    const missed = remaining.filter(e => !detects(e, borrowed));
    return { reviews, protection: score([...assertions]), union: [...union].map(id), withLocal: open.length - remaining.length,
      withPeers: open.length - missed.length, missed: missed.map(id) };
  });
  return { open: open.map(id), byArm, suite: score([]), local: score(local), borrowed: score(borrowed),
    partial: score(edits.filter(e => e.flag).map(e => e.witness)),
    targeted: score(edits.filter(e => !e.slot).map(e => e.witness)), transferred: score(transfer),
    full: score(edits.map(e => e.witness)) };
}
