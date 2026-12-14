import assert from 'node:assert/strict';
import test from 'node:test';
import { load } from './equivalence-panel.mjs';
import { proposals } from './entry-candidates.mjs';
import { audit, challenge, study } from './entry-panel.mjs';

test('local data flow uses the adjacent guard and the same assigned variable', () => {
  const rows = ['if (value < floor) {', 'return floor;', 'if (value > cap) {', 'return floor;',
    'if key == "" {', 'key = q.Input', 'other = q.Output', 'ctx.Key = trim.Space(key)']
    .map((promise, i) => ({ promise, line: 10 + i }));
  const edits = proposals(rows);
  assert.deepEqual(edits.filter(r => r.after === 'floor || value').map(r => r.line), [11]);
  assert.ok(edits.some(r => r.replacement === 'if key == "" || key != q.Input {'));
  assert.ok(edits.some(r => r.replacement === 'ctx.Key = trim.Space(q.Input)'));
  assert.ok(!edits.some(r => r.after.includes('q.Output')));
  const duplicate = [{ line: 1, promise: 'x = mean(a, b, n) + mean(a, b, n)' }];
  assert.deepEqual(proposals(duplicate), []);
});

test('same scores can hide both duty drift and changes within a duty', () => {
  const rows = ['x', 'y', 'z'].map((change, i) =>
    ({ change, group: i === 2 ? 'b' : 'a', failures: 0, delta: { 0: false } }));
  const result = audit(rows, [['x', 'x'], ['y'], ['z'], ['x'], []], [20, 20, 20, null, null]);
  assert.deepEqual(result.collisions.map(c => c.differentDuties), [false, true, true]);
  assert.deepEqual(result.signatures[0].missing, ['b']);
  assert.deepEqual(result.stable, []);
  assert.deepEqual(result.missed, []);
  for (const row of [{ ...rows[0], failures: 1 }, { ...rows[0], delta: {} }]) {
    assert.throws(() => audit([row], [['x']], [20]));
  }
});

test('retrospective transfer preserves negative controls and records zero hits', () => {
  const semantic = load('semantic94-projects', 'ab8bed7df97aa4762c4a40d527c949c689e421da19ad0947cc4a4cb0acdb6fa0');
  const observed = load('semantic94-observations', 'f4f50936c6ad818ab79f6108ecf9700336c5247688b0e7c28cbf350d31a16e29');
  const contrast = load('contrast-projects', '399d372f269c4a54c98dbb58329ca9b51d904a4498bd242c9870cb3593297c82');
  const other = load('contrast-observations', '82d13b3c39c572c3b0e584ac84a8d4e9fedf3702eb526d9db14cfd0a733fe9af');
  const matrices = [...observed.slice(1), ...other];
  const survives = r => !r.failures && Object.keys(r.delta).length;
  const counts = [...semantic.slice(1), ...contrast].map((p, i) => {
    const r = challenge(p.rows, matrices[i]);
    return [p.entry, matrices[i].rows.filter(survives).length, r.generated.length, r.blockedProposals,
      r.before.covered, r.after.covered];
  });
  assert.deepEqual(counts, [
    ['simple_html_strip', 4, 0, 0, 3, 3], ['remap', 3, 1, 2, 3, 4], ['roundTo', 23, 5, 3, 4, 17],
    ['windowsReservedNameRegex', 6, 0, 0, 4, 4], ['normalizeUrl', 2, 0, 1, 10, 10],
  ]);
});

test('paired discovery cannot claim generated or archived hits as stable diagnoses', async () => {
  const { results } = await study();
  assert.deepEqual(results.map(r => [r.raw, r.fresh.any.length, r.fresh.stable.length,
    r.paired.any.length, r.paired.stable.length, r.retained.length, r.assisted.length]), [
    [[25, 50, 40], 16, 4, 17, 5, 24, 25],
    [[60, 55, 60], 3, 3, 9, 3, 16, 16],
    [[90, 85, 80], 4, 1, 6, 2, 11, 12],
  ]);
  const [ticks, clamp, chi] = results;
  assert.equal(ticks.fresh.stable.filter(c => c.startsWith('53:')).length, 2);
  assert.ok(ticks.normalizedSpread > 5);
  assert.equal(clamp.rawSpread, 5);
  assert.deepEqual(clamp.unresolved, [5, 6, 5]);
  assert.equal(chi.normalizedSpread, 0);
  assert.deepEqual(chi.fresh.collisions.map(c => c.differentDuties), [true, true, true]);
  assert.deepEqual(chi.experiment.after.gaps, ['escaping']);
  assert.deepEqual(results.map(({ experiment: e }) => [e.generated.length, e.blockedProposals,
    e.assertions.length, e.after.covered]), [[25, 2, 7, 18], [16, 4, 7, 14], [5, 1, 2, 4]]);
  for (const r of results) {
    assert.equal(r.accepted, false);
    assert.deepEqual(r.missing, []);
    assert.ok(r.retained.every(c => r.assisted.includes(c)));
  }
});
