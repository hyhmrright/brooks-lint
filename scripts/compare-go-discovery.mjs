/** Offline comparison of scored obligations on original and strengthened suites. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { digest } from './codex-eval.mjs';
import { replayUpstream } from './test-upstream-blind.mjs';
import { guardedProjects } from './go-transfer.mjs';

const read = (name, hash) => {
  const bytes = readFileSync(new URL('../evals/codex/go-' + name + '.json', import.meta.url));
  if (hash) assert.equal(digest(bytes), hash);
  return JSON.parse(bytes);
};

export function checkGuards(original, guarded) {
  const projects = guardedProjects();
  assert.equal(guarded.length, projects.length);
  for (const [i, { commit, control, failure }] of projects.entries()) {
    const prior = original.filter(row => row.source === commit && row.id === control);
    assert.equal(prior.length, 1);
    assert.equal(prior[0].outcome, 'escape');
    assert.match(guarded[i].testHash, /^[a-f0-9]{64}$/);
    assert.notEqual(guarded[i].testHash, prior[0].testHash);
    assert.deepEqual(guarded[i], { ...prior[0], testHash: guarded[i].testHash, outcome: 'covered',
      assertion: failure.name + ' at ' + failure.location });
  }
}

export function compareDiscovery(before, after, guarded) {
  checkGuards(read('transfer-measurements', '6284e2673daf49e5aa18456c37693f296b10a484975d0831db12b57efd320654'),
    read('guarded-measurements', '675e4e84afd2378edf5a8f3e4c387c65d55d991fcbde1900c2eb7a8e27482b1c'));
  const traces = new Set();
  const panels = [before, after, guarded].map((archive, i) => {
    assert.equal(archive.interactions, true);
    assert.equal(archive.model, before.model);
    assert.equal(archive.reasoning, before.reasoning);
    const result = replayUpstream(archive, undefined, i === 2 ? 'guarded' : 'transfer');
    for (const { trace_sha256 } of archive.runs) {
      assert.ok(!traces.has(trace_sha256), 'Reused session');
      traces.add(trace_sha256);
    }
    return result;
  });
  const count = values => values.filter(Boolean).length;
  const projects = panels[0].rows.map(({ repo }, index) => {
    const rows = panels.map(panel => panel.rows[index]);
    assert.ok(rows.every(row => row.repo === repo));
    return { repo, rounds: before.rounds, before: count(rows[0].target), after: count(rows[1].target),
      guardedAlarms: count(rows[2].target), controlAlarms: rows.map(row => count(row.control)) };
  });
  return { projects, stability: panels.map(({ pairs, sameDiagnoses, ties, differentTies, meanGap }) =>
    ({ pairs, sameDiagnoses, ties, differentTies, meanGap })) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(compareDiscovery(read('transfer-reports'), read('boundary-reports'),
    read('guarded-reports')), null, 2));
}
