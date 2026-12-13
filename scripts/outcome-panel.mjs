import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { collect } from './cross-language.mjs';
import { analyzeBlind } from './portable-panel.mjs';
import { parseReport } from './report-parse.mjs';
import { hash } from '../skills/brooks-test/scripts/portable-probes.mjs';
import { fingerprint } from '../skills/brooks-test/scripts/portable-obligations.mjs';
import { challenge } from '../skills/brooks-test/scripts/outcome-challenge.mjs';
import { drift } from '../skills/brooks-test/scripts/diagnosis-drift.mjs';
import { sourcePrompt } from './source-panel.mjs';

export function outcomePrompt(project) {
  const inventory = project.rows.map(({ line, promise }, i) => 'O' + (i + 1) + ' L' + line + ' ' + promise);
  return sourcePrompt({ ...project, lines: project.rows.map(r => r.line) }) +
    ' Review these candidate obligations against the contract. They may be incomplete or inapplicable. ' +
    inventory.join(' | ') + '. For each finding start its Symptom text with exactly one bracketed ID such as [O1] ' +
    'for the primary candidate, or [OTHER] for an unmapped issue. Retain independent findings even when IDs repeat. ' +
    'For each candidate check both outcomes, interactions and the smallest distinguishing input. ' +
    'Group examples of the same broken promise and repair before scoring. Never score an ID on its own.';
}

function load(name, pin) {
  const bytes = readFileSync(new URL('../evals/codex/outcome-' + name + '.json', import.meta.url));
  assert.equal(hash(bytes), pin);
  return JSON.parse(bytes);
}

const projects = load('projects', 'c856bbbbdf11c6f1338d8b0813ed241a4653606874cfc37b8f9fe315b2ad7910');

export function bundles() {
  const domains = load('domains', 'c40d4439565d22db2cb523b0c5dc5b96ef2d62fd23d7d1874b1512b579bb9bc1');
  const runs = load('evidence', '46733c017e76856af2515b996652cba1005bc43b540588a8c43e395162442a83');
  return projects.map((project, i) => ({ project, domain: domains[i], evidence: runs[i] }));
}

export function controls() {
  return bundles().map(bundle => ({ repo: bundle.project.repo, ...challenge(bundle, fingerprint(bundle)) }));
}

// Literal evidence only. Never run report expressions or infer a match from an ID alone.
export function zeroWitness(report, bundle) {
  const { domain, evidence, project } = bundle;
  assert.equal(project.entry, 'duration_iso_string');
  const index = domain.cases.findIndex(([us]) => us === 0);
  const result = evidence.results[1];
  assert.equal(result.mutation, project.rows[0].edits.hidden.mutation);
  if (index < 0 || result.outputs[index] === evidence.baseline[index] ||
      result.outputs.slice(0, domain.selected).some((x, i) => x !== evidence.baseline[i])) return false;
  const expected = ['<', '<=', 'datetime.timedelta(0)', evidence.baseline[index], result.outputs[index]];
  return report.findings.some(({ symptom, riskCode }) => {
    if (riskCode !== 'T5' || !symptom.startsWith('[O1]')) return false;
    const tokens = [...symptom.matchAll(/`([^`\n]+)`/g)].map(m => m[1]);
    return expected.every((token, i) => tokens[i] === token);
  });
}

export function replay(dir) {
  const data = load('reports', '60fbd97bd19650a31afdb52ab3c24c9d70f39698fc45593b082d96128a66d380');
  const reviews = analyzeBlind(projects, data, dir, outcomePrompt);
  const samples = bundles();
  return reviews.map((review, i) => {
    const reports = data.runs.filter(r => r.index === i).map((r, j) => ({
      findings: parseReport(r.answer, { mode: 'test' }).findings, score: review.scores[j].computed,
    }));
    return { ...review, ...drift(reports, projects[i].rows.length),
      zeroWitnesses: review.entry === 'duration_iso_string' ? reports.map(r => zeroWitness(r, samples[i])) : undefined };
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, arg, model] = process.argv.slice(2);
  if (mode === '--discover') await collect(arg, model, false, projects, outcomePrompt);
  else {
    assert.ok(!mode || (mode === '--verify' && arg));
    console.log(JSON.stringify({ reviews: replay(arg), comparison: controls() }, null, 2));
  }
}
