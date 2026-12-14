import test from 'node:test';
import assert from 'node:assert/strict';
import { generate } from './probe-grid.mjs';
import { examples, history, panel, reconcile, records, witness } from './verified-text-panel.mjs';

test('preserve ranges when removing the literal dash and escape individual characters', () => {
  const regex = generate('pattern = re.compile("[^a-z0-9.-]")');
  assert.ok(regex.rows.some(r => r.replacement === 'pattern = re.compile("[^a-z0-9.]")'));
  assert.ok(!regex.rows.some(r => r.replacement.includes('az0-9')));
  const chars = generate('marks = "a\\tb"');
  assert.equal(chars.rows.length, 3);
  assert.ok(chars.inputs.some(([word]) => word === 'a\tb'));
  assert.ok(chars.rows.some(r => r.replacement === 'marks = "ab"'));
  assert.equal(generate('if (a && b || c) {').rows.length, 0);
  assert.equal(generate('if (a && (b && c)) {').rows.length, 0);
  assert.equal(generate('chars = "a" + "b"').rows.length, 0);
});

test('parse template strings and preserve multiple claims without accepting bad argument types', () => {
  const row = [5, ['/a/', '/a'], '/a/', '/a', ' && x !== `${root}/`', ''];
  const span = '`' + JSON.stringify(row) + '`';
  assert.deepEqual(records(2, span + ' also ' + span), [row, row]);
  assert.deepEqual(examples(2, 'Unscored ' + span.replaceAll('`' + '$', '\\`' + '$')), [row]);
  assert.equal(witness(1, '`[2,["a","\\\\1"],"x","y"]`'), null);
  assert.equal(witness(2, '`[2,["a",false],"x","y"]`'), null);
  assert.equal(witness(0, '`[2,[{}],"x","y"]`'), null);
});

test('output-only candidates remain pending and collisions preserve grouping and severity', () => {
  const edit = { line: 1, promise: 'abc', replacement: 'ac', change: 'drop b',
    group: 'letter', delta: { 0: 'ac' }, failures: 0 };
  const matrix = { inputs: [['abc']], baseline: ['abc'], rows: [edit], budget: 1 };
  const partial = [1, ['abc'], 'abc', 'ac'];
  const full = [...partial, 'b', ''];
  const finding = { records: [partial], symptom: 'first', severity: 'warning', riskCode: 'T5' };
  const exact = { ...finding, records: [full] };
  const result = reconcile(matrix, [[finding], [{ ...finding, symptom: 'second' }], [exact],
    [{ ...exact, severity: 'critical' }], [{ ...exact, symptom: 'different wording' }]], [85, 85, 85, 85, 85]);
  assert.deepEqual(result.rounds[0].candidates, ['drop b']);
  assert.deepEqual(result.rounds[0].verified, []);
  assert.deepEqual(result.rounds[2].sourceOnly, []);
  assert.equal(result.conflicts.length, 9);
  assert.ok(!result.conflicts.some(([a, b]) => a === 3 && b === 5));
  matrix.rows.push({ ...edit, failures: 1, change: 'blocked' });
  assert.deepEqual(reconcile(matrix, [[finding]], [85]).rounds[0].candidates, []);
});

test('retain earlier evidence once without granting fresh credit or accepting stale edits', () => {
  const rounds = [['a', 'a'], ['b'], ['a']].map(verified => ({ verified }));
  const timeline = history(['a', 'b', 'c'], rounds);
  assert.deepEqual(timeline[0].fresh, ['a']);
  assert.deepEqual(timeline[1].carried, ['a']);
  assert.deepEqual(timeline[2], { fresh: [], carried: ['b'], firstSeen: { a: 1, b: 2 }, generatedOnly: ['c'] });
  assert.throws(() => history(['b'], rounds), assert.AssertionError);
});

test('cross-language source evidence stays separate from both autonomous review arms', () => {
  const { matrices, results } = panel();
  assert.deepEqual(matrices.map(m => [m.size, m.rows.length, m.rows.filter(r => r.failures).length]),
    [[252, 21, 11], [102, 10, 5], [105, 8, 6]]);
  assert.deepEqual(results.map(({ blind: b }) => [b.raw, b.signatures.any.length, b.signatures.stable.length]),
    [[[85, 85, 80], 10, 0], [[65, 60, 70], 4, 1], [[80, 90, 95], 2, 0]]);
  assert.deepEqual(results[0].blind.evidence.conflicts, [[1, 2]]);
  assert.deepEqual(results[0].blind.evidence.rounds.map(r => r.verified.length), [0, 10, 2]);
  assert.deepEqual(results.map(({ checklist: c }) => [c.raw, c.signatures.any.length, c.signatures.stable.length]),
    [[[90, 80, 80], 10, 0], [[65, 75, 75], 5, 1], [[100, 95, 100], 1, 0]]);
  assert.deepEqual(results[0].checklist.evidence.rounds.map(r => r.verified.length), [10, 0, 10]);
  assert.deepEqual(results[2].checklist.observationConflicts, [[1, 3]]);
  assert.deepEqual(results[2].checklist.observations.map(o => o.outside.length), [1, 1, 2]);
  assert.deepEqual(results[2].checklist.scores.scores, [50, 50, 50]);
  assert.equal(results[2].checklist.accepted, false);
  for (const { blind, checklist, history: timeline } of results) {
    assert.deepEqual(blind.evidence.inventory, checklist.evidence.inventory);
    assert.equal(timeline.length, 6);
    const hits = new Set([...blind.signatures.any, ...checklist.signatures.any]);
    assert.deepEqual(new Set(Object.keys(timeline.at(-1).firstSeen)), hits);
    assert.equal(hits.size + timeline.at(-1).generatedOnly.length, blind.evidence.inventory.length);
    assert.equal(blind.cover.missing.length, 0);
    assert.equal(blind.strengthened.rate, 100);
    assert.equal(blind.accepted, false);
    for (const arm of [blind, checklist]) {
      if (arm.evidence.conflicts.length || arm.scores.unresolved.some(Boolean)) assert.equal(arm.accepted, false);
    }
  }
});
