import { batchIndex, testIndex, numericIndex, verifyIndex } from './guide-index.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

function read(mode, file) {
  return readFileSync(new URL(`../skills/brooks-${mode}/${file}.md`, import.meta.url), 'utf8');
}

test('Verify contract selection covers Step 2 without omitting a profile', () => {
  const setup = read('verify', 'SKILL');
  const guide = read('verify', 'verify-guide').split('\n');
  assert.equal(verifyIndex(guide.join('\n'), setup), setup);
  assert.throws(() => verifyIndex(guide.join('\n') + '\nFor a Go batch',setup), /ambiguous/);
  const rows = [...setup.matchAll(/^\| [^|]+ \| (\d+)–(\d+) \| (\w+) \|$/gm)];
  assert.equal(rows.length, 9);
  let next = Number(setup.match(/verify-guide.md lines 1–(\d+)/)[1])+1;
  for (const [,from,to,script] of rows) {
    assert.equal(+from,next);
    const body = guide.slice(+from-1,+to).join('\n');
    assert.ok(readFileSync(new URL('../skills/brooks-verify/scripts/'+script+'.py',import.meta.url)).length);
    if (script !== 'lean_review') assert.ok(body.includes(script), script);
    assert.equal(body.includes('bounded search'), +from === +rows[0][1]);
    next = +to+1;
  }
  assert.match(guide[next-1], /^### Step 3:/);
  assert.match(guide[Number(setup.match(/Add lines (\d+)/)[1])-1], /^For multi-file CI gates/);
  assert.match(setup, /writable temporary storage[\s\S]+unverified[\s\S]+Never adapt source/);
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
  assert.match(index, /ssort \| \d+–\d+, \d+–\d+/);
  assert.throws(() => batchIndex(guide.replace('For ssort', 'Unknown')), /ambiguous profile/);
  const source = read('test', 'test-guide');
  const setup = read('test', 'SKILL');
  assert.equal(testIndex(source, setup), setup);
  const shifted = source.replace('## Analysis Process', '\n## Analysis Process');
  const end = text => Number(text.match(/sed -n '1,(\d+)p/)[1]);
  assert.equal(end(testIndex(shifted, setup)), end(setup) + 1);
  const numeric = read('test', 'numeric');
  assert.equal(numericIndex(source, numeric), numeric);
  assert.notEqual(numericIndex(shifted, numeric), numeric);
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
  assert.match(read('health', 'score-ledger'), /^## Text-only fallback/m);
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

test('Test keeps wrong expectations distinct from production defects on both paths', () => {
  const guide = read('test', 'test-guide');
  assert.match(guide, /wrong oracle matching broken code needs both repairs/);
  assert.match(guide, /correct the expectation alone/);
  assert.match(guide, /Unknown contract or reach leaves a question/);
  assert.match(guide, /catching assertion refutes that edit alone/);
  assert.match(guide, /Strict replay retains all required groups/);
});

test('Health limits abstention and attributes causes like focused modes', () => {
  const guide = read('health','health-guide');
  for (const rule of ['Ignore unrelated unknowns','change a required in-scope verdict',
    'confirmed no diff','introduced or worsened','unknown origin unscored',
    'For T4','Allow contractual interaction checks','Missing assertion bodies',
    'vetoes that edit alone','one scoring owner'])
    assert.ok(guide.includes(rule),rule);
});

test('standard audit checks lifecycle and compatible bindings before refactoring', () => {
  const scan = read('audit','architecture-guide').split('### Step 7:')[0];
  for (const term of ['active configuration','exclusive bindings','unknown bindings',
    'unsubscribe','framework teardown','stale callback','no import cycle'])
    assert.ok(scan.includes(term),term);
});

test('repayment order distinguishes evidence, shared cost and uncertain rank', () => {
  const debt = read('debt','debt-guide');
  for (const term of ['observed changes','required changes','hypotheticals as unscored',
    'tie or reversal','shared migration','remaining edits','unsupported factors'])
    assert.ok(debt.includes(term),term);
});

test('guide generator can run as a CLI in an isolated copy', async t => {
  const { cpSync, mkdirSync, mkdtempSync, rmSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const { execFileSync } = await import('node:child_process');
  const root = mkdtempSync(join(tmpdir(), 'brooks-routes-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'scripts'));
  cpSync(new URL('guide-index.mjs', import.meta.url), join(root, 'scripts/guide-index.mjs'));
  for (const mode of ['test', 'verify']) {
    const name = 'skills/brooks-' + mode;
    cpSync(new URL('../' + name, import.meta.url), join(root, name), {recursive: true});
  }
  execFileSync(process.execPath, ['scripts/guide-index.mjs', '--write'], { cwd: root });
  for (const [mode, file] of [['test','SKILL'], ['test','numeric'], ['verify','SKILL'], ['verify','batch']])
    assert.equal(readFileSync(join(root, 'skills/brooks-' + mode, file + '.md'), 'utf8'), read(mode, file));
});
