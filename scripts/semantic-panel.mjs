import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { analyzeBlind } from './portable-panel.mjs';
import { collect } from './cross-language.mjs';
import { prompt } from './ast-panel.mjs';
import { cases } from './semantic-design.mjs';
import { hash } from '../skills/brooks-test/scripts/portable-probes.mjs';
import { fingerprint, challenge } from '../skills/brooks-test/scripts/portable-obligations.mjs';

function load(name, pin) {
  const raw = readFileSync(new URL('../evals/codex/semantic-' + name + '.json', import.meta.url));
  assert.equal(hash(raw), pin, 'Evidence drift in ' + name);
  return JSON.parse(raw);
}
const projects = load('projects', 'f051b96e0417f92ce9c907b4aba69c1efe366f08b90248e450e56337c863fbb1');

export function experiments() {
  const runs = load('results', 'e3be6a72dbdb667e022cb611c6d88a659815ce53fccdc8523e7a95e4e76f5f2d');
  const repeat = load('repeat', '1ae17483582ef67556e56c919f0e37e6f8c3adcfe46465610a4e70686af10cd8');
  const follow = load('followup', '181d7db0e2f244d7c16791d4e7fe14a7769e9810bec83f26233dbf57ec8f6966');
  for (const data of [runs, repeat, follow]) assert.equal(data.length, projects.length);
  return projects.map(({ entry, files }, i) => {
    const run = runs[i], other = repeat[i], probe = follow[i];
    assert.equal(run.plan.entry, entry);
    assert.equal(run.plan.source, Object.values(files)[0]);
    assert.equal(run.tests, Object.values(files)[1]);
    assert.deepEqual(run.domain.map((args, j) => ({ args, expected: run.expected[j] })), cases(entry));
    const result = challenge(run, fingerprint(run));
    assert.deepEqual(challenge(other, fingerprint(other)), result);
    const drift = [];
    for (const [j, v] of other.variants.entries()) {
      if (v.failed !== run.variants[j].failed) drift.push([j, run.variants[j].failed, v.failed]);
      assert.equal(v.failed > 0, run.variants[j].failed > 0);
    }
    const decisions = r => ({ ...r, variants: r.variants.map(v => ({ ...v, failed: v.failed > 0 })) });
    assert.deepEqual(decisions(run), decisions(other));
    assert.equal(probe.source, run.plan.source);
    assert.equal(probe.count, run.baseline.count);
    assert.ok(!run.variants.some(v => v.mutation === probe.mutation));
    assert.equal(probe.expected, run.expected[run.domain.findIndex(x => JSON.stringify(x) === JSON.stringify(probe.input))]);
    assert.notEqual(probe.expected, probe.observed);
    return { entry, variants: run.variants.length, rejected: run.rejected, drift, ...result, followup: probe };
  });
}

export function reviews(dir) {
  return analyzeBlind(projects, load('blind', 'e563e1385be62f94d14233ad8019887bf56f0077419469d7f0a05891b0ff7ca9'), dir);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, arg, model] = process.argv.slice(2);
  if (mode === '--discover') await collect(arg, model, false, projects, prompt);
  else {
    assert.ok(!mode || (mode === '--verify' && arg));
    console.log(JSON.stringify({ experiments: experiments(), blind: reviews(arg) }, null, 2));
  }
}
