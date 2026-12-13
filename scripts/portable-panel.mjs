import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { collect, verifyTrace } from './cross-language.mjs';
import { prompt } from './ast-panel.mjs';
import { parseReport } from './report-parse.mjs';
import { scoreFindings } from '../skills/brooks-health/scripts/score-dashboard.mjs';
import { design, hash, inputs } from '../skills/brooks-test/scripts/portable-probes.mjs';
import { fingerprint, extract, measure } from '../skills/brooks-test/scripts/portable-obligations.mjs';

function load(name, pin) {
  const raw = readFileSync(new URL('../evals/codex/portable-' + name + '.json', import.meta.url));
  assert.equal(hash(raw), pin, 'Frozen ' + name + ' drift');
  return JSON.parse(raw);
}
export const projects = load('projects', '1f82290056ee51b681d9c220b6371fa495d671aa7408d9d1b77202d9a362be45');
export const recorded = () => load('results', '49e5e27376aba1a647c4699621eabc2cdd8cf346e33bbb0942b9538ddfa5b8e0');

export function controls() {
  const runs = recorded();
  const challenge = load('challenge', '3dc4d27b0dc3d401ce0449d752178582713f232d068c2611a02606224f92d6c8');
  const native = load('controls', 'e9e3e7c145b6e0db85133b74f8cd0de161755486c695ba8cbf5aceb687d6f399');
  assert.equal(runs.length, projects.length);
  assert.equal(challenge.length, runs.length);
  const rows = runs.map((run, i) => {
    const project = projects[i];
    const [implementation, tests = implementation] = Object.values(project.files);
    assert.equal(run.plan.source, implementation);
    assert.equal(run.tests, tests);
    assert.equal(run.plan.entry, project.entry);
    assert.deepEqual(run.domain, inputs(design.domains[project.oracle]));
    const pin = fingerprint(run);
    const only = assertions => measure(run, pin, { upstream: false, assertions }).rate;
    const center = Math.floor(run.domain.length / 2);
    const { protectedIds, ...real } = measure(run, pin);
    const { source, input, expected, observed, failed, count, mutation } = challenge[i];
    assert.equal(source, implementation);
    assert.equal(count, run.baseline.count);
    assert.equal(run.expected[run.domain.findIndex(args => JSON.stringify(args) === JSON.stringify(input))], expected);
    assert.notEqual(expected, observed);
    assert.ok(!run.variants.some(v => v.mutation === mutation));
    const misses = extract(run, pin).obligations.filter(g => !protectedIds.includes(g.id));
    return { repo: project.repo, entry: project.entry, pin, changes: run.variants.length, ...real,
      none: only([]), single: only([center]), repeated: only(Array(20).fill(center)),
      exhaustive: only(run.domain.map((_, j) => j)), challengeEscaped: failed === 0,
      misses: misses.map(g => g.members.find(m => !m.detected)) };
  });
  const original = runs[4];
  const interventions = native.map(run => {
    for (const key of ['domain', 'expected', 'plan']) assert.deepEqual(run[key], original[key]);
    run.variants.forEach((v, i) => assert.deepEqual(v.outputs, original.variants[i].outputs));
    return { arm: run.arm, tests: run.baseline.count, rate: measure(run, fingerprint(run)).rate };
  });
  return { rows, interventions };
}

export function blind(dir) {
  const data = load('blind', 'e378f2745de476701b4e34d9692c2bd8dacb7637b99270336ad43153902a240f');
  return analyzeBlind(projects, data, dir);
}

export function analyzeBlind(projects, data, dir, request = prompt, { retainIncomplete = false } = {}) {
  assert.equal(data.guided, false);
  assert.equal(data.rounds, design.replicates);
  const traces = new Set();
  assert.deepEqual(data.runs.map(r => [r.index, r.round]), projects.flatMap((_, i) => [1, 2, 3].map(j => [i, j])));
  return projects.map((p, i) => {
    const scores = data.runs.filter(r => r.index === i).map(r => {
      assert.equal(p.commit, r.commit);
      assert.equal(hash(request(p)), r.prompt_sha256);
      assert.ok(r.reads.includes('brooks-test') && !traces.has(r.trace_sha256));
      traces.add(r.trace_sha256);
      if (dir) verifyTrace(r, dir, true, false);
      const report = parseReport(r.answer, { mode: 'test' });
      if (retainIncomplete && !report.valid) {
        return { reported: report.score, computed: null, count: report.findings.length, errors: report.errors };
      }
      assert.ok(report.valid && report.findings.every(f => /^T[1-6]$/.test(f.riskCode)));
      return { reported: report.score, computed: scoreFindings(report.findings).score, count: report.findings.length };
    });
    const values = scores.map(s => s.computed);
    const spread = values.includes(null) ? null : Math.max(...values) - Math.min(...values);
    return { repo: p.repo, entry: p.entry, scores, spread,
      arithmeticErrors: scores.filter(s => s.computed !== null && s.reported !== s.computed).length };
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, arg, model] = process.argv.slice(2);
  if (mode === '--discover') await collect(arg, model, false, projects, prompt);
  else {
    assert.ok(!mode || (mode === '--verify' && arg));
    console.log(JSON.stringify({ ...controls(), blind: blind(arg) }, null, 2));
  }
}
