import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { collect } from './cross-language.mjs';
import { analyzeBlind } from './portable-panel.mjs';
import { parseReport } from './report-parse.mjs';
import { decisionCoverage } from '../skills/brooks-test/scripts/decision-coverage.mjs';
import { fingerprint, measure } from '../skills/brooks-test/scripts/portable-obligations.mjs';
import { prompt } from './ast-panel.mjs';
import { combined, entryPrompt } from './entry-replay.mjs';
import { entryInstructions, hash } from '../skills/brooks-test/scripts/portable-probes.mjs';

export function decisionPrompt(project) {
  const base = project.entry === 'withoutTrailingSlash' ? entryPrompt(project) :
    prompt(project) + ' ' + entryInstructions({ edits: [86, 89].map(line => ({ line })) });
  return base + ' Before drafting findings, list each public promise and the specific source decision that implements it. ' +
    'For each pair, try one faulty decision against all proposed examples. ' +
    'Keep boundary variations exposing that same fault under one finding when one corrective assertion addresses them. ' +
    'Split only with evidence of independently failing decisions or distinct promises. ' +
    'Check for an existing assertion that refutes each proposed fault. Recount final severities and verify the arithmetic.';
}

function load(name, pin) {
  const bytes = readFileSync(new URL('../evals/codex/decision-' + name + '.json', import.meta.url));
  if (pin) assert.equal(hash(bytes), pin, 'Panel drift');
  return JSON.parse(bytes);
}

const projects = load('projects', '7dd829c261187cd77a21951348246d3dafe1a43765b866836dd6b3f047afb206');

export function comparison() {
  const original = load('effects'), strengthened = load('strengthened');
  const mappings = load('mappings');
  const pins = [
    '10b27d7e97f6658ff7f244ade6d635ebe3bc58ec280990aecc8a604f67d0ddfd',
    '30be4fe83b2f0fbf2f5d09379c3bc07883ea807db1103a2675aa377baa3c590c',
    'd56044ae3e9cd7b5f678e878e7c7a7f221ce31cd371b217f94e29dca773ec2db',
  ];
  for (const key of ['plan', 'domain', 'expected']) assert.deepEqual(original[key], strengthened[key]);
  assert.deepEqual(original.variants.map(v => v.outputs), strengthened.variants.map(v => v.outputs));
  assert.equal(original.baseline.count + 1, strengthened.baseline.count);
  mappings.push({ ...mappings[1], scope: fingerprint(strengthened) });
  return [combined()[2], original, strengthened].map((run, i) => ({
    entry: run.plan.entry, tests: run.baseline.count, failures: run.variants.map(v => v.failed),
    signatures: measure(run, mappings[i].scope), decisions: decisionCoverage(run, mappings[i], pins[i]),
  }));
}

// Match literal witnesses only. Never evaluate report expressions.
export function delimiterWitness(finding, run) {
  if (finding.riskCode !== 'T5') return null;
  const tokens = [...finding.symptom.matchAll(/`([^`\n]+)`/g)].map(m => m[1]);
  const candidates = [];
  for (const [i, edit] of run.plan.edits.entries()) {
    if (edit.kind !== 'falsy' || run.variants[i].failed) continue;
    if (tokens.filter(t => t === edit.op).length !== 1) continue;
    const start = tokens.indexOf(edit.op);
    if (start < 0 || tokens[start + 1] !== edit.replacement) continue;
    for (const [j, [input, delimiter]] of run.domain.entries()) {
      if (delimiter === null || run.expected[j] === run.variants[i].outputs[j]) continue;
      const call = run.plan.entry + '(' + JSON.stringify(input) + ', { delimiter: ' + JSON.stringify(delimiter) + ' })';
      const expected = JSON.stringify(run.expected[j]), observed = JSON.stringify(run.variants[i].outputs[j]);
      const tail = tokens.slice(start + 2);
      if (tail.length >= 3 && tail[0] === call && tail[1] === expected && tail[2] === observed) {
        candidates.push({ mutation: edit.mutation, input: j });
      }
    }
  }
  return candidates.length === 1 ? candidates[0] : null;
}

export function replay(dir) {
  const data = load('reports', '58665083a5af4014840a66d59d24ce946bc84aa4dd5e07cfd7e5a0f1cd13f890');
  const reviews = analyzeBlind(projects, data, dir, decisionPrompt);
  const run = load('effects');
  assert.equal(fingerprint(run), load('mappings')[1].scope);
  reviews[1].matches = data.runs.filter(r => r.index === 1).map(r =>
    parseReport(r.answer, { mode: 'test' }).findings.map(f => delimiterWitness(f, run)).filter(Boolean));
  return reviews;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, arg, model] = process.argv.slice(2);
  if (mode === '--discover') await collect(arg, model, false, projects, decisionPrompt);
  else {
    assert.ok(!mode || (mode === '--verify' && arg));
    console.log(JSON.stringify({ comparison: comparison(), reviews: replay(arg) }, null, 2));
  }
}
