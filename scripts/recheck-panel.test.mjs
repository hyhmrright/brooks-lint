import assert from 'node:assert/strict';
import test from 'node:test';
import { reference } from './recheck-execute.mjs';
import { assess, extract, ledger } from './recheck-ledger.mjs';
import { panel, replay } from './recheck-panel.mjs';

const cases = panel();
test('the two clamp contracts disagree on reversed and omitted bounds', () => {
  assert.equal(reference(0, [-2, -1]), -2);
  assert.equal(reference(1, [-2, -1]), -1);
  assert.equal(reference(0, [2, 3, 1]), 3);
  assert.equal(reference(1, [2, 3, 1]), 'ValueError');
  assert.deepEqual(extract('`[66,[2,3,1],"ValueError"]`', 0), [null]);
  assert.deepEqual(extract('`[66,[2,3,1],"ValueError"]`', 1), [[66, [2, 3, 1], 'ValueError']]);
  for (const t of ['`[404,[true,1],0]`', '`[404,[2,1e999],0]`', '`[404,[f(),2],2]`']) {
    assert.deepEqual(extract(t, 0), [null]);
  }
});

test('previous surviving edits require unchanged outputs and a fresh passing scoped suite', () => {
  const m = structuredClone(cases[0].matrix);
  assert.equal(replay(m), 12);
  const r = m.rows.find(row => row.legacy.includes(0));
  r.caught = true;
  assert.throws(() => replay(m));
  r.caught = false;
  r.delta[0] = 888;
  assert.throws(() => replay(m));
  assert.deepEqual(cases[0].previous.map(p => p.rawSpread), [25, 30]);
  assert.ok(cases[0].previous.every(p => p.same && !p.spread));
});

test('never credit an incorrect expected value even when a separate witness exists', () => {
  const p = cases[0];
  const probe = [404, [-2, -1], -1];
  const plan = ledger(p.matrix, 0);
  assert.equal(plan.verify(probe).status, 'wrong expected');
  assert.ok(p.matrix.rows.some(r => !r.caught && r.after.includes('abs(lower)') &&
    JSON.stringify(r.panels[0].witness) === '[[0,-1],-1,0]'));
  assert.deepEqual(p.adjudicated.guided.rounds[0].rejected, [[probe]]);
  assert.equal(p.adjudicated.accepted, false);
});

test('only one demonstrably linked surviving edit can resolve a default or raise citation', () => {
  const m = structuredClone(cases[1].matrix);
  const probe = [67, [0, 1, -1], 'ValueError'];
  assert.equal(ledger(m, 1).verify(probe).status, 'unmatched');
  assert.equal(ledger(m, 1, true).verify(probe).status, 'linked assertion');
  assert.equal(ledger(m, 1, true).verify([68, ...probe.slice(1)]).status, 'unmatched');
  const row = m.rows.find(r => r.after === 'False');
  m.rows.push({ ...row, after: 'alternate' });
  assert.equal(ledger(m, 1, true).verify(probe).status, 'unmatched');
});

test('a missing observation cannot be copied across rounds or hidden by equal totals', () => {
  const matrix = structuredClone(cases[0].matrix);
  const rows = matrix.rows.filter(r => !r.caught).slice(0, 2);
  const empty = { count: 0, witness: null, digest: '0'.repeat(64) };
  rows[0].panels[0] = empty;
  rows[1].panels[1] = empty;
  const r = assess(ledger({ ...matrix, rows }, 0), [[], [], []]);
  assert.deepEqual(r.scores, [95, 95, 90]);
  assert.deepEqual(r.collisions, [[1, 2]]);
  assert.equal(r.missing.length, 2);
  assert.equal(r.same, false);
});

test('discovery, measured coverage, repair sensitivity and unresolved evidence stay separate', () => {
  assert.deepEqual(cases.map(p => p.primary.guided.spread), [5, 10]);
  assert.deepEqual(cases.map(p => p.primary.controls), [5, 6]);
  assert.deepEqual(cases[1].primary.blind.collisions, [[1, 3]]);
  assert.deepEqual(cases.map(p => p.primary.guided.union.length), [15, 4]);
  assert.deepEqual(cases.map(p => p.adjudicated.afterRepair), [0, 4]);
  assert.equal(cases[1].adjudicated.unknown, 1);
  for (const { primary, adjudicated } of cases) {
    assert.equal(primary.stableLost.length, 1);
    assert.equal(primary.afterRepair, 0);
    assert.deepEqual(primary.lost, []);
    assert.deepEqual(primary.absent, []);
    assert.ok(adjudicated.guided.same && !adjudicated.guided.spread);
    assert.equal(adjudicated.accepted, false);
  }
});
