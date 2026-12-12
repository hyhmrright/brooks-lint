/** Optional provenance check against local Git clones. Never runs upstream code. */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { digest } from './codex-eval.mjs';

const panel = readFileSync(new URL('../evals/codex/upstream-panel.json', import.meta.url), 'utf8');
const archive = JSON.parse(readFileSync(new URL('../evals/codex/upstream-2026-12-12.json', import.meta.url)));
const directories = process.argv.slice(2);
if (directories.length !== 2) throw new Error('Usage: node scripts/check-upstream-panel.mjs <ms-clone> <more-itertools-clone>');

function section(text, start, end) {
  const from = text.indexOf(start);
  const to = text.indexOf(end, from);
  assert.ok(from >= 0 && to > from, `Missing section starting at ${start}`);
  return text.slice(from, to).trimEnd() + '\n';
}

function snapshot(repo, read) {
  if (repo === 'vercel/ms') return { source: { 'index.js': digest(read('index.js')) }, tests: { 'tests.js': digest(read('tests.js')) } };
  assert.equal(repo, 'more-itertools/more-itertools');
  const prepend = section(read('more_itertools/recipes.py'), 'def prepend(', '\n\ndef ');
  const allUnique = section(read('more_itertools/more.py'), 'def all_unique(', '\n\ndef nth_product(');
  const suite = section(read('tests/test_more.py'), 'class AllUniqueTests(', '\n\nclass NthProductTests(');
  return {
    source: { 'more.py': digest('from itertools import chain\n\n' + prepend + '\n' + allUnique) },
    tests: { 'test_more.py': digest('from unittest import TestCase\nfrom itertools import count\nimport more as mi\n\n' + suite) },
  };
}

assert.equal(digest(panel), archive.panel_sha256);
const inputs = [];
for (const [i, project] of JSON.parse(panel).projects.entries()) {
  const git = (...args) => execFileSync('git', ['-C', directories[i], ...args], { encoding: 'utf8' });
  assert.equal(git('rev-parse', project.after + '^').trim(), project.before);
  const load = revision => snapshot(project.repo, file => git('show', revision + ':' + file));
  const before = load(project.before);
  const after = load(project.after);
  for (const mode of ['review', 'test']) {
    for (const [version, state] of Object.entries({ before, after })) {
      inputs.push({
        id: [project.repo.split('/')[1], mode, version].join('-'),
        prompt_sha256: digest(project[mode + '_prompt']),
        files: mode === 'review' ? state.source : { ...after.source, ...state.tests },
      });
    }
  }
}
assert.deepEqual(inputs, archive.inputs);
console.log(`Verified ${inputs.length} upstream inputs against both commit pairs.`);
