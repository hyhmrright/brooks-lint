import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { diagnose, inventory, compareRounds, normalize, replayInventory } from './behavior-inventory.mjs';
import { inventoryPanel } from './go-inventory.mjs';
import { replayMatches } from './match-witnesses.mjs';

test('Construct an order-independent inventory without losing controls or independent causes', () => {
  const { independent } = replayInventory();
  const project = inventoryPanel[0];
  assert.equal(independent.length, 3);
  for (const [id, from, to, call, value, setup] of project.probes) {
    const group = independent.find(g => g.id === id);
    assert.equal(group.source, project.commit);
    assert.deepEqual(group.patch, [from, to]);
    assert.ok(group.examples.some(e => e.setup === setup && e.call === call && e.baseline === value));
  }
  assert.deepEqual(independent.flatMap(g => g.examples.map(e => e.outcome)).sort(),
    ['covered', 'current', 'escape', 'escape', 'escape', 'escape']);
});

test('Never group on an operator name, patch or output alone', () => {
  const row = { source: 'a'.repeat(40), mutationHash: '0'.repeat(64), testHash: '1'.repeat(64),
    args: ['call()'], patch: ['a', 'b'], id: 'rule', outcome: 'escape', baselinePassed: true, baseline: 1, changed: 2 };
  const rows = [row, { ...row, source: 'b'.repeat(40) }, { ...row, testHash: '2'.repeat(64) },
    { ...row, mutationHash: '3'.repeat(64) }, { ...row, id: 'different' }, { ...row, setup: 'init()' }];
  assert.equal(inventory(rows).length, 5);
  assert.deepEqual(inventory(rows), inventory(rows.reverse()));
  assert.throws(() => inventory([row, { ...row, changed: 3 }]), /conflicting/);
  assert.throws(() => inventory([row, { ...row, args: ['other()'], outcome: 'covered', assertion: 'Test' }]), /suite outcomes/);
});

test('Count duplicate evidence once, split independent paths, and withhold disputed scores', () => {
  const { groups, projects, raw, pairs } = replayInventory().panels[1];
  const { runs } = replayMatches()[1];
  assert.deepEqual([raw, pairs], [0, 6]);
  assert.deepEqual(projects.map(p => [p.same, p.withheld]), [[0, 0], [1, 0]]);
  const { results } = runs[0];
  const clean = normalize(groups, results);
  assert.equal(clean.findings.length, 3);
  assert.equal(clean.findings.flatMap(f => f.refs).length, 5);
  assert.equal(clean.score, 85);
  const duplicate = { ...results[0], finding: 99 };
  assert.equal(normalize(groups, [...results, duplicate], 'strict').score, 76);
  for (const change of [{ severity: 'suggestion' }, { status: 'mismatch' }]) {
    const disputed = normalize(groups, [...results, { ...duplicate, ...change }]);
    assert.equal(disputed.score, null);
    assert.equal(disputed.held.length, 2);
    assert.equal(disputed.findings.length, 2);
  }
  assert.equal(normalize(groups, []).score, null);
  assert.throws(() => normalize([], results), /Unknown evidence/);
  assert.throws(() => compareRounds(groups, [runs[0], runs[0], runs[2]]));
  assert.deepEqual(projects[1].rounds.map(r => r.score), [85, 85, 80]);
});

test('Keep frozen coverage separate from later verification and retain the incorrect decode prediction', () => {
  const { panels } = replayInventory();
  const [repeat, blind] = panels.slice(2);
  assert.deepEqual([repeat.frozenMatches, blind.frozenMatches], [10, 0]);
  const examples = panel => panel.projects.flatMap(p => p.rounds.flatMap(r => r.findings.flatMap(f => f.refs)));
  assert.deepEqual(panels.map(p => examples(p).length), [13, 19, 25, 9]);
  assert.deepEqual(repeat.projects.map(p => [p.same, p.withheld]), [[1, 0], [0, 0]]);
  assert.deepEqual(repeat.projects[0].rounds.map(r => r.score), [70, 95, 70]);
  assert.deepEqual(blind.targets[0].target, ['warning', 'warning', null]);
  assert.deepEqual(blind.targets[0].control, [null, null, null]);
  const [{ rounds, same, withheld }] = blind.projects;
  assert.deepEqual([same, withheld], [0, 2]);
  assert.deepEqual(rounds.map(r => r.score), [80, 85, null]);
  assert.deepEqual(rounds[2].held.map(r => [r.status, r.observed]), [['mismatch', { before: '01', after: '' }]]);
  const nfc = repeat.groups.find(g => g.id === 'normalization');
  assert.deepEqual(nfc.examples.map(e => [e.baseline, e.changed, e.outcome]), [[2, 0, 'escape']]);
});

test('Unlabelled report mode never guesses a missing call or borrows another source', () => {
  const { runs } = JSON.parse(readFileSync(new URL('../evals/codex/go-basex-reports.json', import.meta.url)));
  const { commit, answer } = runs[0];
  assert.equal(diagnose({ commit, answer }).score, 80);
  const unknown = diagnose({ commit, answer: answer.replaceAll('e.Encode([]byte{1})', 'e.Encode([]byte{7})') });
  assert.equal(unknown.score, null);
  assert.deepEqual(unknown.held.map(h => h.status), ['unresolved', 'unresolved']);
  assert.throws(() => diagnose({ commit: '0'.repeat(40), answer }), /Unknown/);
});
