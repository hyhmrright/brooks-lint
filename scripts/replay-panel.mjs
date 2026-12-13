import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { analyzeBlind } from './portable-panel.mjs';
import { collect } from './cross-language.mjs';
import { parseReport } from './report-parse.mjs';
import { replay } from './grid-panel.mjs';
import { challenge, followUp, observe, policies } from './replay-adapters.mjs';
import { literalClaim, mergeRounds, pairedProtection, replayInputs, compareRounds } from '../skills/brooks-test/scripts/replay-rounds.mjs';
import { hash } from '../skills/brooks-test/scripts/portable-probes.mjs';
import { rotationPrompt } from './rotation-panel.mjs';

export function replayPrompt(p) {
  return rotationPrompt(p) +
    ' For each T5 finding put one inline code span containing only a valid JSON array [argumentsArray,originalResult,changedResult] in Symptom.' +
    ' Use a direct call to ' + p.entry + ' with literal JSON values, no expressions. Express omitted arguments by shortening the array.' +
    ' Keep the precise source change in prose. If the outcome cannot be encoded, retain the finding without an array.';
}

function load(name, pin) {
  const bytes = readFileSync(new URL('../evals/codex/replay-' + name + '.json', import.meta.url));
  assert.equal(hash(bytes), pin);
  return JSON.parse(bytes);
}

export const projects = load('projects', 'a8a6d391d1fbe1a5b036945c9567d1ade849b7c8770557976bde2d9c436c3bc9');

export function goMerge() {
  const { verified } = replay();
  const ids = verified.byVariant.map(v => v.variant);
  return mergeRounds(ids, verified.reviews.slice(3).map(r => r.claims));
}

export function panel({ parent, dir, data = load('reports', '3f65aa8fb584b414387b36556eb6ed345bc6599ec6c55b4d6368f73ab87ba71a') } = {}) {
  const summaries = analyzeBlind(projects, data, dir, replayPrompt, { retainIncomplete: true });
  const frozen = parent ? null : load('observations', 'c4912a8e2bc3f2e453597fc9b3e1592eb082ac16f664cf23e7d4dd489fdcbf43');
  return projects.map((p, i) => {
    const rounds = data.runs.filter(r => r.index === i).map(r =>
      parseReport(r.answer, { mode: 'test' }).findings.map(f => literalClaim(f, p.entry)));
    const observations = [];
    const results = [policies[i], challenge[i], followUp[i]].map((plan, j) => {
      const extra = j === 2 ? [] : [...policies[i], ...challenge[i]].map(row => row[3]);
      const inputs = replayInputs(plan, rounds, extra);
      const matrix = parent ? observe(parent, p, i, inputs, plan) : frozen[i][j];
      assert.equal(matrix.planHash, hash(JSON.stringify(plan)));
      observations.push(matrix);
      return compareRounds(plan, rounds, matrix, extra);
    });
    const [original, alternate, supplemental] = results;
    {
      const [first, second] = observations;
      first.inputs.forEach((args, k) => {
        const j = second.inputs.findIndex(a => JSON.stringify(a) === JSON.stringify(args));
        assert.ok(j >= 0);
        assert.deepEqual(first.baseline[k], second.baseline[j], 'Baseline changed across variants');
      });
    }
    const paired = pairedProtection(original, alternate);
    return { summary: summaries[i], observations, original, challenge: alternate, paired, followUp: supplemental.merged };
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, arg, model] = process.argv.slice(2);
  if (mode === '--discover') await collect(arg, model, false, projects, replayPrompt);
  else if (mode === '--execute') {
    assert.ok(arg);
    const data = model ? JSON.parse(readFileSync(model + '/reports.json')) : undefined;
    const result = panel({ parent: arg, dir: model, data });
    console.log(JSON.stringify(model ? result : result.map(r => r.observations), null, 2));
  } else {
    assert.ok(!mode || (mode === '--verify' && arg));
    const results = panel({ dir: arg }).map(({ observations, ...result }) => result);
    console.log(JSON.stringify({ go: goMerge(), results }, null, 2));
  }
}
