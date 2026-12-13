import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { digest } from './codex-eval.mjs';
import { prompt } from './ast-panel.mjs';
import { collect, verifyTrace } from './cross-language.mjs';
import { compare, history } from './transfer-reviews.mjs';
import { recheckReports } from '../skills/brooks-test/scripts/verified-obligations.mjs';

function read(name, pin) {
  const raw = readFileSync(new URL('../evals/codex/' + name + '.json', import.meta.url), 'utf8');
  if (pin) assert.equal(digest(raw), pin, 'Frozen artifact drift');
  return JSON.parse(raw);
}
const projects = read('behavior-projects').slice(2);
const plans = read('behavior-plans').slice(2);
const blindPrompt = p => prompt(p) +
  ' Before reporting, independently derive a list of observable obligations from the public contract. ' +
  'For each changed operation search for a minimal distinguishing input, then try to disprove it using the strongest existing test. ' +
  'Trace later transformations that can erase an intermediate difference. Check both directions of conversions separately. ' +
  'Include findings beyond this search. Do not execute code.';

export function observed() {
  return read('evidence-runs', '5a4dbea08e3834f56950aea7732d42aae572e6eec2693f54cb4339f96b0a7e3a');
}

// Link by exact site within the frozen source and suite. A caught mutation
// never clears the other hypotheses at a site.
export function reconcile(index, run) {
  const project = projects[index], plan = plans[index];
  assert.equal(run.repo, project.repo);
  assert.deepEqual([run.implementation, run.tests], Object.values(project.files));
  const reports = read('behavior-inventory').runs.filter(r => r.index === index + 2);
  assert.ok(reports.every(r => r.commit === project.commit));
  return recheckReports(plan, run, reports.map(r => ({ testHash: run.tests, report: r.answer })));
}

export function evaluate(directory) {
  const discovery = read('evidence-discovery', 'd92dd5053b7564fc379f25290a087739288abdb5a72515b5e5f7917bc5f1f9b6');
  const labels = read('evidence-labels', '1c4af775f40823477404797fe9ae35dce3e419f54fe3549c5cc46523569dccec');
  assert.equal(new Set(discovery.runs.map(r => r.trace_sha256)).size, 6);
  assert.deepEqual(discovery.runs.map(r => [r.index, r.round]), projects.flatMap((_, i) => [1, 2, 3].map(n => [i, n])));
  for (const run of discovery.runs) {
    const p = projects[run.index];
    assert.equal(run.prompt_sha256, digest(blindPrompt(p)));
    assert.equal(run.commit, p.commit);
    assert.ok(run.reads.includes('brooks-test'));
    if (directory) verifyTrace(run, directory, true, false);
  }
  return observed().map(run => {
    const i = projects.findIndex(p => p.repo === run.repo);
    const { verified, reviewed } = reconcile(i, run);
    const { rows, ...metrics } = verified;
    const escaped = rows.filter(row => row.status === 'escape').map(r => r.obligation);
    const { rounds } = history([discovery], i, projects);
    const priorLabels = read('behavior-reference')[run.repo];
    const prior = ['base', 'inventory'].map((arm, n) => {
      const archive = read('behavior-' + arm);
      const priorRounds = history([archive], i + 2, read('behavior-projects')).rounds;
      return compare(priorRounds, priorLabels.slice(n * 3, n * 3 + 3));
    });
    const outside = labels[i].map(group => group.filter(label => !rows.some(r => r.obligation === label)));
    return { repo: run.repo, ...metrics, mutations: run.mutations.length, inputs: run.inputs.length,
      disputedSites: reviewed.length, witnessedSites: reviewed.filter(r => r.status === 'escape').length,
      prior, discovery: compare(rounds, labels[i]), matched: labels[i].map(group => escaped.filter(id => group.includes(id))),
      additionalLeads: escaped.filter(id => !labels[i].flat().includes(id)), outside };
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, arg, model] = process.argv.slice(2);
  if (mode === '--discover') await collect(arg, model, false, projects, blindPrompt);
  else if (mode === '--results') {
    const runs = JSON.parse(readFileSync(arg, 'utf8'));
    const results = runs.map(run => reconcile(projects.findIndex(p => p.repo === run.repo), run));
    console.log(JSON.stringify(results, null, 2));
  } else if (mode === '--queue' || mode === '--ledger') {
    const run = observed()[Number(arg)];
    const i = projects.findIndex(p => p.repo === run.repo);
    const result = reconcile(i, run);
    console.log(JSON.stringify(mode === '--queue' ? result.reviewed : result.verified, null, 2));
  } else {
    assert.ok(!mode || (mode === '--verify' && arg));
    console.log(JSON.stringify(evaluate(arg), null, 2));
  }
}
