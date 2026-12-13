import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { collect, verifyTrace } from './cross-language.mjs';
import { prompt } from './ast-panel.mjs';
import { digest } from './codex-eval.mjs';
import { parseReport } from './report-parse.mjs';
import { session } from './run-codex-evals.mjs';
import { scoreFindings } from '../skills/brooks-health/scripts/score-dashboard.mjs';
import { discoveryOverlap, scopeHash } from '../skills/brooks-test/scripts/review-ledger.mjs';
import { request, consensus } from '../skills/brooks-test/scripts/group-reviews.mjs';

const root = fileURLToPath(new URL('../evals/codex/', import.meta.url));
const read = name => JSON.parse(readFileSync(join(root, name + '.json'), 'utf8'));
const projects = read('transfer-projects');

export function history(arms, index, panel = projects) {
  const [source, tests] = Object.values(panel[index].files);
  const scope = { source, tests, preset: 'balanced' };
  const rounds = arms.flatMap(a => a.runs.filter(r => r.index === index)).map(run => {
    const report = parseReport(run.answer, { mode: 'test' });
    assert.ok(report.valid, report.errors.join(', '));
    const findings = report.findings.map(({ riskCode, severity, symptom, consequence, remedy }) =>
      ({ riskCode, severity, evidence: [symptom, consequence, remedy].join('\n') }));
    return { scopeHash: scopeHash(scope), trace: run.trace_sha256, findings, stated: report.score };
  });
  return { scope, rounds };
}

export async function partition(arms, model, challenge = false, panel = projects) {
  assert.ok(model && !model.startsWith('-'));
  const options = { codex: 'codex', model, reasoning: 'low', timeout: 300000,
    auth: join(process.env.CODEX_HOME || join(homedir(), '.codex'), 'auth.json'),
    judgeSchema: join(root, 'partition-schema.json') };
  const out = join(root, 'runs', 'partitions-' + Date.now());
  console.error(out);
  const runs = await Promise.all(panel.map(async (_, index) => {
    const input = history(arms, index, panel);
    const results = [];
    for (const round of challenge ? [4] : [1, 2, 3]) {
      const destination = join(out, index + '-' + round);
      mkdirSync(destination, { recursive: true, mode: 0o700 });
      const { query } = request(input, round);
      const { answer, trace_sha256, prompt_sha256 } = await session({ judge: true, prompt: query, options, destination });
      results.push({ index, round, answer, reads: [], trace_sha256, prompt_sha256 });
      console.error(index, round);
    }
    return results;
  }));
  writeFileSync(join(out, 'partitions.json'), JSON.stringify({ model, runs: runs.flat() }, null, 2) + '\n');
}

// Pairwise comparison includes the actual deductions, even after a zero score.
export function compare(rounds, labels) {
  assert.equal(rounds.length, 3);
  assert.equal(labels.length, 3);
  const scores = rounds.map(r => scoreFindings(r.findings));
  const maps = rounds.map(({ findings }, i) => {
    assert.equal(labels[i].length, findings.length);
    const map = new Map();
    findings.forEach(({ severity, riskCode }, j) => {
      const label = labels[i][j];
      assert.ok(typeof label === 'string' && label.trim() && !map.has(label));
      map.set(label, riskCode + '/' + severity);
    });
    return map;
  });
  const pairs = [[0, 1], [1, 2], [0, 2]].map(([i, j]) => {
    const left = maps[i], right = maps[j];
    const shared = [...left.keys()].filter(k => right.has(k));
    const union = new Set([...left.keys(), ...right.keys()]).size;
    return { overlap: union ? shared.length / union : null,
      exact: shared.length === union && shared.every(k => left.get(k) === right.get(k)),
      gap: Math.abs(scores[i].score - scores[j].score),
      deductionGap: Math.abs(scores[i].deduction - scores[j].deduction) };
  });
  return { scores: scores.map(s => s.score), deductions: scores.map(s => s.deduction), pairs,
    corrections: rounds.flatMap((r, i) => r.stated === scores[i].score ? [] : [{ round: i + 1, stated: r.stated }]) };
}

export function assess(grouped, labels) {
  const flat = labels.flat();
  const keys = grouped.rounds.flatMap(r => r.findings.map(f => f.claims[0].obligation));
  assert.equal(flat.length, keys.length);
  let supported = 0, extra = 0, missed = 0;
  for (let i = 0; i < keys.length; i++) {
    for (let j = 0; j < i; j++) {
      if (keys[i] === keys[j]) {
        if (flat[i] === flat[j]) supported++;
        else extra++;
      } else if (flat[i] === flat[j]) missed++;
    }
  }
  return { findings: keys.length, pending: grouped.groupingPending.length, supported, extra, missed };
}

// Exploratory comparison over every unordered pair of disjoint subsets.
// Six reports per snapshot keep enumeration small. No withheld claim is deleted.
export function pooledOverlap(labels) {
  assert.equal(labels.length, 6);
  const subsets = Array.from({ length: 63 }, (_, i) => {
    const mask = i + 1;
    const rows = labels.filter((_, j) => mask & (1 << j));
    return { mask, count: rows.length, keys: new Set(rows.flat()) };
  });
  return [1, 2, 3].map(count => {
    const sets = subsets.filter(s => s.count === count);
    const values = sets.flatMap(a => sets.filter(b => a.mask < b.mask && !(a.mask & b.mask))
      .map(b => discoveryOverlap(a.keys, b.keys))).filter(v => v !== null);
    return { count, pairs: values.length, mean: values.length ? values.reduce((a, b) => a + b, 0) / values.length : null };
  });
}

const arms = () => ['base', 'new'].map(name => read('transfer-' + name));
export function replay(reports, votes, challenge, reference, dirs, experiment) {
  const panel = experiment?.projects ?? projects;
  assert.equal(reports.length, 2);
  const traces = new Set();
  for (const [arm, data] of [...reports, votes, challenge].entries()) {
    assert.equal(data.model, reports[0].model);
    assert.deepEqual(data.runs.map(r => [r.index, r.round]), panel.flatMap((_, i) => (arm === 3 ? [4] : [1, 2, 3]).map(j => [i, j])));
    for (const r of data.runs) {
      assert.ok(!traces.has(r.trace_sha256), 'Repeated trace');
      traces.add(r.trace_sha256);
      if (arm < 2) {
        assert.equal(r.commit, panel[r.index].commit);
        assert.ok(r.reads.includes('brooks-test'));
        assert.equal(r.prompt_sha256, digest(arm === 1 && experiment ? experiment.prompt(r.index) : prompt(panel[r.index])));
      } else assert.deepEqual(r.reads, []);
      if (dirs) verifyTrace(r, dirs[arm], true, !experiment && arm === 1);
    }
  }
  return panel.map(({ repo }, index) => {
    const input = history(reports, index, panel);
    const first = votes.runs.filter(r => r.index === index);
    const grouped = consensus(input, first);
    const all = [...first, ...challenge.runs.filter(r => r.index === index)];
    const whole = consensus(input, all, false);
    const challenged = consensus(input, all);
    const labels = reference[repo];
    const arm = start => compare(input.rounds.slice(start, start + 3), labels.slice(start, start + 3));
    return { repo, base: arm(0), revised: arm(3), groups: assess(grouped, labels),
      whole: assess(whole, labels), challenged: assess(challenged, labels), pooled: pooledOverlap(labels) };
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, ...args] = process.argv.slice(2);
  if (mode === '--collect') await collect(args[0], args[1], false, projects, prompt);
  else if (mode === '--discoveries' || mode === '--votes') {
    const index = projects.findIndex(p => p.repo === args[0]);
    assert.ok(index >= 0, 'Unknown project');
    const data = mode === '--discoveries' ? history(arms(), index)
      : ['partitions', 'challenge'].flatMap(name => read('transfer-' + name).runs.filter(r => r.index === index));
    console.log(JSON.stringify(data, null, 2));
  } else if (mode === '--partition' || mode === '--challenge') await partition(arms(), args[0], mode === '--challenge');
  else {
    assert.ok(!mode || (mode === '--verify' && args.length === 4));
    console.log(JSON.stringify(replay(arms(), read('transfer-partitions'), read('transfer-challenge'), read('transfer-reference'),
      mode && args), null, 2));
  }
}
