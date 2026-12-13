// Bind untrusted positional answers to frozen prompts before scoring.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { freeze, scoreInventory } from '../skills/brooks-test/scripts/score-inventory.mjs';
import { archives, checklist, collect, compareBlind, discoveryPrompt, order, sourceInventory, verifyTrace } from './cross-language.mjs';
import { digest } from './codex-eval.mjs';
import { snapshot } from './test-upstream-blind.mjs';
import { change, extract } from './source-decisions.mjs';
import { transfer } from './stable-panel.mjs';

function read(name, pin) {
  const data = readFileSync(new URL('../evals/codex/stable-' + name + '.json', import.meta.url));
  assert.equal(digest(data), pin);
  return JSON.parse(data);
}

export function data() {
  return {
    measurements: read('measurements', '5483409749ccb3457d948e29211eccb49729460eeabf5400a67fdbd12e94dd75'),
    guided: read('guided', '7288147089a95984a3b774e3a249425dc2312d09e4ff00e2203666d12aa9cfef'),
    blind: read('blind', '3bc1883f6f7c7bcb3739e1a5eb53befbbe1e7c8ffc11fb17146a8b38ce9ef99f'),
  };
}

const obligations = {
  regexp: 'Apply a supplied regular expression to abbreviations.',
  literal: 'Treat string metacharacters literally.',
  anchor: 'Match a string prefix only at the beginning.',
  ambiguous: 'Exclude shared prefixes.',
  forward: 'Forward the array pattern to Abbrev.',
  'promote-Add': 'An update refreshes recency.',
  overwrite: 'An update replaces the stored value.',
  capacity: 'Admit entries up to the configured capacity.',
  'promote-Get': 'A hit refreshes recency.',
  oldest: 'Evict the least recently used entry.',
  'payload-removeElement': 'Removal reports the stored value to the callback.',
  length: 'Len returns the current entry count.',
  'payload-Clear': 'Clear reports each stored value to the callback.',
};

function contract({ id, source }) {
  if (id.startsWith('negative-')) return 'Preserve the requested ' + id.slice(9) + ' for negative values.';
  if (id.startsWith('threshold-')) return 'Select ' + id.slice(10) + ' at its exact scale.';
  if (id.startsWith('allow-')) return 'Accept a checksum-valid code of length ' + id.slice(6) + '.';
  if (id === 'checksum') return 'Reject an invalid check digit.';
  if (id === 'length' && source !== transfer[1].commit) return 'Reject unsupported lengths.';
  return obligations[id];
}

export function bundle(observations, runs, preset = 'balanced') {
  assert.deepEqual(runs.map(r => r.round), [1, 2, 3]);
  const inventory = { preset, rows: observations.map(row => ({
    ...row, obligation: row.id, contract: contract(row),
  })) };
  const { inventoryHash } = freeze(inventory);
  const checks = runs.map(run => {
    assert.equal(run.commit, observations[0].source);
    const sequence = order(observations, run.round);
    const rows = JSON.parse(run.answer).rows.map(vote => {
      assert.ok(Number.isInteger(vote.id) && sequence[vote.id - 1]);
      return { ...vote, id: sequence[vote.id - 1].id };
    });
    return { inventoryHash, trace: run.trace_sha256, rows };
  });
  return { inventory, checks };
}

function summarize(measurements, guided, blind) {
  return measurements.map((rows, index) => {
    const { inventory, checks } = bundle(rows, guided.runs.filter(r => r.index === index));
    const { score, range, rounds, reason, inventoryHash } = scoreInventory(inventory, checks);
    const open = blind.runs.filter(r => r.index === index).map(r => r.labels.flat());
    const controls = new Set(rows.filter(r => r.outcome === 'covered').map(r => r.id));
    const targets = new Set(rows.filter(r => r.outcome === 'escape').map(r => r.id));
    const overlap = open.map(proposals => ({
      hits: proposals.filter(id => targets.has(id)),
      alarms: proposals.filter(id => controls.has(id)),
      outside: proposals.filter(id => !controls.has(id) && !targets.has(id)),
    }));
    return { source: rows[0].source, inventoryHash, score, range, reason, overlap,
      scores: rounds.map(r => r.score), rejected: rounds.flatMap(r => r.rejected),
      errors: rounds.flatMap(r => r.errors), decisions: rows.length };
  });
}

export function replay({ measurements, blind, guided }, verification) {
  assert.equal(measurements.length, transfer.length);
  assert.equal(blind.guided, false);
  assert.equal(guided.guided, true);
  assert.equal(blind.model, guided.model);
  const traces = new Set();
  for (const archive of [blind, guided]) {
    assert.equal(archive.rounds, 3);
    assert.deepEqual(archive.runs.map(r => [r.index, r.round]), transfer.flatMap((_, i) => [[i, 1], [i, 2], [i, 3]]));
    for (const run of archive.runs) {
      const project = transfer[run.index];
      assert.equal(run.commit, project.commit);
      assert.ok(!traces.has(run.trace_sha256));
      traces.add(run.trace_sha256);
      if (!archive.guided) {
        assert.ok(run.reads.includes('brooks-test'));
        assert.equal(run.prompt_sha256, digest(discoveryPrompt(project)));
      } else assert.deepEqual(run.reads, []);
      if (verification) {
        const files = snapshot(verification.parent, project);
        if (archive.guided) assert.equal(run.prompt_sha256, digest(checklist(project, files, run.round)));
        const rows = measurements[run.index];
        assert.deepEqual(extract(files[0].path, files[0].content), rows.map(({ id, line, patch, args }) => ({ id, line, patch, args })));
        for (const row of rows) assert.equal(digest(change(files[0].content, row)), row.mutationHash);
        verifyTrace(run, archive.guided ? verification.guided : verification.blind, true);
      }
    }
  }
  const previous = archives();
  return { open: compareBlind(blind), fixed: summarize(measurements, guided, blind),
    historical: summarize(previous.measurements, previous.guided, previous.blind) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, parent, arg, directory] = process.argv.slice(2);
  if (mode === '--live' || mode === '--guided') {
    assert.equal(process.argv.length, 5);
    await collect(parent, arg, mode === '--guided', transfer);
  } else if (mode === '--example') {
    assert.ok(process.argv.length === 4 && ['ruby', 'go'].includes(parent));
    const { measurements, guided } = data();
    const index = parent === 'ruby' ? 0 : 1;
    console.log(JSON.stringify(bundle(measurements[index], guided.runs.filter(r => r.index === index)), null, 2));
  } else if (mode === '--inventory') {
    console.log(JSON.stringify(sourceInventory(parent, transfer), null, 2));
  } else {
    assert.ok(process.argv.length === 2 || (mode === '--verify' && process.argv.length === 6));
    console.log(JSON.stringify(replay(data(), mode && { parent, blind: arg, guided: directory }), null, 2));
  }
}
