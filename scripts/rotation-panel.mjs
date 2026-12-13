import { outcomePrompt } from './outcome-panel.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { analyzeBlind } from './portable-panel.mjs';
import { collect } from './cross-language.mjs';
import { parseReport } from './report-parse.mjs';
import { hash } from '../skills/brooks-test/scripts/portable-probes.mjs';
import { fingerprint } from '../skills/brooks-test/scripts/portable-obligations.mjs';
import { fullDrift, splitCandidates } from '../skills/brooks-test/scripts/diagnosis-drift.mjs';
import { rotateOutcomes } from '../skills/brooks-test/scripts/rotate-outcomes.mjs';

export function rotationPrompt(project) {
  return outcomePrompt(project) +
    ' Before writing, give each candidate a disposition in the Test Suite Map with the deciding assertion or surviving change.' +
    ' Use one T5 finding per independently fixable broken promise. Combine alternate witnesses for the same decision and corrective assertion.' +
    ' Immediately after the ID add one mechanism tag {omit}, {boundary}, {policy}, {interaction}, {type} or {other}.' +
    ' Use omit for a missing operation, boundary for a changed cutoff, policy for a wrong option or value,' +
    ' interaction for a conditional combination, type for static typing. Describe the exact counterexample, failing outcome and repair.' +
    ' Retain all independent issues outside the list. Do not score stylistic preferences or speculative edge cases.';
}

function load(name, pin) {
  const bytes = readFileSync(new URL('../evals/codex/rotation-' + name + '.json', import.meta.url));
  assert.equal(hash(bytes), pin);
  return JSON.parse(bytes);
}

const projects = load('projects', 'dc09b606d25559e5205b7e4a7eb603f6fcb250825cd1eb852ac946fd9d28d1e2');

export function samples() {
  const plans = load('plans', 'ef686706a16841637eb4112fa485140eed72ddd667bb0134b69cdfdedd1a9ea7');
  const domains = load('domains', 'a15842ab12a09c428802956e7fc8220d9fb1904e69730aac0f221f3276b8b470');
  const runs = load('evidence', 'a3e8e9d345e760f0f292c81471b2733a72046f74b68d51c4735bf9f13d14f348');
  return plans.map((project, i) => ({ project, domain: domains[i], evidence: runs[i] }));
}

export function rotation(seed = '2c90c67771e045e35f595fcf1a07796a43cf3b0dfe4e54b8cff39f976d5aea41') {
  return samples().map(b => ({ repo: b.project.repo, ...rotateOutcomes(b, fingerprint(b), seed) }));
}

export function replay(dir) {
  const data = load('reports', 'b37402cbdc666c0e725525405e77d6d5d76a0d12926d2e0dfb986d043044b6d8');
  return analyzeBlind(projects, data, dir, rotationPrompt).map((review, i) => {
    const reports = data.runs.filter(r => r.index === i).map((r, j) => ({
      findings: parseReport(r.answer, { mode: 'test' }).findings, score: review.scores[j].computed,
    }));
    const drift = fullDrift(reports, projects[i].rows.length);
    if (review.repo === 'iancoleman/strcase') {
      const matrix = load('strcase', 'dc69f8a3261f2ebf13a8ae16163aa23f283c0916b232ca66297e76351ec95b33');
      drift.splits = splitCandidates(drift.candidates, 2, reports[1].findings.length, matrix);
    }
    return { ...review, ...drift };
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, arg, model] = process.argv.slice(2);
  if (mode === '--discover') await collect(arg, model, false, projects, rotationPrompt);
  else {
    assert.ok(!mode || (mode === '--verify' && arg));
    console.log(JSON.stringify({ reviews: replay(arg), rotation: rotation() }, null, 2));
  }
}
