import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { panel } from './retain123.mjs';

test('historical replay preserves direct evidence separately from retained evidence', () => {
  const actual = panel().map(({ catalog, summary, passed }) => ({
    catalog, pending: summary.pending, rejected: summary.rejected.length, passed,
    union: summary.union, direct: summary.rounds.map(round => round.direct)
  }));
  const expected = JSON.parse(readFileSync(new URL('../evals/behavior/retain123.json', import.meta.url)));
  assert.deepEqual(actual, expected);
});

const read = name => readFileSync(new URL('../skills/' + name + '.md', import.meta.url), 'utf8');
const bytes = (...texts) => texts.reduce((n, text) => n + Buffer.byteLength(text), 0);
function select(text, ranges) {
  const lines = text.trimEnd().split('\n');
  return ranges.split(';').map(range => {
    const [, start, end] = /^(\d+),(\d+|\$)p$/.exec(range);
    const last = end === '$' ? lines.length : Number(end);
    assert.ok(+start > 0 && +start <= last && last <= lines.length, range);
    return lines.slice(+start - 1, last).join('\n') + '\n';
  }).join('');
}

test('installed reading budgets in UTF-8 bytes for representative paths', () => {
  const plan = read('_shared/reading-plan');
  const identity = read('_shared/finding-identity');
  const behavior = read('_shared/behavior-checks');
  const setup = mode => read('brooks-' + mode + '/SKILL');
  const excerpt = (mode, file) => select(read('brooks-' + mode + '/' + file),
    /sed -n '([^']+)' /.exec(setup(mode))[1]);
  const numeric = read('brooks-test/numeric');
  assert.ok(setup('test').includes('(numeric.md)'));
  const parts = [...numeric.matchAll(/^sed -n '([^']+)' (.+)\.md$/gm)];
  assert.equal(parts.length, 5);
  const testGuide = read('brooks-test/test-guide');
  const numericRanges = parts.find(([, , file]) => file === 'test-guide')[1];
  for (const path of [excerpt('test','test-guide'), select(testGuide, numericRanges)]) {
    assert.match(path, /fresh and reused mutable/);
    assert.match(path, /Lost diagnostics alone prove no escape/);
    assert.match(path, /later assertions, including panics/);
    assert.match(path, /reachable NaN and both infinities/);
    assert.match(path, /Check the original independently/);
    assert.match(path, /Production defect \(unscored\)/);
  }
  assert.match(behavior, /stream reads.*runtime[.]md/);
  assert.match(read('_shared/runtime'), /last nonempty chunk with EOF/);
  const ledger = read('brooks-health/score-ledger');
  const sections = ledger.split('\n');
  assert.ok(setup('sweep').includes('1–83, 98–130, 155–159, 165–166, 172 onward'));
  for (const [line, title] of [[98, 'Determine capability'], [155, '## Exact delivery'],
    [165, 'For an explicitly requested'], [172, 'The fresh output']])
    assert.ok(sections[line - 1].startsWith(title), title);
  const sizes = {
    review: bytes(setup('review'), plan, behavior, read('brooks-review/pr-review-guide')),
    testCore: bytes(setup('test'), plan, behavior, excerpt('test','test-guide')),
    testNumeric: bytes(setup('test'), numeric, ...parts.map(([, ranges, file]) =>
      select(read('brooks-test/' + file), ranges))),
    audit: bytes(setup('audit'), plan, excerpt('audit','architecture-guide')),
    debt: bytes(setup('debt'), plan, identity, read('brooks-debt/debt-guide')),
    health: bytes(setup('health'), plan, identity, read('brooks-health/health-guide')),
    sweepDry: bytes(setup('sweep'), plan, identity, excerpt('sweep','sweep-guide'),
      select(ledger, '1,83p;98,130p;155,159p;165,166p;172,$p')),
    sweepNative: bytes(setup('sweep'), plan, identity, behavior, read('brooks-sweep/sweep-guide'),
      read('brooks-review/pr-review-guide'), excerpt('test','test-guide'), read('brooks-debt/debt-guide'),
      excerpt('audit','architecture-guide'), read('brooks-health/health-guide'), read('brooks-health/score-ledger'),
      select(setup('test'), setup('sweep').match(/SKILL\.md` lines (\d+–\d+)/)[1].replace('–', ',') + 'p')),
    verifyHandles: bytes(setup('verify'), excerpt('verify','verify-guide'),
      select(read('_shared/common'), '6,20p'))
  };
  console.log('Guide bytes', JSON.stringify(sizes));
  const limits = { review: 19500, testCore: 40000, testNumeric: 48000, audit: 16000,
    debt: 17000, health: 27000, sweepDry: 27500, sweepNative: 108000, verifyHandles: 10000 };
  for (const [key, size] of Object.entries(sizes)) assert.ok(size <= limits[key], key + ': ' + size);
});
