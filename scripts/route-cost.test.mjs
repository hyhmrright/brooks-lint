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
function sed(text, file) {
  const matches = [...text.matchAll(/sed -n '([^']+)' ([\w-]+)[.]md/g)]
    .filter(([, , name]) => name === file);
  assert.equal(matches.length, 1, file);
  return matches[0][1];
}
const review = [setup('review'), plan, behavior, guide('review', 'pr-review-guide')];
const audit = guide('audit', 'architecture-guide');
const health = guide('health');
const ledger = guide('health', 'score-ledger').split('## File commands')[0];
const core = sed(setup('test'), 'test-guide');
const scan = [setup('test'), plan];
const numeric = guide('test', 'numeric');
const replay = guide('test', 'replay');
const witness = guide('test', 'witness');
const verify = [setup('verify'), select(read('_shared/common'), setup('verify').match(/common.md lines ([0-9–]+)/)[1])];
const verifyPlan = setup('verify');
const commonRanges = verifyPlan.match(/verify-guide.md lines (.*) and the selected/)[1];
const contract = (label, integration = false) => {
  const range = label === 'Batch updates'
    ? guide('verify', 'batch').match(/Field match .*/)[0] + (integration ? ' ' + verifyPlan.match(/Add lines (\d+)/)[1] + '–$' : '')
    : verifyPlan.split('\n').find(line => line.startsWith('| ' + label + ' |'));
  return select(guide('verify'), commonRanges + ' ' + range);
};
const routes = {
  'review.contract': [setup('review')],
  'review.quick': [setup('review'), plan],
  'review.standard': review,
  'review.runtime': [setup('review'), behavior],
  'review.stream': [...review, read('_shared/runtime')],
  'review.configured': [...review, select(read('_shared/common'), '98–174'), select(read('_shared/decay-risks'), '62–122'), select(read('_shared/source-coverage'), '34–50')],
  'audit.standard': [setup('audit'), plan, select(audit, sed(setup('audit'), 'architecture-guide'))],
  'audit.refactor': [setup('audit'), plan, select(audit,
    sed(setup('audit'), 'architecture-guide') + setup('audit').match(/For Step 7 add lines [^.]+/)[0])],
  'audit.patch': [setup('audit'), plan, audit],
  'audit.onboarding': [setup('audit'), guide('audit', 'onboarding-guide')],
  'debt.standard': [setup('debt'), plan, identity.split('\n\n').slice(0,2).join('\n\n'), guide('debt')],
  'health.source': [setup('health'), plan, identity, health, ledger],
  'health.ledger': [setup('health'), health.slice(health.indexOf('### Step 2')), ledger],
  'test.excerpt': [setup('test')],
  'test.cutoff': [...scan, guide('test','cutoff'), select(read('_shared/test-decay-risks'),'170–216'),
    select(read('_shared/source-coverage'),'222–239')],
  'test.inspection': [setup('test')],
  'test.standard': [...scan, select(guide('test'), core)],
  'test.clean.zh': [...scan, behavior, replay, select(witness,'1–8 12–29 42–70 89–96 285–294'), select(guide('test'), core)],
  'test.stateful': [...scan, behavior, guide('test', 'business'), select(guide('test'), core + ' ' + setup('test').match(/\| Accumulation.*/)[0])],
  'test.numeric': [...scan, behavior.split('## Retries')[0], numeric, replay, select(read('_shared/test-decay-risks'), '170–216'),
    select(guide('test'), sed(numeric, 'test-guide')), select(witness, sed(numeric, 'witness') + ' 71–88 97–105')],
  'test.replay': [...scan, behavior, select(guide('test'), core), replay, select(witness, '1–8 18–29 42–70 107–121 285–294')],
  'verify.go': [...verify, contract('Go handles')],
  'verify.predicate': [...verify, contract('Python predicate')],
  'verify.field': [...verify, guide('verify', 'batch'), contract('Batch updates')],
  'verify.batch': [...verify, guide('verify', 'batch'), contract('Batch updates', true)]
};
// A concrete positive case also needs a risk section and citation evidence.
routes['test.replay.t5'] = [...routes['test.replay'],
  select(read('_shared/test-decay-risks'), '170–216'),
  select(read('_shared/source-coverage'), '222–239')];
routes['test.numeric.t5'] = [...routes['test.numeric'],
  select(read('_shared/source-coverage'), '222–239')];

// Reviewed at the end of the six changes. Budget increases need a reason
// in the PR explaining the mandatory evidence added to that route.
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

test('short routes retain decisive evidence and avoid repeated long passages', () => {
  const required = {
    'review.contract': ['exception handlers','compatibility shims','rejected writes','silent conversion','stored fields','plugin collisions','changed policy','same failure across modules','public caller after reopen','Third batch is final','three batches including setup','eight requests','one local check','restored types','owner and key independently','same-name','one unchanged call','subtract used reads','split or drop','persistent backend','absent, empty and repeated','last transformation','mode that promises','count each file request','mutate the original','unwritten policy','routing and storage','first error on each side','committed value and next read','rollback prevents it','two distinct requests','wrapper equality','reuse after mutation','Batch diffs','Reserve reads','compare full membership','argument binding','public caller, forwarded state','receiving branch','supported duty','self-contained witness','actual failing step','only unseen','ownership changes','independent failure mode','before a bypass','Group adjacent reads','Reuse supplied instructions','Do not reopen','Stop here without secondary guides','Match each title','For other reviews only','every changed hunk','call order','previously valid call','wider scope','Fail to pass means fixed','Missing base means unknown','focused diff','Reuse unchanged context','For ambiguity','no score'],
    'review.quick': ['admitted inputs','uncertain reach','unless validation','compatibility duty','unknown origin','passing baseline','without forcing R codes','Skip common.md','design candidates','neighboring valid case','same target input','Separate residual failures','passing on each visible revision','keep or add if absent'],
    'review.standard': ['supported client versions','neighboring valid','rollback','design smell'],
    'review.stream': ['Stream reads','timed budgets','shared work'],
    'review.runtime': ['validation duty','failure effects','No scores'],
    'audit.refactor': ['smallest reversible','State the setup','distinguishing effect'],
    'audit.patch': ['exact candidate','syntax errors','discriminator'],
    'audit.standard': ['active configuration','framework teardown','one build and phase','reading-plan.md Report Template','defer Step 7'],
    'debt.standard': ['shared migration','tie or reversal','unknown','reading-plan.md defaults','finding-identity.md lines 1–7'],
    'health.source': ['a catching sibling','one scoring owner','Never move overflow','identical scope','verifyDashboard','deliver-dashboard.mjs inline'],
    'health.ledger': ['suppliedCappedLedger','verifyDashboard','terminal newline'],
    'test.inspection': ['listing alone spends 1/3','unmocked result first','library fallback','Third batch is final','include setup in three batches','subtract each request','shared setup once','derive the verdict','resolve deferred','earliest failure','before consuming','remaining budget','literal standalone error','excerpt boundary','inline scan only','Skip all secondary guides','duties exercised by assertions','batch relevant diffs','inactive options','Read unchanged code once','first uncaught error','Compare state across calls','fixture ambiguity','brittle expectations','misleading mocks','duplicated decisions','coverage gaps','wrong oracles','delayed or lost feedback','final transformation','conforming alternative','Complete setup needs no request','full scan below'],
    'test.excerpt': ['remove sibling assertions','apply each guard','reject a witness','opening verdict','Only for missing data','Different obligations','inputs and expected results','after the standard scan','every assertion separately','no verification','original fixture explicitly','wrong assertion','independent visible','execution is forbidden','only excerpt detection','complete inputs','every assertion','standard scan even for a cutoff','Never infer hidden outcomes','current baseline','nearby control','For uncertainty, wider scope or verification use the full scan below'],
    'test.clean.zh': ['未发现问题。','未發現問題。','--joint','no unresolved evidence'],
    'test.cutoff': ['every assertion','endpoint edits','--final','even if clean','Never infer complete protection'],
    'test.standard': ['wrong oracle','passing baseline','Check independence'],
    'test.numeric': ['Production defect (unscored)','--joint','---REPORT---','empty issues and digest'],
    'test.stateful': ['Stateful test evidence','reused mutable'],
    'test.replay': ['--final','--joint','controls'],
    'verify.go': ['verify_handles','open-handle','unverified'],
    'verify.predicate': ['bounded search','all integers','lean_review','Symptom → Source → Consequence → Remedy','Preserve both exits'],
    'verify.field': ['index only','application reach','integration evidence','checkRun'],
    'verify.batch': ['verify_batch','multi-file CI gates','failure']
  };
  for (const [name, parts] of Object.entries(routes)) {
    const source = parts.join('\n').replace(/\s+/g,' ').toLowerCase();
    for (const cue of required[name] ?? [])
      assert.ok(source.includes(cue.toLowerCase()), name + ' lost ' + cue);
    const paragraphs = parts.flatMap(part => part.split(/\n\s*\n/))
      .map(p => p.replace(/\s+/g,' ').trim()).filter(p => p.length >= 180);
    assert.equal(new Set(paragraphs).size, paragraphs.length, name + ' duplicates a passage');
  }
});

test('each diagnostic control has supporting, protected, uncertain and refuting cases', () => {
  const data = readFileSync(new URL('../evals/behavior/decision-controls.md', import.meta.url),'utf8');
  const rows = data.split('## Reading budgets')[0].split('\n').filter(line => line.startsWith('| ')).slice(2);
  assert.equal(rows.length,22);
  const focused = data.split('## Focused patch and excerpt checks')[1]
    .split('\n').filter(line => line.startsWith('| ')).slice(2);
  assert.ok(focused.length >= 3);
  rows.push(...focused);
  const labels = rows.map(row => row.split('|')[1].trim());
  assert.equal(new Set(labels).size, rows.length);
  for (const mode of ['Review','Audit','Debt','Health','Test','Verify'])
    assert.ok(labels.filter(label => label.split(' ')[0] === mode).length >= 2, mode);
  for (const row of rows) {
    const cases = row.split('|').slice(2,-1).map(field => field.trim());
    assert.equal(cases.length,4);
    assert.ok(cases.every(Boolean));
    assert.equal(new Set(cases).size,4);
  }
});

test('ambiguous requests name the adjacent owner in the exclusion', () => {
  for (const [mode, owner] of Object.entries({
    test: 'review', audit: 'debt', debt: 'audit', health: 'audit', review: 'verify'
  })) assert.ok(setup(mode).split('Do NOT trigger for:')[1].split('metadata:')[0]
    .includes('brooks-' + owner), mode);
});

test('documented route budgets match the checked fixture', () => {
  const doc = readFileSync(new URL('../evals/behavior/decision-controls.md', import.meta.url),'utf8');
  const rows = [...doc.matchAll(/^\| ([a-z.0-9]+) \| (?:\d+|—) \| (\d+) \|/gm)];
  assert.deepEqual(Object.fromEntries(rows.map(([,key,size]) => [key,Number(size)])), budgets);
});

test('inspection limits secondary reads without changing the full scan', () => {
  const [inspection, full] = setup('test').split('**Full scan outside inspection.**');
  assert.doesNotMatch(inspection, /[.]md\b/);
  assert.match(full, /reading-plan[.]md/);
  assert.match(full, /202,210p/);
});

test('default assumptions, durable effects and budget stops precede expansion', () => {
  const review = setup('review').split('**Runtime violations only.**')[0];
  const inspection = setup('test').split('**Full scan outside inspection.**')[0];
  assert.match(review, /representation alone/i);
  assert.match(review, /ordinary fallback/i);
  assert.match(review, /conflicting entry/i);
  assert.match(review, /unreadable/i);
  assert.match(inspection, /ambient settings/i);
  assert.match(inspection, /omitted operand/i);
  for (const guide of [review, inspection])
    assert.match(guide, /discovery counts/i);
});
