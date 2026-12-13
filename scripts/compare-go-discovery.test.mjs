import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { checkGuards, compareDiscovery } from './compare-go-discovery.mjs';

const read = name => JSON.parse(readFileSync(new URL('../evals/codex/go-' + name + '.json', import.meta.url)));
const reports = () => ['transfer', 'boundary', 'guarded'].map(name => read(name + '-reports'));

test('Reversed inputs and counting units recover targets without flagging the new assertions', () => {
  const { projects, stability } = compareDiscovery(...reports());
  assert.deepEqual(projects.map(p => p.before), [1, 3, 0]);
  assert.deepEqual(projects.map(p => p.after), [3, 3, 3]);
  assert.ok(projects.every(p => !p.guardedAlarms && p.controlAlarms.every(n => n === 0)));
  assert.deepEqual(stability.slice(0, 2).map(s => s.sameDiagnoses), [1, 4]);
  assert.equal(stability[1].differentTies, 5);
});

test('A repeated target after repair counts as an alarm, a different branch does not', () => {
  const [before, after, guarded] = reports();
  const group = guarded.runs.find(r => r.index === 1 && r.round === 1).labels[0];
  assert.deepEqual(group, ['spaces-inline']);
  group[0] = 'spaces';
  assert.equal(compareDiscovery(before, after, guarded).projects[1].guardedAlarms, 1);
});

test('Discovery requires distinct sessions, matching settings and the correct test variant', () => {
  const [before, after, guarded] = reports();
  assert.throws(() => compareDiscovery(before, before, guarded), /Reused session/);
  assert.throws(() => compareDiscovery(before, guarded, after));
  assert.throws(() => compareDiscovery(before, { ...after, model: 'other' }, guarded));
  assert.throws(() => compareDiscovery(before, after, { ...guarded, interactions: false }));
});

test('A guard must catch the identical mutation and witness at the added assertion', () => {
  const original = read('transfer-measurements');
  for (const change of [{ mutationHash: original[1].mutationHash + '0' }, { testHash: original[0].testHash },
    { args: ['other'] }, { outcome: 'escape' }, { assertion: 'other' }]) {
    const guarded = read('guarded-measurements');
    Object.assign(guarded[0], change);
    assert.throws(() => checkGuards(original, guarded));
  }
});
