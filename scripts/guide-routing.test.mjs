import { batchIndex, testIndex } from './guide-index.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

function read(mode, file) {
  return readFileSync(new URL(`../skills/brooks-${mode}/${file}.md`, import.meta.url), 'utf8');
}

test('Verify contract selection covers Step 2 without omitting a profile', () => {
  const setup = read('verify', 'SKILL');
  const guide = read('verify', 'verify-guide').split('\n');
  const starts = [...setup.split('| Contract |')[1].split('## Process')[0].matchAll(/(\d+)–(\d+)/g)];
  const labels = ['integer predicates', 'standalone typed Python', 'multi-file update',
    'Bash worker', 'Go batch', 'Go 1.22', 'memoized', 'Java formatter', 'JavaScript'];
  assert.equal(starts.length, labels.length);
  let next = 17;
  for (const [i, [, from, to]] of starts.entries()) {
    assert.equal(Number(from), next);
    assert.ok(guide[next - 1].includes(labels[i]), labels[i]);
    next = Number(to) + 1;
  }
  assert.match(guide[485], /^For multi-file CI gates/);
  assert.match(guide[next - 1], /^### Step 3:/);
  assert.ok(setup.includes(`1,16p;298,319p;${next},485p`));
});

test('Test core preserves essentials and optional ranges cover the entire guide', () => {
  const setup = read('test', 'SKILL').split('For a standard scan')[1].split('## Process')[0];
  const guide = read('test', 'test-guide').trimEnd().split('\n');
  const selected = new Set();
  const ranges = [...setup.matchAll(/(\d+)([,–])(\d+|\$)/g)];
  assert.ok(ranges.length);
  for (const [, from, sep, end] of ranges) {
    const to = end === '$' ? guide.length : Number(end);
    assert.ok(Number(from) <= to && to <= guide.length);
    if (sep === '–') assert.equal(guide[from - 2], '', from);
    for (let i = Number(from); i <= to; i++) selected.add(i);
  }
  assert.equal(selected.size, guide.length);
  const core = guide.filter((_, i) => ranges.some(([, from, sep, to]) =>
    sep === ',' && i + 1 >= Number(from) && (to === '$' || i + 1 <= Number(to)))).join('\n');
  for (const required of ['Establish the baseline', 'Before deducting', 'Check each required postcondition',
    'Final output check', 'If only an excerpt', 'T6 Architecture Mismatch', 'Before scoring',
    'Check independence', 'Reconcile by behavior', 'Publish only the final witness'])
    assert.ok(core.includes(required), required);
  assert.doesNotMatch(core, /Independent verification|For requested comparisons/);
});

test('Health keeps evidence reuse reachable', () => {
  assert.match(read('health', 'health-guide'), /Evidence reuse/);
});

test('generated routes track section movement and reject missing or duplicated anchors', () => {
  const guide = read('verify', 'verify-guide');
  const index = read('verify', 'batch');
  assert.equal(batchIndex(guide), index);
  assert.match(index, /ssort \| 159–176, 177–188/);
  assert.throws(() => batchIndex(guide.replace('For ssort', 'Unknown')), /ambiguous profile/);
  const source = read('test', 'test-guide');
  const setup = read('test', 'SKILL');
  assert.equal(testIndex(source, setup), setup);
  assert.match(testIndex(source.replace('## Analysis Process', '\n## Analysis Process'), setup), /1,124p/);
  assert.throws(() => testIndex(source + '\n**Numeric boundaries', setup), /ambiguous Test/);
});

test('focused routes retain gates when operational details load separately', () => {
  const review = read('review', 'pr-review-guide');
  assert.match(review, /without a production diff/);
  assert.match(review, /unknown origin/);
  assert.match(read('test', 'SKILL'), /replay.md/);
  assert.match(read('test', 'replay'), /--joint[\s\S]+empty issues and digest/);
  assert.match(read('test', 'test-guide'), /business.md/);
  assert.match(read('test', 'business'), /passing baseline/);
  assert.match(read('health', 'health-guide'), /unassessed one has no score/);
  assert.match(read('health', 'score-ledger').split('\n')[135], /^## Text-only fallback/);
  assert.match(read('audit', 'architecture-guide'), /one build and phase/);
  assert.match(read('debt', 'debt-guide'), /Unknown count/);
});

test('patch evidence separates regressions from old, unknown and snapshot defects', () => {
  const review = read('review', 'pr-review-guide');
  assert.match(review, /compatibility duty/);
  assert.match(review, /introduced or worsened[\s\S]+unchanged failures[\s\S]+unknown origin as unscored/);
  assert.match(review, /snapshot review score established/);
  assert.match(read('review', 'SKILL'), /Steps 1 and 7[\s\S]+cross-module/);
  const history = readFileSync(new URL('../skills/_shared/common.md', import.meta.url), 'utf8');
  assert.match(history, /complete runs[\s\S]+scoring version[\s\S]+missing fields[\s\S]+Omit the trend/);
});
