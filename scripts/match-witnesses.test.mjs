import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { compareGuides } from './guide-pair.mjs';
import { independent, followup } from './go-independent.mjs';
import { fidelity } from './go-fidelity.mjs';
import { matchReport, matchWitness, recurring, replayMatches } from './match-witnesses.mjs';

const read = name => JSON.parse(readFileSync(new URL('../evals/codex/' + name + '.json', import.meta.url)));

test('Paired guides preserve case order and count output errors separately from verdicts', () => {
  const archive = read('guide-pair-checks');
  const [old, current] = compareGuides(archive);
  assert.deepEqual(old.outputErrors, [{ round: 3, id: 'cr' }]);
  assert.deepEqual(current.outputErrors, []);
  for (const arm of [old, current]) {
    assert.equal(arm.predictions, 18);
    assert.deepEqual(arm.dispositionErrors, []);
    assert.deepEqual(arm.disputes, []);
  }
  archive.runs[1].rows[0].after += ' ';
  archive.runs[1].rows[1].status = 'warning';
  const changed = compareGuides(archive)[1];
  assert.deepEqual(changed.outputErrors, [{ round: 1, id: 'reset' }]);
  assert.deepEqual(changed.dispositionErrors, [{ round: 1, id: 'reset-late' }]);
  assert.deepEqual(changed.disputes, ['reset-late']);
});

test('Reject missing, duplicated or swapped guide sessions', () => {
  for (const mutate of [
    a => a.runs.pop(),
    a => { a.runs[0].trace = a.runs[1].trace; },
    a => { a.runs[1].prompt = a.runs[0].prompt; },
    a => { a.runs[1].rows[1].id = 1; },
  ]) {
    const archive = read('guide-pair-checks');
    mutate(archive);
    assert.throws(() => compareGuides(archive));
  }
});

test('New measurement inputs reproduce the reviewed patches and setup', () => {
  for (const [project, name] of [[independent, 'independent'], [followup(fidelity)[0], 'followup']]) {
    const rows = read('go-' + name + '-measurements');
    assert.deepEqual(rows.map(r => [r.id, ...r.patch, ...r.args, r.baseline, ...(r.setup ? [r.setup] : [])]), project.probes);
    assert.ok(rows.every(r => r.source === project.commit && r.baselinePassed));
  }
});

test('Match the original annotations without selecting by predicted values or report labels', () => {
  const [original, repeat] = replayMatches();
  assert.deepEqual(original.counts, { verified: 12, mismatch: 3, unresolved: 1 });
  assert.equal(original.frozenMatches, 15);
  assert.equal(repeat.frozenMatches, 11);
  assert.deepEqual(repeat.counts, { verified: 18, unresolved: 1 });
  assert.deepEqual(repeat.projects.flatMap(p => p.obligations.filter(o => o.consistent).map(o => o.id)),
    ['lower-digit', 'empty-left-runes', 'empty-right-runes', 'utf16']);
  assert.equal(repeat.discovery.sameDiagnoses, 0);
  assert.deepEqual(repeat.discovery.rows.flatMap(r => r.target), Array(6).fill('warning'));
  assert.deepEqual(repeat.discovery.rows.flatMap(r => r.control), Array(6).fill(null));
  const run = read('go-fidelity-reports').runs[0];
  const catalog = read('go-witnesses');
  const changed = { commit: run.commit, answer: run.answer.replace('"after":"a2b"', '"after":"a2B"') };
  const [result] = matchReport(changed, catalog);
  assert.equal(result.id, 'lower-digit');
  assert.equal(result.status, 'mismatch');
  assert.throws(() => matchReport(run, [...catalog, { ...catalog[0], testHash: 'other' }]));
});

test('No fallback to a similar call, different setup, ambiguous change or executable expression', () => {
  const row = read('go-witnesses')[1];
  const context = 'Move lookup before trimming after ' + row.setup;
  const match = (call, evidence, rows = [row]) => matchWitness(row.source, row.testHash, call, evidence, rows);
  assert.equal(match(row.args[0], context), row);
  assert.equal(match(row.args[0], 'Move lookup before trimming'), null);
  assert.equal(match(row.args[0], row.setup), null);
  assert.equal(match(row.args[0], 'Trim before lookup after ' + row.setup), null);
  assert.equal(match(row.args[0], context + ' ConfigureAcronym(key, val)'), null);
  assert.equal(match(row.args[0], context, [row, row]), null);
  assert.equal(match(row.args[0].replace(' PostgreSQL ', 'PostgreSQL'), context), null);
  assert.equal(match(row.args[0] + '; other()', context), null);
  assert.equal(match(row.args[0], context, [{ ...row, source: 'other' }]), null);
});

test('Repeated examples do not replace an absent round or conceal a grade or output dispute', () => {
  const item = { id: 'example', severity: 'warning', status: 'verified' };
  const rounds = [1, 2, 3].map(round => ({ round, results: [item] }));
  rounds[0].results.push(item);
  rounds[2].results = [];
  assert.deepEqual(recurring(rounds), [{ id: 'example', support: 2, consistent: false }]);
  for (const change of [{ severity: 'suggestion' }, { status: 'mismatch' }]) {
    rounds[2].results = [{ ...item, ...change }];
    assert.equal(recurring(rounds)[0].consistent, false);
  }
});
