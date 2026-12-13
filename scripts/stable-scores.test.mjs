import assert from 'node:assert/strict';
import { test } from 'node:test';
import { freeze, scoreInventory } from '../skills/brooks-test/scripts/score-inventory.mjs';
import { bundle, data, replay } from './stable-scores.mjs';
import { extract } from './source-decisions.mjs';

function sample(preset = 'balanced') {
  const { measurements, guided } = data();
  return bundle(measurements[0], guided.runs.slice(0, 3), preset);
}

test('Frozen scores use the preset, measured controls and stable IDs across permutations', () => {
  for (const [preset, expected] of [['strict', 84], ['balanced', 90], ['legacy-friendly', 94]]) {
    const { inventory, checks } = sample(preset);
    inventory.rows.reverse();
    checks[1].rows.reverse();
    const result = scoreInventory(inventory, checks);
    assert.equal(result.score, expected);
    assert.equal(result.range, 0);
    for (const round of result.rounds) {
      assert.deepEqual(round.ledger.map(f => f.id), ['literal', 'regexp']);
      assert.deepEqual(round.rejected.map(r => r.id), ['anchor']);
      assert.match(round.rejected[0].assertion, /test_abbrev_lf/);
    }
  }
});

test('Incomplete rounds, changed scope, stale bindings or missing assertion evidence fail closed', () => {
  for (const change of [
    (i, c) => c.pop(),
    (i, c) => { c[0].trace = c[1].trace; },
    (i, c) => c[0].rows.pop(),
    (i, c) => { c[0].rows[0].id = c[0].rows[1].id; },
    i => { i.preset = 'strict'; },
    i => { i.rows[0].args = ['other']; },
    i => { i.rows[1].testHash = 'a'.repeat(64); },
    i => { i.rows[1].mutationHash = i.rows[0].mutationHash; },
    i => { i.rows[2].assertion = ''; },
    i => { i.rows[0].baselinePassed = false; },
    i => { i.rows[0].contract = ''; },
  ]) {
    const { inventory, checks } = sample();
    change(inventory, checks);
    assert.throws(() => scoreInventory(inventory, checks));
  }
});

test('A score tie cannot conceal switched grades. A wrong escape output also withholds the score', () => {
  const { inventory, checks } = sample();
  for (const [i, check] of checks.entries()) {
    check.rows.find(r => r.id === (i ? 'literal' : 'regexp')).status = 'suggestion';
  }
  const tied = scoreInventory(inventory, checks);
  assert.equal(tied.range, 0);
  assert.equal(tied.score, null);
  assert.equal(tied.reason, 'grade disagreement');
  checks[0].rows[0].after += ' ';
  const wrong = scoreInventory(inventory, checks);
  assert.equal(wrong.score, null);
  assert.equal(wrong.range, null);
  assert.equal(wrong.rounds[0].errors[0].reason, 'output');
});

test('Additional evidence for the same obligation does not create a second deduction', () => {
  const { inventory, checks } = sample();
  const id = 'another-regexp';
  inventory.rows.push({ ...inventory.rows[0], id, args: ['alternate'], mutationHash: 'b'.repeat(64) });
  for (const check of checks) {
    check.inventoryHash = freeze(inventory).inventoryHash;
    check.rows.push({ ...check.rows.find(r => r.id === 'regexp'), id });
  }
  assert.equal(scoreInventory(inventory, checks).score, 90);
  checks[0].rows.at(-1).status = 'suggestion';
  assert.equal(scoreInventory(inventory, checks).score, null);
});

test('Extract distinct transitions by method and distinguish anchors from quoting', () => {
  const go = ['Add', 'Get'].map(name => 'func (c *Cache) ' + name + '() {\n  c.ll.MoveToFront(item)\n}').join('\n');
  assert.deepEqual(extract('lru/lru.go', go).map(r => r.id), ['promote-Add', 'promote-Get']);
  const ruby = '      pattern = /\\A#{Regexp.quote(pattern)}/';
  assert.deepEqual(extract('lib/abbrev.rb', ruby).map(r => r.id), ['literal', 'anchor']);
  assert.throws(() => extract('lib/abbrev.rb', ruby + '\n' + ruby));
  assert.throws(() => extract('lru/lru.go', go.replace('Get', 'Other')));
});

test('Replay both fresh and historical panels without pooling projects', () => {
  const result = replay(data());
  assert.deepEqual(result.fixed.map(r => r.score), [90, 70]);
  assert.deepEqual(result.historical.map(r => r.score), [75, 85]);
  assert.ok(result.fixed.every(r => r.range === 0));
  const reused = data();
  reused.guided.runs[0].trace_sha256 = reused.blind.runs[0].trace_sha256;
  assert.throws(() => replay(reused));
});
