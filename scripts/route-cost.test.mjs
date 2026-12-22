import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('../skills/' + path + '.md', import.meta.url), 'utf8');
const setup = mode => read('brooks-' + mode + '/SKILL');
const guide = (mode, file = mode + '-guide') => read('brooks-' + mode + '/' + file);
const plan = read('_shared/reading-plan');
const behavior = read('_shared/behavior-checks');
const identity = read('_shared/finding-identity');

// Count each requested line once per file, including its original newline.
function select(source, ranges) {
  const lines = source.match(/[^\n]*\n|[^\n]+$/g);
  const selected = new Set();
  for (const [, start, end] of ranges.matchAll(/(\d+)[,–](\d+|\$)/g)) {
    const last = end === '$' ? lines.length : Number(end);
    assert.ok(+start > 0 && +start <= last && last <= lines.length, ranges);
    for (let i = +start; i <= last; i++) selected.add(i);
  }
  assert.ok(selected.size, ranges);
  return lines.filter((_, i) => selected.has(i + 1)).join('');
}
const sed = (text, file) => text.split("' " + file + '.md')[0].split("sed -n '").at(-1);
const review = [setup('review'), plan, behavior, guide('review', 'pr-review-guide')];
const audit = guide('audit', 'architecture-guide');
const health = guide('health');
const ledger = guide('health', 'score-ledger').split('## File commands')[0];
const core = sed(setup('test'), 'test-guide');
const scan = [setup('test'), plan, behavior];
const numeric = guide('test', 'numeric');
const replay = guide('test', 'replay');
const witness = guide('test', 'witness');
const verify = [setup('verify'), select(read('_shared/common'), '6–20')];
const contract = range => select(guide('verify'), '1–16 432–485 ' + range);
const routes = {
  'review.quick': [...review.slice(0, 3), review[3].replace(/### Step 2[\s\S]*?(?=### Step 7)/, '')],
  'review.standard': review,
  'review.runtime': [setup('review'), behavior],
  'audit.standard': [setup('audit'), plan, select(audit, sed(setup('audit'), 'architecture-guide'))],
  'audit.refactor': [setup('audit'), plan, audit],
  'audit.onboarding': [setup('audit'), guide('audit', 'onboarding-guide')],
  'debt.standard': [setup('debt'), plan, identity, guide('debt')],
  'health.source': [setup('health'), plan, identity, health, ledger],
  'health.ledger': [setup('health'), health.slice(health.indexOf('### Step 2')), ledger],
  'test.standard': [...scan, select(guide('test'), core)],
  'test.stateful': [...scan, guide('test', 'business'), select(guide('test'), core + ' ' + setup('test').match(/\| Accumulation.*/)[0])],
  'test.numeric': [...scan, numeric, replay, select(read('_shared/test-decay-risks'), '170–216'),
    select(guide('test'), sed(numeric, 'test-guide')), select(witness, sed(numeric, 'witness'))],
  'test.replay': [...scan, select(guide('test'), core), replay, select(witness, '1–174 271–302')],
  'verify.go': [...verify, contract('298–319')],
  'verify.predicate': [...verify, contract('17–37')],
  'verify.batch': [...verify, guide('verify', 'batch'), contract('61–76 486–$')]
};
const budgets = JSON.parse(readFileSync(new URL('route-cost.json', import.meta.url)));
test('bounded instruction reads stay within 5% of reviewed bytes', () => {
  const bytes = Object.fromEntries(Object.entries(routes).map(([key, parts]) =>
    [key, Buffer.byteLength(parts.join(''))]));
  console.log(bytes);
  assert.deepEqual(Object.keys(bytes).sort(), Object.keys(budgets).sort());
  for (const [key, size] of Object.entries(bytes))
    assert.ok(size <= budgets[key] * 1.05, key + ' grew to ' + size);
});

test('active scenarios avoid unsupported score targets and automatic Critical', () => {
  const { evals } = JSON.parse(readFileSync(new URL('../evals/evals.json', import.meta.url)));
  for (const { id, expected_output: rubric } of evals)
    assert.doesNotMatch(rubric, /as Critical \(|\d+[-–]\d+\/100|Composite Score [<>]=/, String(id));
});
