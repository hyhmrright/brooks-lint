import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { adjudicate, commonAssertions, contracted, fresh, parse, retrospective } from './grammar-panel.mjs';
import { resolve } from './equivalence.mjs';

const projects = JSON.parse(readFileSync(new URL('../evals/codex/grammar95-projects.json', import.meta.url)));

test('common assertion requires a joint witness, even when every pair overlaps', () => {
  const rows = [{ 0: 1, 1: 1 }, { 1: 1, 2: 1 }, { 0: 1, 2: 1 }].map((delta, i) =>
    ({ group: 'g', change: String(i), failures: 0, delta }));
  const matrix = { inputs: [[0], [1], [2]], baseline: [0, 0, 0], rows };
  assert.deepEqual(commonAssertions(matrix).unsupported, ['g']);
  rows[0].delta[2] = 0;
  assert.deepEqual(commonAssertions(matrix).unsupported, ['g']);
  rows[0].delta[2] = 2;
  assert.deepEqual(commonAssertions(matrix).proofs,
    [{ group: 'g', args: [2], expected: 0, changes: ['0', '1', '2'] }]);
});

test('a required options object cannot mix modern and legacy keys', () => {
  const site = projects[1].rows[0];
  const claim = opts => contracted('mathClamp', JSON.stringify([[-1, opts], 0, -1, '??=', '||=']), site);
  assert.ok(claim({ min: 0 }));
  assert.ok(claim({ minimum: 0 }));
  for (const opts of [null, [], {}, { min: 0, maximum: 1 }, { min: '0' }, { other: 0 }]) assert.equal(claim(opts), null);
  assert.equal(parse('mathClamp', '[[-1,{"min":-0}],0,-1,"??=","||="]', site), null);
  assert.equal(parse('tickStep', '[[1,1,1],1,2,"count","0"]', projects[0].rows[0]), null);
});

test('bind equivalent expressions only at a unique site with observed outputs', async () => {
  const m = (await fresh()).matrices[1];
  const site = projects[1].rows[0];
  const check = (after, matrix = m, changed = 3) =>
    adjudicate('mathClamp', matrix, site, [m.inputs[0], 0, changed, site.promise, after]);
  const alias = 'min = min||minimum';
  assert.equal(resolve('mathClamp', m, site, [m.inputs[0], 0, 3, site.promise, alias]).status, 'unbound');
  assert.equal(check(alias).equivalent, true);
  assert.equal(check(alias, { ...m, rows: [...m.rows, m.rows[0]] }).status, 'unbound');
  assert.equal(check(alias, m, 2).change, undefined);
  for (const expr of ['min = min ?? minimum', 'min | |= minimum', 'min = max || minimum', 'min ||= minimum; run()']) {
    assert.equal(check(expr).change, undefined);
  }
  const equal = projects[1].rows[2];
  const flip = op => adjudicate('mathClamp', m, equal, [m.inputs[3], 1, 'RangeError', 'min > max', 'max ' + op + ' min']);
  assert.equal(flip('<=').status, 'blocked');
  assert.equal(flip('<').change, undefined);
});

test('retrospective adjudication retains prior edits and exposes remaining disagreement', () => {
  const results = retrospective();
  assert.deepEqual(results.map(({ primary, expanded }) =>
    [primary.verified.length, expanded.verified.length, expanded.blocked, expanded.unresolved]),
  [[3, 10, 0, [2, 1, 0]], [2, 8, 0, [0, 1, 0]], [1, 9, 1, [1, 0, 1]]]);
  assert.deepEqual(results[1].evidence.unsupported, ['tags', 'text']);
  assert.equal(results[1].expanded.equivalent, 1);
  assert.ok(results.every(r => !r.accepted));
  assert.ok(results[0].expanded.spread > results[0].control.spread);
});

test('identical tickStep scores hide different findings and a blocked claim', async () => {
  const { results: [ticks, clamp], matrices } = await fresh();
  assert.deepEqual(ticks.primary.raw, [80, 80, 80]);
  assert.deepEqual([ticks.primary.verified.length, ticks.expanded.verified.length, ticks.expanded.blocked], [0, 9, 1]);
  assert.notDeepEqual(ticks.duties[0], ticks.duties[2]);
  assert.equal(ticks.accepted, false);
  assert.equal(clamp.expanded.spread, 0);
  assert.deepEqual(clamp.expanded.unresolved, [1, 1, 1]);
  assert.equal(clamp.accepted, false);
  let blocked = 0;
  matrices.forEach((m, i) => {
    for (const row of m.rows.filter(r => r.failures)) {
      const site = projects[i].rows.find(s => s.line === row.line);
      for (const [k, changed] of Object.entries(row.delta)) {
        const claim = [m.inputs[k], m.baseline[k], changed, site.promise, row.replacement];
        assert.equal(adjudicate(projects[i].entry, m, site, claim).status, 'blocked');
        blocked++;
      }
    }
  });
  assert.equal(blocked, 34);
});

test('a repeat miss remains visible even after pooling all rounds', async () => {
  const [go, python, ts] = retrospective();
  assert.deepEqual(go.missing, []);
  assert.deepEqual(python.missing, []);
  assert.deepEqual(ts.missing, ['fraction']);
  const { results: [ticks, clamp] } = await fresh();
  assert.equal(ticks.missing.length, 9);
  assert.deepEqual(ticks.rounds.map(r => r.blocked.length), [0, 0, 1]);
  assert.equal(clamp.exclusion, 'Ambiguous options contract');
});

test('contract-aware runs keep later unseen variants pending despite full pooled coverage', async () => {
  const { results: [result], matrices: [matrix] } = await fresh({ paired: true });
  assert.deepEqual(result.primary.raw, [30, 60, 30]);
  assert.deepEqual(result.rounds.map(r => r.verified.length), [14, 7, 5]);
  assert.deepEqual(result.expanded.unresolved, [0, 1, 9]);
  assert.deepEqual(result.missing, []);
  assert.equal(result.accepted, false);
  assert.ok(result.expanded.spread > 11 && result.expanded.residualSpread === 45);
  assert.ok(matrix.inputs.every(([, o]) =>
    ('min' in o || 'max' in o) !== ('minimum' in o || 'maximum' in o)));
});
