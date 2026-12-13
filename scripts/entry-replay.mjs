import assert from 'node:assert/strict';
import { rotate } from '../skills/brooks-test/scripts/rotate-obligations.mjs';
import { fingerprint, extract } from '../skills/brooks-test/scripts/portable-obligations.mjs';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { prompt } from './ast-panel.mjs';
import { collect } from './cross-language.mjs';
import { analyzeBlind } from './portable-panel.mjs';
import { reviews } from './semantic-panel.mjs';
import { entryInstructions, hash } from '../skills/brooks-test/scripts/portable-probes.mjs';

function load(name, pin) {
  const data = readFileSync(new URL('../evals/codex/' + name + '.json', import.meta.url));
  if (hash(data) !== pin) throw new Error('Evidence drift in ' + name);
  return JSON.parse(data);
}
const projects = load('semantic-projects', 'f051b96e0417f92ce9c907b4aba69c1efe366f08b90248e450e56337c863fbb1');
const original = load('semantic-results', 'e3be6a72dbdb667e022cb611c6d88a659815ce53fccdc8523e7a95e4e76f5f2d');

export function entryPrompt(project) {
  const { plan } = original.find(({ plan }) => plan.source === Object.values(project.files)[0] && plan.entry === project.entry);
  return prompt(project) + ' ' + entryInstructions(plan);
}

export const replaySeed = '319298140ea596f8546140f259fd6cece6a88d2f73cd5aa9af59c3866b78c36a';

export function combined() {
  const effects = load('entry-effects', 'a6b19421624c16a6374243ba8f21eda158bdc0b02fabea20fac660ca3bf6d785');
  const followup = load('semantic-followup', '181d7db0e2f244d7c16791d4e7fe14a7769e9810bec83f26233dbf57ec8f6966');
  assert.equal(effects.length, original.length);
  return original.map((run, i) => {
    const extra = effects[i], witness = followup[i];
    for (const key of ['tests', 'domain', 'expected', 'baseline']) assert.deepEqual(extra[key], run[key]);
    for (const key of ['source', 'language', 'entry']) assert.equal(extra.plan[key], run.plan[key]);
    const variant = extra.variants.find(v => v.mutation === witness.mutation);
    assert.equal(variant.failed, 0);
    const index = run.domain.findIndex(args => JSON.stringify(args) === JSON.stringify(witness.input));
    assert.equal(variant.outputs[index], witness.observed);
    assert.equal(run.expected[index], witness.expected);
    assert.notEqual(witness.observed, witness.expected);
    return { ...run, plan: { ...run.plan, edits: [...run.plan.edits, ...extra.plan.edits] },
      rejected: [...run.rejected, ...extra.rejected], variants: [...run.variants, ...extra.variants] };
  });
}

export function rotations() {
  return combined().map(run => {
    const pin = fingerprint(run);
    const { obligations } = extract(run, pin);
    const escapes = obligations.filter(g => g.members.some(m => !m.detected));
    const trials = Array.from({ length: 100 }, (_, i) =>
      rotate(run, pin, hash(replaySeed + ':' + i)).fittedCaught).sort((a, b) => a - b);
    const sensitivity = [trials[0], (trials[49] + trials[50]) / 2, trials[99]];
    return { entry: run.plan.entry, pin, sensitivity, ...rotate(run, pin, replaySeed),
      examples: escapes.map(g => g.members.find(m => !m.detected)) };
  });
}

export function retest(dir) {
  const data = load('entry-replay', '37de7870157f50c205843d189d3274ecbab2f2d18b044020474269e6a8334007');
  const prior = reviews();
  return analyzeBlind(projects, data, dir, entryPrompt).map((row, i) => ({
    ...row, priorSpread: prior[i].spread, priorScores: prior[i].scores.map(s => s.computed),
  }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, arg, model] = process.argv.slice(2);
  if (mode === '--discover') await collect(arg, model, false, projects, entryPrompt);
  else {
    assert.ok(!mode || (mode === '--verify' && arg));
    console.log(JSON.stringify({ rotations: rotations(), reports: retest(arg) }, null, 2));
  }
}
