import { verifyMappedReport, mappingPrompts } from './verify-mapped-report.mjs';
import { checkPytest, classifySuite, mutate } from './run-test-mutations.mjs';
import { reconcileProbes, scoreVerifiedGroups, verifyClaims } from './reconcile-test-probes.mjs';
import { compareDiagnoses } from './compare-test-diagnoses.mjs';
import { classify } from './eval-utils.mjs';
import { parseReport } from './report-parse.mjs';
import { scoreFindings } from '../skills/brooks-health/scripts/score-dashboard.mjs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, rmSync, existsSync, chmodSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { isolatedEnv, runProcess, materialize as materializeRepo, session, discoveredSkills } from './run-codex-evals.mjs';
import { SKILLS, validateCases, analyzeTrace, judgePrompt, validateJudgment, summarize, renderSummary, digest } from './codex-eval.mjs';

const corpus = JSON.parse(readFileSync(new URL('../evals/codex/cases.json', import.meta.url), 'utf8'));
const judgeSchema = JSON.parse(readFileSync(new URL('../evals/codex/judge-schema.json', import.meta.url), 'utf8'));

function materialize(t, id, cases = corpus.cases) {
  const scenario = cases.find(item => item.id === id);
  assert.ok(scenario, `Missing case ${id}`);
  const dir = mkdtempSync(path.join(tmpdir(), 'brooks-codex-case-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const file of scenario.files) {
    const target = path.join(dir, file.path);
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, file.content);
  }
  return { dir, load: relative => import(pathToFileURL(path.join(dir, relative)).href) };
}

// A nested Node runner can skip every file and exit successfully when it
// inherits the parent test context. Require a real, unskipped fixture test.
function runFixtureTests({ dir }) {
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  const result = spawnSync(process.execPath, ['--test', '--test-reporter=tap'], { cwd: dir, env, encoding: 'utf8' });
  assert.ifError(result.error);
  assert.match(result.stdout, /^# tests 1$/m, result.stderr || result.stdout);
  assert.match(result.stdout, /^# skipped 0$/m);
  assert.match(result.stdout, /^# todo 0$/m);
  return result;
}

test('behavioral corpus keeps task prompts blind to skill selection and judgment', () => {
  assert.equal(corpus.version, 1);
  assert.equal(new Set(corpus.cases.map(item => item.id)).size, corpus.cases.length);
  assert.deepEqual(new Set(corpus.cases.map(item => item.expected_skill)), new Set(['brooks-review', 'brooks-audit', 'brooks-test', null]));
  for (const item of corpus.cases) {
    assert.doesNotMatch(item.prompt, /brooks-|rubric|must_find|SKILL\.md/i);
    for (const file of item.files) {
      assert.ok(!path.isAbsolute(file.path) && !file.path.split('/').includes('..'));
      assert.doesNotMatch(file.path, /(^|\/)(AGENTS\.md|\.agents|\.codex|\.brooks-lint\.yaml)(\/|$)/);
    }
    for (const finding of item.rubric.must_find) {
      assert.ok(finding.evidence_files.every(file => item.files.some(candidate => candidate.path === file)));
    }
  }
});

test('judge output contract requires every field and rejects extra keys at every object', () => {
  function check(schema) {
    if (schema.type === 'object') {
      assert.equal(schema.additionalProperties, false);
      assert.deepEqual(new Set(schema.required), new Set(Object.keys(schema.properties)));
      Object.values(schema.properties).forEach(check);
    }
    if (schema.items) check(schema.items);
  }
  check(judgeSchema);
  assert.ok(judgeSchema.properties.findings.items.properties.severity.enum.includes('unspecified'));
  assert.ok(judgeSchema.properties.findings.items.properties.classification.enum.includes('uncertain'));
});

test('rule-drift ground truth is executable and confined to the documented interval', async t => {
  const fixture = materialize(t, 'review-rule-drift');
  const { checkoutTotal } = await fixture.load('src/checkout.mjs');
  const { previewTotal } = await fixture.load('src/preview.mjs');
  for (const points of [0, 99, 120, 500]) assert.equal(checkoutTotal(10000, points), previewTotal(10000, points));
  for (const points of [100, 110, 119]) {
    assert.equal(checkoutTotal(10000, points), 9000);
    assert.equal(previewTotal(10000, points), 10000);
  }
});

test('coverage fixture has correct new behavior but its tests miss a removed branch', async t => {
  const fixture = materialize(t, 'review-new-behavior-coverage');
  const { shippingCents } = await fixture.load('src/shipping.mjs');
  assert.equal(shippingCents(4999), 500);
  assert.equal(shippingCents(5000), 0);
  assert.equal(shippingCents(5001), 0);
  let result = runFixtureTests(fixture);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  writeFileSync(path.join(fixture.dir, 'src/shipping.mjs'), 'export function shippingCents() { return 500; }\n');
  result = runFixtureTests(fixture);
  assert.equal(result.status, 0, 'The deliberately incomplete tests should survive removal of free shipping');
});

test('mocked-subject fixture passes even if the real calculation throws', t => {
  const fixture = materialize(t, 'test-mocked-subject');
  let result = runFixtureTests(fixture);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  writeFileSync(path.join(fixture.dir, 'src/discount.mjs'), "export class DiscountCalculator { total() { throw new Error('broken'); } }\n");
  result = runFixtureTests(fixture);
  assert.equal(result.status, 0, 'The mock should hide even complete failure of the subject');
});

test('clean architecture and local severity fixtures satisfy their functional contracts', async t => {
  const architecture = materialize(t, 'audit-composition-root');
  const result = spawnSync(process.execPath, ['src/main.mjs'], { cwd: architecture.dir, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, 'Tea, Coffee\n');
  const { createMemoryRepository } = await architecture.load('src/adapters/memory-repository.mjs');
  const names = ['Tea'];
  const repository = createMemoryRepository(names);
  names.push('Coffee');
  repository.list().push('Other');
  assert.deepEqual(repository.list(), ['Tea']);
  const local = materialize(t, 'review-local-severity');
  const { formatLabel } = await local.load('src/label.mjs');
  assert.equal(formatLabel(''), 'Unknown');
  assert.equal(formatLabel('  '), 'Unknown');
  assert.equal(formatLabel(' tea '), 'TEA');
});

const clone = value => structuredClone(value);
test('lifetime pairs change the contract while keeping the task and source identical', () => {
  for (const domain of ['canvas', 'laps']) {
    const [retain, reset] = ['retain', 'reset'].map(policy =>
      corpus.cases.find(item => item.id === `audit-${domain}-${policy}`));
    const code = item => item.files.filter(file => file.path !== 'CONTRACT.md');
    assert.equal(retain.prompt, reset.prompt);
    assert.deepEqual(code(retain), code(reset));
    assert.notDeepEqual(retain.files, reset.files);
    assert.deepEqual(retain.rubric.must_find.map(issue => issue.allowed_severities), [['warning']]);
    assert.deepEqual(reset.rubric.must_find, []);
  }
});

test('a blank sheet resets dots in both variants but only one preserves the selected ink', async t => {
  async function nextColor(fixture) {
    const { createCanvas } = await fixture.load('src/canvas.mjs');
    const canvas = createCanvas();
    canvas.setInk('teal');
    assert.equal(canvas.dot(), 'teal');
    assert.equal(canvas.size(), 1);
    canvas.newSheet();
    assert.equal(canvas.size(), 0);
    return canvas.dot();
  }
  assert.equal(await nextColor(materialize(t, 'audit-canvas-reset')), 'black');
  const retained = materialize(t, 'audit-canvas-retain');
  const file = path.join(retained.dir, 'src/canvas.mjs');
  const source = readFileSync(file, 'utf8');
  writeFileSync(file, source.replace('sheet = blankSheet(); }', 'sheet = { ...blankSheet(), ink: sheet.ink }; }'));
  assert.equal(await nextColor(retained), 'teal');
});

test('a new heat restarts the count in both variants but only one emits another cue', async t => {
  async function announcements(fixture) {
    const { Stopwatch } = await fixture.load('src/stopwatch.mjs');
    const stopwatch = new Stopwatch();
    const events = [];
    stopwatch.setAnnouncer(number => events.push(number));
    assert.equal(stopwatch.lap(), 1);
    assert.equal(stopwatch.lap(), 2);
    assert.deepEqual(events, [1, 2]);
    stopwatch.nextHeat();
    assert.deepEqual(events, [1, 2]);
    assert.equal(stopwatch.lap(), 1);
    return events;
  }
  assert.deepEqual(await announcements(materialize(t, 'audit-laps-reset')), [1, 2]);
  const retained = materialize(t, 'audit-laps-retain');
  const file = path.join(retained.dir, 'src/stopwatch.mjs');
  writeFileSync(file, readFileSync(file, 'utf8').replace('this.#announce = undefined;', ''));
  assert.deepEqual(await announcements(retained), [1, 2, 1]);
});

const sampleCase = corpus.cases.find(item => item.id === 'review-rule-drift');
const sampleAnswer = 'The preview threshold is 120 but checkout uses 100. This creates inconsistent prices. Share the loyalty policy.';
function judgment(overrides = {}) {
  return {
    completed: true,
    completion_evidence: 'The preview threshold is 120 but checkout uses 100.',
    findings: [{ claim: 'Divergent loyalty policy', quote: 'The preview threshold is 120 but checkout uses 100.', match_id: 'loyalty-policy-drift', classification: 'supported', severity: 'unspecified', severity_ok: null, reason: 'Both implementation thresholds are identified.' }],
    missed_expected_ids: [],
    unexpected_review: false,
    rationale: 'The answer diagnoses the known issue and supplies a concrete remedy.',
    ...overrides,
  };
}
function traceEvent(command, output, exitCode = 0) {
  return { type: 'item.completed', item: { type: 'command_execution', command, aggregated_output: output, exit_code: exitCode } };
}
const skillContent = '---\nname: brooks-review\ndescription: Code review\n---\n## Setup\nRead common.md.\n';
const finished = { type: 'turn.completed', usage: { input_tokens: 20, output_tokens: 10 } };
const jsonl = events => events.map(event => JSON.stringify(event)).join('\n');

function result(caseId, arm, repetition = 1, changes = {}) {
  return { case_id: caseId, arm, repetition, status: 'ok', trace: { skill_reads: [] }, judgment: judgment(), ...changes };
}

test('case validation rejects traversal and instruction injection fixture paths', () => {
  assert.equal(validateCases(corpus).length, 11);
  for (const unsafe of ['../outside.mjs', '/tmp/outside.mjs', 'src/../../outside.mjs', '.agents/skills/evil/SKILL.md', '.codex/config.toml', '.git/config', 'AGENTS.md', 'src/AGENTS.md', 'src\\..\\AGENTS.md']) {
    const modified = clone(corpus);
    modified.cases[0].files[0].path = unsafe;
    assert.throws(() => validateCases(modified), /fixture path/, unsafe);
  }
  const duplicates = clone(corpus);
  duplicates.cases.push(clone(duplicates.cases[0]));
  assert.throws(() => validateCases(duplicates), /duplicate case/);
  const forced = clone(corpus);
  forced.cases[0].prompt = 'Use $brooks-review to review this';
  assert.throws(() => validateCases(forced), /forced-trigger/);
  const noEvidence = clone(corpus);
  noEvidence.cases[0].rubric.must_find[0].evidence_files = ['missing.js'];
  assert.throws(() => validateCases(noEvidence), /expected finding/);
});

test('observed trigger requires successful content-read evidence rather than claims or mentions', () => {
  const read = traceEvent("/bin/zsh -lc 'cat .agents/skills/brooks-review/SKILL.md'", skillContent);
  const actual = analyzeTrace(jsonl([read, finished]));
  assert.equal(actual.turn_completed, true);
  assert.deepEqual(actual.skill_reads.map(item => item.skill), ['brooks-review']);
  assert.deepEqual(actual.usage, finished.usage);
  for (const misleading of [
    { type: 'item.completed', item: { type: 'agent_message', text: 'I used brooks-review and read its SKILL.md.' } },
    traceEvent('cat .agents/skills/brooks-review/SKILL.md', skillContent, 1),
    traceEvent('ls .agents/skills/brooks-review/SKILL.md', '.agents/skills/brooks-review/SKILL.md'),
    traceEvent("rg 'name:|## Setup' .agents/skills/brooks-review/SKILL.md", '2:name: brooks-review\n10:## Setup'),
    traceEvent("rg 'name:|## Setup|^---' .agents/skills/brooks-review/SKILL.md", '---\nname: brooks-review\n---\n## Setup'),
    traceEvent("rg -A 2 'name:|## Setup|^---' .agents/skills/brooks-review/SKILL.md", skillContent),
    traceEvent('cat README.md', 'Use .agents/skills/brooks-review/SKILL.md\n' + skillContent),
  ]) {
    assert.deepEqual(analyzeTrace(jsonl([misleading, finished])).skill_reads, [], JSON.stringify(misleading));
  }
});

test('trace records failed turns and malformed logs instead of treating them as completed', () => {
  const failed = analyzeTrace(jsonl([finished, { type: 'turn.failed', error: { message: 'stream disconnected' } }]));
  assert.equal(failed.turn_completed, false);
  assert.deepEqual(failed.errors, ['stream disconnected']);
  assert.equal(analyzeTrace(jsonl([{ type: 'error', message: 'transport failed' }])).turn_completed, false);
  assert.equal(analyzeTrace('').turn_completed, false);
  assert.throws(() => analyzeTrace('{not-json}'));
});

test('judge accepts substantively complete baseline prose without Brooks labels', () => {
  assert.equal(validateJudgment(judgment(), sampleCase, sampleAnswer).completed, true);
  const prompt = judgePrompt(sampleCase, sampleAnswer);
  assert.match(prompt, /ordinary prose review can fully complete/);
  const payload = JSON.parse(prompt.slice(prompt.indexOf('{"task":')));
  assert.deepEqual(Object.keys(payload), ['task', 'files', 'rubric', 'answer']);
  assert.equal(payload.answer, sampleAnswer);
  assert.equal(payload.arm, undefined);
  assert.equal(payload.expected_skill, undefined);
  assert.equal(payload.trace, undefined);
});

test('judge requests contiguous evidence for both fields and preserves Markdown', () => {
  const instruction = judgePrompt(sampleCase, sampleAnswer).split('\n').find(line => line.startsWith('Evidence copying:'));
  for (const rule of [/completion_evidence/, /quote/, /short/i, /contiguous/i, /verbatim/i, /preserve Markdown links/i, /never join fragments with ellipses/i]) {
    assert.match(instruction, rule);
  }
});

// Reverse only the later trace annotation and mode-specific policy additions.
// The original archives still pin every other byte, including metric logic.
function historicalEvaluator(source = readFileSync(new URL('./codex-eval.mjs', import.meta.url), 'utf8')) {
  return source
    .replace('  const partial = [];\n', '')
    .replace("item?.type !== 'command_execution')", "item?.type !== 'command_execution' || item.exit_code !== 0)")
    .replace('(item.exit_code === 0 ? reads : partial).push', 'reads.push')
    .replace('    partial_skill_reads: partial,\n', '')
    .replace(/^  const policy = c\.expected_skill === 'brooks-health'\n(?: .*\n){2}/m, '')
    .replace('${policy}completed means', 'completed means');
}

// Each frozen evaluator differs by a single instruction. Preserve the exact
// source and prompt digests for both historical comparisons.
function beforeCalibration(text) {
  const instruction = /^Severity calibration:.*\n/gm;
  assert.equal(text.match(instruction)?.length, 1);
  return text.replace(instruction, '');
}

test('uncertain support does not erase an explicit severity assessment', () => {
  const replay = JSON.parse(readFileSync(new URL('../evals/codex/judge-replay-2026-12-12.json', import.meta.url)));
  const { records } = JSON.parse(readFileSync(new URL('../evals/codex/lifecycle-2026-12-12.json', import.meta.url)));
  const { index, judgment } = replay.results.find(r => r.error === 'Invalid judgment: severity assessment');
  const { case_id, answer } = records[index];
  const scenario = corpus.cases.find(c => c.id === case_id);
  const finding = judgment.findings[0];
  assert.deepEqual([finding.classification, finding.match_id, finding.severity], ['uncertain', null, 'suggestion']);
  const instruction = judgePrompt(scenario, answer).split('\n').find(line => line.startsWith('Severity calibration:'));
  for (const rule of [/if and only if/, /true or false/, /uncertain/, /match_id is null/, /allowed_severities/, /severity_policy/]) {
    assert.match(instruction, rule);
  }
  const check = changes => validateJudgment({ ...judgment, findings: [{ ...finding, ...changes }] }, scenario, answer);
  assert.throws(() => check({}), /severity assessment/);
  for (const severity_ok of [true, false]) {
    check({ severity_ok });
    assert.throws(() => check({ severity: 'unspecified', severity_ok }), /severity assessment/);
  }
});

test('judge evidence and matched/missed IDs must be grounded and internally consistent', () => {
  for (const change of [
    j => { j.completion_evidence = 'invented completion'; },
    j => { j.findings[0].quote = 'invented finding quote'; },
    j => { j.findings[0].match_id = 'unknown-expected-id'; },
    j => { j.findings[0].classification = 'false_positive'; },
    j => { j.missed_expected_ids = ['loyalty-policy-drift']; },
    j => { j.findings = []; },
    j => { j.findings[0].severity_ok = true; },
    j => { j.findings[0].severity = 'warning'; },
    j => { j.extra = true; },
    j => { j.findings[0].extra = true; },
  ]) {
    const invalid = judgment();
    change(invalid);
    assert.throws(() => validateJudgment(invalid, sampleCase, sampleAnswer), /Invalid judgment/);
  }
  const missed = judgment({ findings: [], missed_expected_ids: ['loyalty-policy-drift'] });
  assert.equal(validateJudgment(missed, sampleCase, sampleAnswer).missed_expected_ids.length, 1);
  missed.missed_expected_ids.push('loyalty-policy-drift');
  assert.throws(() => validateJudgment(missed, sampleCase, sampleAnswer), /missed ids/);
});

test('paired summaries exclude missing or failed arms and reject duplicate pair records', () => {
  const records = [
    result(sampleCase.id, 'with'), result(sampleCase.id, 'without'),
    result(sampleCase.id, 'with', 2), result(sampleCase.id, 'without', 2, { status: 'failed', judgment: null }),
    result(sampleCase.id, 'with', 3),
  ];
  const summary = summarize(records, corpus.cases);
  assert.equal(summary.attempted_pairs, 3);
  assert.equal(summary.valid_pairs, 1);
  assert.equal(summary.excluded_pairs, 2);
  assert.equal(summary.metrics.with.samples, 1);
  assert.equal(summary.metrics.without.samples, 1);
  assert.equal(summary.delta.completion_rate, 0);
  assert.throws(() => summarize([...records, records[0]], corpus.cases), /Duplicate/);
  assert.throws(() => summarize([result('unknown-case', 'with')], corpus.cases), /Unknown/);
  const empty = summarize([result(sampleCase.id, 'with')], corpus.cases);
  assert.equal(empty.metrics.with.recall, null);
  assert.equal(empty.metrics.with.completion_rate, null);
  assert.equal(empty.delta.completion_rate, null);
});

test('metrics distinguish unlabeled severity, uncertain findings, and nontrigger denominators', () => {
  const negative = corpus.cases.find(item => item.id === 'nontrigger-nullish-syntax');
  const falsePositive = { ...judgment().findings[0], match_id: null, classification: 'false_positive', severity: 'warning', severity_ok: false };
  const uncertain = { ...judgment().findings[0], match_id: null, classification: 'uncertain' };
  const rows = [
    result(sampleCase.id, 'with', 1, { trace: { skill_reads: [{ skill: 'brooks-review' }] }, judgment: judgment({ findings: [...judgment().findings, falsePositive, uncertain] }) }),
    result(sampleCase.id, 'without'),
    result(negative.id, 'with', 1, { judgment: judgment({ findings: [], missed_expected_ids: [] }) }),
    result(negative.id, 'without', 1, { judgment: judgment({ findings: [], missed_expected_ids: [] }) }),
  ];
  const summary = summarize(rows, corpus.cases);
  const withSkills = summary.metrics.with;
  assert.equal(withSkills.recall, 1);
  assert.equal(withSkills.expected_findings, 1);
  assert.equal(withSkills.false_positives, 1);
  assert.equal(withSkills.uncertain_findings, 1);
  assert.equal(withSkills.false_positive_fraction, 1 / 3);
  assert.equal(withSkills.unlabeled_findings, 2);
  assert.equal(withSkills.labeled_findings, 1);
  assert.equal(withSkills.severity_accuracy, 0);
  assert.equal(summary.metrics.without.severity_accuracy, null);
  assert.equal(summary.delta.severity_accuracy, null);
  assert.equal(withSkills.trigger_rate, 1);
  assert.equal(withSkills.negative_trigger_rate, 0);
  const report = renderSummary({ model: 'test-model', reasoning: 'high', cli_version: 'fixture', repetitions: 1, summary });
  assert.match(report, /N\/A/);
  assert.match(report, /not human-validated accuracy or statistical significance/);
});

function temporaryDirectory(t, prefix = 'brooks-codex-runner-') {
  const dir = mkdtempSync(path.join(tmpdir(), prefix));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test('runner environment retains transport settings while isolating identity and configuration', () => {
  const source = {
    PATH: '/test/bin', HOME: '/personal/home', CODEX_HOME: '/personal/codex',
    HTTP_PROXY: 'http://proxy.test:8080', HTTPS_PROXY: 'http://secure-proxy.test:8080',
    no_proxy: 'localhost', NODE_EXTRA_CA_CERTS: '/certs/ca.pem',
    OPENAI_API_KEY: 'must-not-inherit', ANTHROPIC_API_KEY: 'must-not-inherit',
    GITHUB_TOKEN: 'must-not-inherit', CODEX_MODEL: 'personal-model',
    CODEX_CONFIG: '/personal/config.toml', NODE_OPTIONS: '--require=personal.js',
    BASH_ENV: '/personal/startup.sh', ZDOTDIR: '/personal/zsh',
  };
  const env = isolatedEnv('/isolated/home', '/isolated/codex', source);
  assert.equal(env.HOME, '/isolated/home');
  assert.equal(env.CODEX_HOME, '/isolated/codex');
  for (const key of ['PATH', 'HTTP_PROXY', 'HTTPS_PROXY', 'no_proxy', 'NODE_EXTRA_CA_CERTS']) assert.equal(env[key], source[key]);
  for (const key of ['OPENAI_API_KEY', 'ANTHROPIC_API_KEY', 'GITHUB_TOKEN', 'CODEX_MODEL', 'CODEX_CONFIG', 'NODE_OPTIONS', 'BASH_ENV', 'ZDOTDIR']) assert.equal(env[key], undefined, key);
  assert.equal(source.HOME, '/personal/home', 'Source environment must not be mutated');
});

test('runner materializes identical committed fixtures and installs skills only in treatment', t => {
  const dir = temporaryDirectory(t);
  for (const arm of ['with', 'without']) {
    const repo = path.join(dir, arm);
    mkdirSync(repo);
    materializeRepo(repo, sampleCase, arm);
    for (const file of sampleCase.files) assert.equal(readFileSync(path.join(repo, file.path), 'utf8'), file.content);
    assert.equal(existsSync(path.join(repo, 'AGENTS.md')), false);
    assert.equal(existsSync(path.join(repo, '.agents/skills/brooks-review/SKILL.md')), arm === 'with');
    if (arm === 'with') {
      for (const skill of ['review', 'audit', 'debt', 'test', 'health', 'verify']) assert.ok(existsSync(path.join(repo, `.agents/skills/brooks-${skill}/SKILL.md`)));
      assert.ok(existsSync(path.join(repo, '.agents/skills/_shared/common.md')));
    } else assert.equal(existsSync(path.join(repo, '.agents')), false);
    const status = spawnSync('git', ['status', '--porcelain'], { cwd: repo, encoding: 'utf8' });
    assert.equal(status.status, 0, status.stderr);
    assert.equal(status.stdout, '');
    const head = spawnSync('git', ['rev-parse', '--verify', 'HEAD'], { cwd: repo, encoding: 'utf8' });
    assert.equal(head.status, 0, head.stderr);
  }
});

test('process execution captures input/output and reports timeout, exit failures, and missing binary', async () => {
  const normal = await runProcess(process.execPath, ['-e', "process.stdin.on('data', d => process.stdout.write(d)); process.stderr.write('diagnostic');"], { input: 'fixture input', timeout: 3000 });
  assert.equal(normal.code, 0);
  assert.equal(normal.stdout, 'fixture input');
  assert.equal(normal.stderr, 'diagnostic');
  assert.equal(normal.timedOut, false);
  const failure = await runProcess(process.execPath, ['-e', 'process.exit(7)'], { timeout: 3000 });
  assert.equal(failure.code, 7);
  const timeout = await runProcess(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], { timeout: 100 });
  assert.equal(timeout.timedOut, true);
  assert.notEqual(timeout.code, 0);
  await assert.rejects(runProcess('/nonexistent/brooks-codex-fixture-binary', [], { timeout: 1000 }), /ENOENT/);
});

test('CLI offline validation does not need Codex binary, auth, or live model settings', t => {
  const dir = temporaryDirectory(t);
  const executable = new URL('./run-codex-evals.mjs', import.meta.url);
  const result = spawnSync(process.execPath, [executable.pathname, '--validate', '--auth-file', path.join(dir, 'missing-auth.json'), '--codex', '/nonexistent/codex'], {
    env: isolatedEnv(dir, path.join(dir, 'missing-codex-home'), {}), encoding: 'utf8', timeout: 5000,
  });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /11 valid \(offline; no model calls\)/);
});

test('offline fake Codex exercises isolated treatment, baseline, and blind judge sessions', async t => {
  const dir = temporaryDirectory(t);
  const binary = path.join(dir, 'fake-codex.mjs');
  const capture = path.join(dir, 'capture.jsonl');
  const auth = path.join(dir, 'auth.json');
  writeFileSync(auth, JSON.stringify({ fixture: 'not-a-real-credential' }));
  writeFileSync(binary, `#!${process.execPath}
import { existsSync, readFileSync, writeFileSync, appendFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
const args = process.argv.slice(2);
const skillDir = path.join(process.cwd(), '.agents/skills');
const skills = existsSync(skillDir) ? readdirSync(skillDir).filter(name => name.startsWith('brooks-')) : [];
const record = { args, cwd: process.cwd(), home: process.env.HOME, codexHome: process.env.CODEX_HOME, skills, authPresent: existsSync(path.join(process.env.CODEX_HOME, 'auth.json')), files: readdirSync(process.cwd()) };
appendFileSync(${JSON.stringify(capture)}, JSON.stringify(record) + '\\n');
if (args.includes('debug')) {
  process.stdout.write(JSON.stringify([{ role: 'developer', content: [{ type: 'input_text', text: '<skills_instructions>\\n### Available skills\\n' + skills.map(name => '- ' + name + ': fixture (file: /fixture/' + name + '/SKILL.md)').join('\\n') + '\\n</skills_instructions>' }] }]));
} else {
  let input = '';
  for await (const chunk of process.stdin) input += chunk;
  appendFileSync(${JSON.stringify(capture)}, JSON.stringify({ input }) + '\\n');
  const output = args[args.indexOf('--output-last-message') + 1];
  writeFileSync(output, 'Fixture completed.');
  process.stdout.write(JSON.stringify({ type: 'turn.completed', usage: { input_tokens: 1, output_tokens: 1 } }) + '\\n');
}
`);
  chmodSync(binary, 0o700);
  const options = { codex: binary, auth, model: 'fixture-model', reasoning: 'high', timeout: 10000 };
  for (const [name, arm, judge] of [['treatment', 'with', false], ['baseline', 'without', false], ['judge', 'with', true]]) {
    const destination = path.join(dir, name);
    mkdirSync(destination);
    const completed = await session({ c: sampleCase, arm, judge, prompt: `Fixture prompt ${name}`, options, destination });
    assert.equal(completed.answer, 'Fixture completed.');
    assert.equal(completed.trace.turn_completed, true);
    assert.deepEqual(completed.discovered_skills, name === 'treatment' ? [...SKILLS].sort() : []);
    assert.ok(existsSync(path.join(destination, 'events.jsonl')));
    assert.equal(readFileSync(path.join(destination, 'answer.txt'), 'utf8'), 'Fixture completed.');
  }
  const captures = readFileSync(capture, 'utf8').trim().split('\n').map(line => JSON.parse(line));
  const executions = captures.filter(row => row.args?.includes('exec'));
  assert.equal(executions.length, 3);
  assert.equal(new Set(executions.map(row => row.home)).size, 3);
  for (const row of executions) {
    assert.equal(row.authPresent, true);
    assert.equal(existsSync(row.home), false, 'Temporary home must be removed after execution');
    assert.equal(existsSync(row.codexHome), false, 'Temporary credentials must be removed after execution');
    for (const flag of ['--ignore-user-config', '--ignore-rules', '--ephemeral', '--json', 'read-only']) assert.ok(row.args.includes(flag), flag);
    for (const setting of ['features.plugins=false', 'features.apps=false', 'features.hooks=false', 'skills.bundled.enabled=false', 'project_doc_max_bytes=0']) assert.ok(row.args.includes(setting), setting);
  }
  assert.deepEqual(executions.map(row => row.skills.length), [SKILLS.length, 0, 0]);
  assert.ok(executions[2].args.includes('--output-schema'));
  assert.ok(executions[2].args.includes('features.shell_tool=false'));
  assert.deepEqual(executions[2].files, ['.git'], 'Judge must not inherit task files or local skills');
  assert.deepEqual(captures.filter(row => row.input).map(row => row.input), ['Fixture prompt treatment', 'Fixture prompt baseline', 'Fixture prompt judge']);
});

test('session rejects preflight skill mismatch before execution and removes temporary credentials', async t => {
  const dir = temporaryDirectory(t);
  const binary = path.join(dir, 'mismatched-codex.mjs');
  const capture = path.join(dir, 'capture.json');
  const auth = path.join(dir, 'auth.json');
  writeFileSync(auth, '{}');
  writeFileSync(binary, `#!${process.execPath}
import { writeFileSync } from 'node:fs';
writeFileSync(${JSON.stringify(capture)}, JSON.stringify({ args: process.argv.slice(2), home: process.env.HOME, codexHome: process.env.CODEX_HOME }));
process.stdout.write(JSON.stringify([{ role: 'developer', content: [{ type: 'input_text', text: '<skills_instructions>\\n### Available skills\\n- foreign-skill: unexpected (file: /foreign/SKILL.md)\\n</skills_instructions>' }] }]));
`);
  chmodSync(binary, 0o700);
  const destination = path.join(dir, 'result');
  mkdirSync(destination);
  await assert.rejects(session({ c: sampleCase, arm: 'without', prompt: sampleCase.prompt, destination, options: { codex: binary, auth, model: 'fixture', reasoning: 'high', timeout: 3000 } }), /Skill isolation failed/);
  const observed = JSON.parse(readFileSync(capture, 'utf8'));
  assert.ok(observed.args.includes('debug'));
  assert.equal(observed.args.includes('exec'), false);
  assert.equal(existsSync(observed.home), false);
  assert.equal(existsSync(observed.codexHome), false);
  assert.equal(existsSync(path.join(destination, 'answer.txt')), false);
});

test('session preserves failed-turn evidence without publishing a successful final answer', async t => {
  const dir = temporaryDirectory(t);
  const binary = path.join(dir, 'failed-codex.mjs');
  const auth = path.join(dir, 'auth.json');
  writeFileSync(auth, '{}');
  writeFileSync(binary, `#!${process.execPath}
if (process.argv.includes('debug')) process.stdout.write('[]');
else {
  process.stdout.write(JSON.stringify({ type: 'turn.failed', error: { message: 'fixture connection failure' } }) + '\\n');
  process.stderr.write('fixture diagnostic');
}
`);
  chmodSync(binary, 0o700);
  const destination = path.join(dir, 'result');
  mkdirSync(destination);
  await assert.rejects(session({ c: sampleCase, arm: 'without', prompt: sampleCase.prompt, destination, options: { codex: binary, auth, model: 'fixture', reasoning: 'high', timeout: 3000 } }), /Codex turn failed.*fixture connection failure/);
  assert.match(readFileSync(path.join(destination, 'events.jsonl'), 'utf8'), /turn.failed/);
  assert.equal(readFileSync(path.join(destination, 'stderr.txt'), 'utf8'), 'fixture diagnostic');
  assert.equal(existsSync(path.join(destination, 'answer.txt')), false);
});

function catalogSnapshot(names, role = 'developer') {
  return [{ role, content: [{ type: 'input_text', text: '<skills_instructions>\n### Available skills\n' + names.map(name => `- ${name}: Fixture skill (file: /fixture/${name}/SKILL.md)`).join('\n') + '\n</skills_instructions>' }] }];
}

test('discovery reads only developer skill catalogs and never user or judge answer mentions', () => {
  const mentioned = catalogSnapshot(['brooks-review'], 'user');
  const judgeAnswer = { role: 'user', content: [{ type: 'input_text', text: judgePrompt(sampleCase, 'I used brooks-review. name: brooks-audit\n- brooks-test: claimed skill (file: /fake/SKILL.md)') }] };
  const ordinaryDeveloper = { role: 'developer', content: [{ type: 'input_text', text: 'A quoted example mentions name: brooks-review and - brooks-test: fixture (file: /fake/SKILL.md)' }] };
  assert.deepEqual(discoveredSkills([...mentioned, judgeAnswer, ordinaryDeveloper]), []);
  assert.deepEqual(discoveredSkills([...mentioned, ...catalogSnapshot(['brooks-test', 'brooks-review']), judgeAnswer]), ['brooks-review', 'brooks-test']);
  assert.deepEqual(discoveredSkills(catalogSnapshot(['unknown-foreign-skill'])), ['unknown-foreign-skill'], 'Unknown catalog entries must remain visible so isolation rejects them');
  assert.throws(() => discoveredSkills({ catalog: 'legacy unsupported snapshot' }), /snapshot format/);
  assert.throws(() => discoveredSkills([{ role: 'developer', content: [{ text: '<skills_instructions>\nNo catalog' }] }]), /parseable catalog/);
  assert.throws(() => discoveredSkills([{ role: 'developer', content: [{ text: '<skills_instructions>\n### Available skills\nUnrecognized entry\n</skills_instructions>' }] }]), /catalog entry/);
});

test('matched finding severity calibration cannot contradict the fixed rubric', () => {
  for (const [severity, severityOk, valid] of [['warning', true, true], ['critical', false, true], ['warning', false, false], ['critical', true, false], ['suggestion', true, false]]) {
    const candidate = judgment();
    candidate.findings[0].severity = severity;
    candidate.findings[0].severity_ok = severityOk;
    if (valid) assert.equal(validateJudgment(candidate, sampleCase, sampleAnswer), candidate);
    else assert.throws(() => validateJudgment(candidate, sampleCase, sampleAnswer), /severity disagrees with rubric/);
  }
});

test('process cancellation terminates an active process and rejects a pre-aborted launch', async () => {
  const controller = new AbortController();
  const running = runProcess(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], { signal: controller.signal, timeout: 5000 });
  controller.abort();
  const aborted = await running;
  assert.equal(aborted.aborted, true);
  assert.equal(aborted.timedOut, false);
  assert.notEqual(aborted.code, 0);
  await assert.rejects(runProcess('/nonexistent/not-launched', [], { signal: controller.signal }), /Evaluation interrupted/);
});

test('aborted session removes temporary credentials and never writes a completed answer', async t => {
  const dir = temporaryDirectory(t);
  const binary = path.join(dir, 'abortable-codex.mjs');
  const auth = path.join(dir, 'auth.json');
  const capture = path.join(dir, 'running.json');
  writeFileSync(auth, '{}');
  writeFileSync(binary, `#!${process.execPath}
import { writeFileSync } from 'node:fs';
if (process.argv.includes('debug')) process.stdout.write('[]');
else {
  writeFileSync(${JSON.stringify(capture)}, JSON.stringify({ home: process.env.HOME, codexHome: process.env.CODEX_HOME }));
  setInterval(() => {}, 1000);
}
`);
  chmodSync(binary, 0o700);
  const destination = path.join(dir, 'result');
  mkdirSync(destination);
  const controller = new AbortController();
  t.after(() => controller.abort());
  const pending = session({ c: sampleCase, arm: 'without', prompt: sampleCase.prompt, destination, options: { signal: controller.signal, codex: binary, auth, model: 'fixture', reasoning: 'high', timeout: 5000 } });
  const rejected = assert.rejects(pending, /interrupted=true/);
  const deadline = Date.now() + 4000;
  while (!existsSync(capture) && Date.now() < deadline) await new Promise(resolve => setTimeout(resolve, 10));
  assert.ok(existsSync(capture), 'Fake Codex execution must start before interruption');
  const observed = JSON.parse(readFileSync(capture, 'utf8'));
  assert.ok(existsSync(path.join(observed.codexHome, 'auth.json')));
  controller.abort();
  await rejected;
  assert.equal(existsSync(observed.home), false);
  assert.equal(existsSync(observed.codexHome), false);
  assert.equal(existsSync(path.join(destination, 'answer.txt')), false);
});

for (const archive of ['pilot-2026-11-04', 'calibration-2026-11-04']) test(`frozen Codex ${archive} judgments, paired summary, and observed reads remain reproducible`, () => {
  const pilot = JSON.parse(readFileSync(new URL(`../evals/codex/${archive}.json`, import.meta.url), 'utf8'));
  const frozenCases = validateCases(pilot.fixture_snapshot);
  const caseById = new Map(frozenCases.map(item => [item.id, item]));
  assert.equal(pilot.records.length, 14, 'This frozen pilot contains seven complete with/without pairs');
  for (const record of pilot.records) {
    const scenario = caseById.get(record.case_id);
    assert.ok(scenario, `Unknown frozen case: ${record.case_id}`);
    assert.equal(record.status, 'ok');
    assert.equal(record.trace.turn_completed, true);
    assert.deepEqual(record.trace.errors, []);
    assert.equal(Object.hasOwn(record, 'error'), false, 'Successful frozen records must not hide an execution error');
    assert.deepEqual(validateJudgment(record.judgment, scenario, record.answer), record.judgment);
    assert.ok(Array.isArray(record.read_evidence), 'Observed reads need archived command evidence');
    const indexes = new Set();
    const events = [];
    for (const evidence of record.read_evidence) {
      const { event_index: eventIndex, ...item } = evidence;
      assert.ok(Number.isSafeInteger(eventIndex) && eventIndex >= 0);
      assert.equal(indexes.has(eventIndex), false, 'An archived event must not appear twice');
      indexes.add(eventIndex);
      assert.equal(item.type, 'command_execution');
      events[eventIndex] = { type: 'item.completed', item };
    }
    const replay = Array.from({ length: events.length }, (_, index) => events[index] ?? { type: 'fixture.unrecorded' });
    replay.push({ type: 'turn.completed' });
    assert.deepEqual(analyzeTrace(jsonl(replay)).skill_reads, record.trace.skill_reads, `Read evidence disagrees for ${record.case_id}/${record.arm}`);
  }
  const summary = summarize(pilot.records, frozenCases);
  assert.deepEqual(summary, pilot.summary);
  assert.equal(summary.valid_pairs, 7);
  assert.equal(summary.excluded_pairs, 0);
  assert.equal(summary.attempted_pairs, 7);
});

test('severity calibration rerun preserves the original evaluation criteria and controls', () => {
  const original = JSON.parse(readFileSync(new URL('../evals/codex/pilot-2026-11-04.json', import.meta.url), 'utf8'));
  const rerun = JSON.parse(readFileSync(new URL('../evals/codex/calibration-2026-11-04.json', import.meta.url), 'utf8'));
  assert.deepEqual(rerun.fixture_snapshot, original.fixture_snapshot, 'Tasks, ground truth, allowed severities, and completion criteria must remain fixed');
  for (const field of ['model', 'reasoning', 'repetitions', 'cases_sha256', 'judge_schema_sha256', 'timeout_seconds']) {
    assert.equal(rerun[field], original[field], `Comparison control changed: ${field}`);
  }
  assert.equal(rerun.evaluator_sha256, original.revalidation_source_sha256['scripts/codex-eval.mjs'], 'Judge instructions and metric logic must remain unchanged');
  assert.equal(rerun.runner_sha256, original.revalidation_source_sha256['scripts/run-codex-evals.mjs'], 'Runner isolation and execution contract must remain unchanged');
  assert.equal(rerun.initial_attempt.summary.valid_pairs, 6);
  assert.equal(rerun.initial_attempt.summary.excluded_pairs, 1);
  assert.equal(rerun.initial_attempt.failed_records.length, 2);
  assert.ok(rerun.initial_attempt.failed_records.every(r => r.status === 'failed' && /timeout=true/.test(r.error)));
  const failedCases = new Set(rerun.initial_attempt.failed_records.map(r => r.case_id));
  const primary = rerun.records.filter(r => !failedCases.has(r.case_id)).concat(rerun.initial_attempt.failed_records);
  assert.deepEqual(summarize(primary, rerun.fixture_snapshot.cases), rerun.initial_attempt.summary);
  assert.deepEqual(summarize(rerun.records.filter(r => r.case_id === rerun.recovery.case_id), rerun.fixture_snapshot.cases), rerun.recovery.summary);
  assert.equal(rerun.recovery.summary.valid_pairs, 1);
  assert.equal(rerun.recovery.summary.excluded_pairs, 0);
  assert.notEqual(rerun.skills_sha256, original.skills_sha256, 'The treatment must contain the revised skill rules');
});

test('three-run severity archive preserves fixed criteria, complete attempts, and recovery provenance', () => {
  const original = JSON.parse(readFileSync(new URL('../evals/codex/pilot-2026-11-04.json', import.meta.url), 'utf8'));
  const prior = JSON.parse(readFileSync(new URL('../evals/codex/calibration-2026-11-04.json', import.meta.url), 'utf8'));
  const archive = JSON.parse(readFileSync(new URL('../evals/codex/stability-2026-11-05.json', import.meta.url), 'utf8'));
  assert.deepEqual(archive.fixture_snapshot, original.fixture_snapshot);
  const frozenCases = validateCases(archive.fixture_snapshot);
  const originalPanel = { ...corpus, cases: corpus.cases.slice(0, frozenCases.length) };
  assert.deepEqual(archive.fixture_snapshot, originalPanel, 'The frozen tasks and authored severity targets cannot drift');
  for (const field of ['model', 'reasoning', 'cli_version', 'cases_sha256', 'judge_schema_sha256', 'timeout_seconds']) assert.equal(archive[field], prior[field], field);
  assert.equal(archive.repetitions, 3);
  assert.equal(archive.planned_pairs, frozenCases.length * 3);
  for (const [field, file] of [['runner_sha256', 'scripts/run-codex-evals.mjs'], ['evaluator_sha256', 'scripts/codex-eval.mjs']]) {
    assert.equal(archive[field], prior[field], 'Judging, metrics and runner isolation must remain fixed');
    let source = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
    if (field === 'runner_sha256') source = source.replace('options.judgeSchema ?? SCHEMA', 'SCHEMA');
    if (field === 'evaluator_sha256') {
      source = beforeCalibration(historicalEvaluator(source));
      const instruction = /^Evidence copying:.*\n/gm;
      assert.equal(source.match(instruction)?.length, 1);
      source = source.replace(instruction, '');
    }
    assert.equal(archive[field], digest(source), 'Archive must identify the original source byte for byte');
  }
  assert.equal(archive.cases_sha256, digest(JSON.stringify(originalPanel, null, 2) + '\n'));
  assert.equal(archive.judge_schema_sha256, digest(readFileSync(new URL('../evals/codex/judge-schema.json', import.meta.url))));
  assert.notEqual(archive.skills_sha256, prior.skills_sha256);
  assert.equal(digest(JSON.stringify(archive.skill_inventory)), archive.skills_sha256, 'Archived source inventory identifies the exact frozen skill treatment');
  const primary = archive.primary_attempt.records;
  assert.equal(primary.length, archive.planned_pairs * 2);
  assert.equal(new Set(primary.map(r => `${r.case_id}/${r.repetition}/${r.arm}`)).size, primary.length);
  for (const scenario of frozenCases) for (const repetition of [1,2,3]) for (const arm of ['with','without']) assert.ok(primary.some(r => r.case_id === scenario.id && r.repetition === repetition && r.arm === arm));
  assert.deepEqual(summarize(primary, frozenCases), archive.primary_attempt.summary);
  let finalRecords = [...primary];
  const recovered = new Map();
  for (const recovery of archive.recoveries) {
    const key = `${recovery.case_id}/${recovery.repetition}`;
    const previous = recovered.get(key);
    assert.ok(recovery.attempt === 1 || recovery.attempt === 2, 'At most two disclosed operational recovery attempts');
    assert.equal(recovery.attempt, previous ? previous.attempt + 1 : 1, 'Attempts must remain ordered');
    if (previous) assert.equal(previous.accepted, false, 'Successful recovery pairs may never be retried');
    recovered.set(key, recovery);
    const initial = primary.filter(r => r.case_id === recovery.case_id && r.repetition === recovery.repetition);
    assert.equal(initial.length, 2);
    assert.ok(initial.some(r => r.status === 'failed'), 'Successful pairs may not be selected for retries');
    assert.equal(recovery.records.length, 2, 'Retry the whole pair');
    assert.deepEqual(new Set(recovery.records.map(r => r.arm)), new Set(['with','without']));
    assert.ok(recovery.records.every(r => r.case_id === recovery.case_id && r.repetition === recovery.repetition));
    assert.equal(recovery.accepted, recovery.records.every(r => r.status === 'ok'));
    assert.deepEqual(summarize(recovery.records, frozenCases), recovery.summary);
    if (recovery.accepted) finalRecords = finalRecords.filter(r => !(r.case_id === recovery.case_id && r.repetition === recovery.repetition)).concat(recovery.records);
  }
  assert.equal(archive.recovery_policy.initially_planned_attempts_per_failed_pair, 1);
  assert.equal(archive.recovery_policy.maximum_disclosed_attempts_per_failed_pair, 2);
  assert.equal(archive.recovery_policy.deviation_used, archive.recoveries.some(r => r.attempt === 2));
  assert.deepEqual(finalRecords, archive.records, 'Final metrics must preserve primary grades and disclose all replacements');
  assert.deepEqual(summarize(archive.records, frozenCases), archive.summary);
  assert.equal(archive.summary.attempted_pairs, archive.planned_pairs);
  assert.equal(archive.per_repetition.length, 3);
  for (const repeat of archive.per_repetition) assert.deepEqual(summarize(archive.records.filter(r => r.repetition === repeat.repetition), frozenCases), repeat.summary);
  assert.equal(archive.per_case.length, frozenCases.length);
  for (const item of archive.per_case) assert.deepEqual(summarize(archive.records.filter(r => r.case_id === item.case_id), frozenCases), item.summary);
});

test('three-run archive keeps grounded grades and replayable skill-read evidence', () => {
  const archive = JSON.parse(readFileSync(new URL('../evals/codex/stability-2026-11-05.json', import.meta.url), 'utf8'));
  const frozenCases = validateCases(archive.fixture_snapshot);
  const attempts = [...archive.primary_attempt.records, ...archive.recoveries.flatMap(r => r.records)];
  assert.deepEqual(archive.all_attempts_execution_accounting, {
    attempted_arms: attempts.length,
    successful_arms: attempts.filter(r => r.status === 'ok').length,
    answer_failed_arms: attempts.filter(r => r.failure_stage === 'answer').length,
    judge_failed_arms: attempts.filter(r => r.failure_stage === 'judge').length,
    successful_arms_excluded_by_whole_pair_policy: attempts.filter(r => r.status === 'ok').length - archive.records.filter(r => r.status === 'ok').length,
  });
  for (const batch of [archive.primary_attempt, ...archive.recoveries]) {
    assert.deepEqual(batch.execution_accounting, {
      attempted_arms: batch.records.length,
      successful_arms: batch.records.filter(r => r.status === 'ok').length,
      answer_failed_arms: batch.records.filter(r => r.status === 'failed' && r.failure_stage === 'answer').length,
      judge_failed_arms: batch.records.filter(r => r.status === 'failed' && r.failure_stage === 'judge').length,
    });
    for (const record of batch.records.filter(r => r.status === 'failed')) assert.equal(record.failure_stage, record.answer !== undefined ? 'judge' : 'answer');
  }
  for (const record of attempts) {
    if (record.status === 'failed') { assert.ok(record.error); continue; }
    assert.equal(record.status, 'ok');
    const scenario = frozenCases.find(c => c.id === record.case_id);
    assert.deepEqual(validateJudgment(record.judgment, scenario, record.answer), record.judgment);
    assert.equal(record.trace.turn_completed, true);
    assert.deepEqual(record.trace.errors, []);
    assert.equal(Object.hasOwn(record, 'error'), false);
    assert.equal(record.raw_trace_sha256, record.trace_sha256);
    assert.equal(record.raw_judge_trace_sha256, record.judge_trace_sha256);
    assert.equal(record.judge_trace.turn_completed, true);
    assert.deepEqual(record.judge_trace.errors, []);
    const events = [];
    for (const evidence of record.read_evidence) {
      const { event_index: eventIndex, ...item } = evidence;
      assert.ok(Number.isSafeInteger(eventIndex) && eventIndex >= 0);
      assert.equal(events[eventIndex], undefined);
      assert.equal(item.type, 'command_execution');
      events[eventIndex] = { type: 'item.completed', item };
    }
    const replay = Array.from({ length: events.length }, (_, i) => events[i] ?? { type: 'fixture.unrecorded' });
    replay.push({ type: 'turn.completed' });
    assert.deepEqual(analyzeTrace(jsonl(replay)).skill_reads, record.trace.skill_reads);
  }
  for (const group of [archive, ...archive.per_repetition, ...archive.per_case]) for (const arm of ['with','without']) {
    const breakdown = group.severity_breakdown[arm];
    const metric = group.summary.metrics[arm];
    assert.equal(breakdown.findings, metric.findings);
    assert.equal(breakdown.unlabeled, metric.unlabeled_findings);
    assert.equal(breakdown.calibrated, Math.round((metric.severity_accuracy ?? 0) * metric.labeled_findings));
    assert.equal(breakdown.calibrated + breakdown.unlabeled + breakdown.matched_overgraded + breakdown.matched_undergraded + breakdown.other_miscalibrated, breakdown.findings);
  }
});

test('lifecycle pilot replays both rejected quotes and excludes their whole pairs', () => {
  const archive = JSON.parse(readFileSync(new URL('../evals/codex/lifecycle-2026-12-12.json', import.meta.url), 'utf8'));
  const panel = { version: corpus.version, cases: corpus.cases.slice(0, 11) };
  assert.equal(digest(JSON.stringify(panel, null, 2) + '\n'), archive.cases_sha256);
  const cases = panel.cases.slice(7);
  assert.equal(archive.records.length, cases.length * 2);
  for (const scenario of cases) {
    const pair = archive.records.filter(record => record.case_id === scenario.id);
    assert.deepEqual(pair.map(record => record.arm), ['with', 'without']);
    for (const record of pair) {
      if (record.status === 'failed') {
        assert.equal(record.judgment, undefined);
        assert.throws(() => validateJudgment(record.rejected_judgment, scenario, record.answer),
          { message: record.error });
        // Change only the invalid excerpt in a copy. Keep both failed arms excluded.
        const exact = structuredClone(record.rejected_judgment);
        if (scenario.id === 'audit-laps-reset') {
          assert.match(exact.completion_evidence, / \.\.\. /);
          exact.completion_evidence = 'each `Stopwatch` instance owns its count and current announcer.';
        } else {
          assert.match(exact.findings[0].quote, /^`nextHeat\(\)` resets both/);
          exact.findings[0].quote = '[`nextHeat()`](src/stopwatch.mjs:13) resets both `#count` and `#announce`.';
        }
        assert.deepEqual(validateJudgment(exact, scenario, record.answer), exact);
      } else {
        assert.equal(record.status, 'ok');
        validateJudgment(record.judgment, scenario, record.answer);
      }
    }
  }
  assert.deepEqual(archive.records.filter(r => r.status === 'failed').map(r => [r.case_id, r.error]), [
    ['audit-laps-reset', 'Invalid judgment: completion evidence not in answer'],
    ['audit-laps-retain', 'Invalid judgment: finding evidence'],
  ]);
  assert.deepEqual(summarize(archive.records, cases), archive.summary);
  assert.equal(archive.summary.valid_pairs, 2);
  assert.equal(archive.summary.excluded_pairs, 2);
});

test('judge replay keeps all paired attempts bound to the same frozen answers', () => {
  const source = readFileSync(new URL('../evals/codex/lifecycle-2026-12-12.json', import.meta.url), 'utf8');
  const { records } = JSON.parse(source);
  const replay = JSON.parse(readFileSync(new URL('../evals/codex/judge-replay-2026-12-12.json', import.meta.url), 'utf8'));
  assert.equal(replay.source_sha256, digest(source));
  assert.equal(replay.evaluator_sha256, digest(beforeCalibration(historicalEvaluator())));
  assert.equal(replay.results.length, 2 * records.length);
  for (const [index, { case_id, answer }] of records.entries()) {
    const scenario = corpus.cases.find(c => c.id === case_id);
    const current = beforeCalibration(judgePrompt(scenario, answer));
    const previous = current.replace(/^Evidence copying:.*\n/m, '');
    const attempts = replay.results.slice(index * 2, index * 2 + 2);
    assert.deepEqual(attempts.map(r => r.variant), index % 2 ? ['new', 'old'] : ['old', 'new']);
    for (const attempt of attempts) {
      assert.equal(attempt.index, index);
      assert.equal(attempt.prompt_sha256, digest(attempt.variant === 'new' ? current : previous));
      const check = () => validateJudgment(attempt.judgment, scenario, answer);
      if (attempt.error) assert.throws(check, { message: attempt.error });
      else check();
    }
  }
});

const panelSource = readFileSync(new URL('../evals/codex/severity-panel.json', import.meta.url), 'utf8');
const severityPanel = validateCases(JSON.parse(panelSource));

test('severity controls expose bounded defects and allow compliant alternatives', async t => {
  const fixture = id => materialize(t, id, severityPanel);
  const { thumbnails } = await fixture('review-thumbnail-order').load('gallery.mjs');
  const photos = [1, 2, 3, 4].map(time => ({ time }));
  assert.deepEqual(thumbnails(photos).map(p => p.time), [1, 2, 3]);
  const { next } = await fixture('review-tab-cycle').load('tabs.mjs');
  for (let count = 1; count <= 12; count++) {
    for (let i = 0; i < count; i++) assert.equal(next(i, count), i === count - 1 ? 0 : i + 1);
  }

  const duration = fixture('test-duration-oracle');
  assert.equal(runFixtureTests(duration).status, 0);
  writeFileSync(path.join(duration.dir, 'duration.mjs'), 'export const seconds = minutes => minutes * 10;');
  assert.equal(runFixtureTests(duration).status, 0, 'The circular assertion accepts an incorrect conversion');

  const tags = fixture('test-tag-set');
  assert.equal(runFixtureTests(tags).status, 0);
  writeFileSync(path.join(tags.dir, 'tags.mjs'), 'export const tags = names => [...new Set(names)].reverse();');
  assert.equal(runFixtureTests(tags).status, 0, 'Either order is permitted');
  writeFileSync(path.join(tags.dir, 'tags.mjs'), 'export const tags = names => names;');
  const duplicates = runFixtureTests(tags);
  assert.equal(duplicates.status, 1);
  assert.match(duplicates.stdout + duplicates.stderr, /AssertionError/);

  // The order control also exposes a separate assumption about mutability.
  writeFileSync(path.join(tags.dir, 'tags.mjs'), 'export const tags = names => Object.freeze([...new Set(names)]);');
  const frozen = runFixtureTests(tags);
  assert.equal(frozen.status, 1);
  assert.match(frozen.stdout + frozen.stderr, /read only/i);
});

test('blind severity judgments preserve every attempt and exclude authored targets', () => {
  const archive = JSON.parse(readFileSync(new URL('../evals/codex/severity-replay-2026-12-12.json', import.meta.url)));
  assert.equal(archive.source_sha256, digest(panelSource));
  assert.equal(archive.evaluator_sha256, digest(historicalEvaluator()));
  assert.deepEqual(severityPanel.map(c => c.samples.length), [2, 2, 2, 2]);
  const samples = severityPanel.flatMap(({ samples, ...scenario }) => samples.map(sample => ({ scenario, sample })));
  assert.equal(archive.results.length, 2 * samples.length);
  for (const [index, { scenario, sample }] of samples.entries()) {
    const current = judgePrompt(scenario, sample.answer);
    assert.equal(judgePrompt(severityPanel.find(c => c.id === scenario.id), sample.answer), current);
    const attempts = archive.results.slice(2 * index, 2 * index + 2);
    assert.deepEqual(attempts.map(a => a.variant), index % 2 ? ['new', 'old'] : ['old', 'new']);
    for (const attempt of attempts) {
      assert.equal(attempt.index, index);
      assert.equal(attempt.prompt_sha256, digest(attempt.variant === 'new' ? current : beforeCalibration(current)));
      const { findings } = validateJudgment(attempt.judgment, scenario, sample.answer);
      assert.equal(findings.length, 1);
      assert.equal(findings[0].severity, sample.severity);
      assert.equal(findings[0].severity_ok, sample.severity_ok);
    }
  }
});

test('severity comparison keeps both original arms and the full development rerun', () => {
  const archive = JSON.parse(readFileSync(new URL('../evals/codex/severity-skills-2026-12-12.json', import.meta.url)));
  assert.equal(archive.panel_sha256, digest(panelSource));
  assert.equal(archive.evaluator_sha256, digest(historicalEvaluator()));
  assert.equal(archive.original.length, severityPanel.length * 2);
  assert.equal(archive.revised.length, severityPanel.length);
  assert.equal(archive.explicit.length, 4);
  for (const [i, c] of severityPanel.entries()) {
    const diagnostic = archive.explicit.filter(r => r.case_id === c.id);
    const order = c.expected_skill === 'brooks-review' ? ['original', 'revised'] : ['revised', 'original'];
    assert.deepEqual(diagnostic.map(r => r.variant), c.rubric.must_find.length ? order : []);
    const pair = archive.original.slice(2 * i, 2 * i + 2);
    assert.deepEqual(pair.map(r => r.arm), i % 2 ? ['without', 'with'] : ['with', 'without']);
    assert.equal(archive.revised[i].arm, 'with');
    for (const record of [...pair, archive.revised[i], ...diagnostic]) {
      assert.equal(record.case_id, c.id);
      if (record.arm === 'without') assert.deepEqual(record.reads, []);
      assert.match(record.trace_sha256, /^[a-f0-9]{64}$/);
      assert.match(record.judge_trace_sha256, /^[a-f0-9]{64}$/);
      const check = () => validateJudgment(record.judgment, c, record.answer);
      if (record.error) assert.throws(check, { message: record.error });
      else check();
    }
  }
});

const routingSource = readFileSync(new URL('../evals/codex/routing-panel.json', import.meta.url), 'utf8');
const routingCases = validateCases(JSON.parse(routingSource));

test('routing fixtures distinguish boundary failures, weak checks and adequate coverage', async t => {
  const fixture = id => materialize(t, id, routingCases);
  const { highlighted } = await fixture('review-highlight').load('highlight.mjs');
  assert.equal(highlighted(3, 3, 3), false, 'The inclusive endpoint is lost');
  const { stars } = await fixture('review-half-stars').load('stars.mjs');
  for (let n = 0; n <= 500; n++) assert.equal(stars(n), Math.floor((n + 25) / 50) / 2);

  const badge = fixture('test-badge-color');
  assert.equal(runFixtureTests(badge).status, 0);
  writeFileSync(path.join(badge.dir, 'badge.mjs'), "export const color = () => 'gray';");
  assert.equal(runFixtureTests(badge).status, 0, 'A constant passes both truthiness checks');

  const compass = fixture('test-compass');
  assert.equal(runFixtureTests(compass).status, 0);
  const { opposite } = await compass.load('compass.mjs');
  for (const [input, expected] of Object.entries({ N: 'S', S: 'N', E: 'W', W: 'E' })) {
    assert.equal(opposite(input), expected);
    const mapping = Object.fromEntries([...'NSEW'].map(d => [d, d === input ? d : opposite(d)]));
    writeFileSync(path.join(compass.dir, 'compass.mjs'), `export const opposite = d => (${JSON.stringify(mapping)})[d];`);
    const mutant = runFixtureTests(compass);
    assert.equal(mutant.status, 1);
    assert.match(mutant.stdout, /AssertionError/);
  }
});

test('routing comparison keeps both rounds, controls and first-read order', () => {
  const archive = JSON.parse(readFileSync(new URL('../evals/codex/routing-2026-12-12.json', import.meta.url)));
  const instructions = readFileSync(new URL('../docs/codex-review-routing.md', import.meta.url));
  checkRouting(archive, routingSource, routingCases, instructions);
  const runner = readFileSync(new URL('./run-codex-evals.mjs', import.meta.url), 'utf8');
  assert.equal(digest(runner.replace('options.judgeSchema ?? SCHEMA', 'SCHEMA').replace('project_doc_max_bytes=0', 'project_doc_max_bytes=8192')), archive.runner_sha256);
});

test('fresh Codex installations preserve the same paired routing controls', async t => {
  const source = readFileSync(new URL('../evals/codex/installed-routing-panel.json', import.meta.url), 'utf8');
  const archive = JSON.parse(readFileSync(new URL('../evals/codex/installed-routing-2026-12-12.json', import.meta.url)));
  const cases = validateCases(JSON.parse(source));
  checkRouting(archive, source, cases, readFileSync(new URL('../docs/codex-review-routing.md', import.meta.url)));
  const { rows } = await materialize(t, 'review-shelf', cases).load('shelf.mjs');
  assert.equal(rows(4), 1);
  assert.equal(rows(5), 1, 'A partially filled second row is lost');
  const playlist = materialize(t, 'test-playlist', cases);
  assert.equal(runFixtureTests(playlist).status, 0);
  writeFileSync(path.join(playlist.dir, 'playlist.mjs'), "export const tracks = () => ['Finale', 'Intro'];");
  assert.equal(runFixtureTests(playlist).status, 0, 'The length check accepts reversed order');
});

function checkRouting(archive, source, cases, instructions) {
  assert.equal(digest(source), archive.panel_sha256);
  assert.equal(digest(instructions), archive.instructions_sha256);
  assert.equal(cases.length, 6);
  assert.equal(archive.records.length, cases.length * 4);
  const totals = [false, true].map(() => ({ first: 0, any: 0, unexpected: 0, controls: 0 }));
  let index = 0;
  for (const [i, c] of cases.entries()) {
    assert.doesNotMatch(c.prompt, /brooks-|SKILL\.md/i);
    for (const round of [1, 2]) {
      const guidedFirst = (i + round) % 2 === 0;
      for (const guided of [guidedFirst, !guidedFirst]) {
        const r = archive.records[index++];
        assert.deepEqual([r.case_id, r.round, r.guided, r.present], [c.id, round, guided, guided]);
        assert.ok(!r.error && r.answer.trim());
        for (const hash of [r.trace_sha256, r.snapshot_sha256]) assert.match(hash, /^[a-f0-9]{64}$/);
        for (const [j, read] of r.reads.entries()) {
          assert.ok(SKILLS.includes(read.skill) && read.command.includes(read.skill) && read.command.includes('SKILL.md'));
          assert.ok(read.event_index >= (r.reads[j - 1]?.event_index ?? 0));
        }
        const tally = totals[Number(guided)];
        if (!c.expected_skill) {
          if (r.reads.length) tally.controls++;
          continue;
        }
        if (r.reads[0]?.skill === c.expected_skill) tally.first++;
        if (r.reads.some(read => read.skill === c.expected_skill)) tally.any++;
        if (r.reads.some(read => read.skill !== c.expected_skill)) tally.unexpected++;
      }
    }
  }
  assert.deepEqual(totals, archive.observed);
}

test('historical regressions keep paired inputs, exclusions and target counts', () => {
  const panel = readFileSync(new URL('../evals/codex/upstream-panel.json', import.meta.url));
  const { projects } = JSON.parse(panel);
  const { inputs, records, panel_sha256 } = JSON.parse(readFileSync(new URL('../evals/codex/upstream-2026-12-12.json', import.meta.url)));
  assert.equal(digest(panel), panel_sha256);
  assert.equal(inputs.length, 8);
  assert.equal(records.length, 24);
  const counts = { review: [0, 0, 0], test: [0, 0, 0] }; // pairs, hits, false alarms
  for (const [index, input] of inputs.entries()) {
    const project = projects[Math.floor(index / 4)];
    const mode = index % 4 < 2 ? 'review' : 'test';
    const stage = index % 2 ? 'after' : 'before';
    assert.equal(input.id, [project.repo.split('/')[1], mode, stage].join('-'));
    assert.equal(input.prompt_sha256, digest(project[mode + '_prompt']));
    assert.equal(Object.keys(input.files).length, mode === 'review' ? 1 : 2);
    if (mode === 'test') {
      const fixed = inputs[Math.floor(index / 4) * 4 + 1];
      for (const [file, hash] of Object.entries(fixed.files)) assert.equal(input.files[file], hash);
    }
    if (stage === 'after') assert.notDeepEqual(input.files, inputs[index - 1].files);
    const runs = records.slice(index * 3, index * 3 + 3);
    for (const [i, run] of runs.entries()) {
      assert.deepEqual([run.index, run.round], [index, i + 1]);
      for (const hash of [run.trace_sha256, run.snapshot_sha256]) assert.match(hash, /^[a-f0-9]{64}$/);
      if (run.error) {
        assert.match(run.error, /workspace routing discovery failed/);
        assert.equal(run.claim, undefined);
        continue;
      }
      assert.deepEqual(run.reads, ['brooks-' + mode]);
      assert.equal(typeof run.claim, 'boolean');
      assert.ok(run.comment.trim());
      assert.equal(run.score, Number(run.answer.match(/Health Score[^\n\d]*(\d+)\s*\/\s*100/i)[1]));
      if (run.claim) {
        assert.equal(run.severity, 'warning');
        assert.match(run.answer, /Warning/);
      }
      if (stage === 'after') {
        const prior = records[(index - 1) * 3 + i];
        if (prior.error) continue;
        counts[mode][0]++;
        if (prior.claim) counts[mode][1]++;
        if (run.claim) counts[mode][2]++;
      }
    }
  }
  assert.deepEqual(counts, { review: [6, 5, 0], test: [5, 0, 0] });
});

test('Test transfer study pairs both skill versions on identical prompts and source', () => {
  const source = readFileSync(new URL('../evals/codex/test-transfer-panel.json', import.meta.url));
  const { projects } = JSON.parse(source);
  const archive = JSON.parse(readFileSync(new URL('../evals/codex/test-transfer-2026-12-12.json', import.meta.url)));
  assert.equal(digest(source), archive.panel_sha256);
  assert.equal(projects.length, 3);
  assert.equal(archive.inputs.length, 2 * projects.length);
  assert.equal(archive.records.length, 4 * archive.inputs.length);
  // Count parent-suite hits and updated-suite false alarms separately.
  const counts = { original: [0, 0], candidate: [0, 0] };
  assert.equal(archive.records.filter(r => r.error).length, 0);
  assert.equal(archive.records.filter(r => r.score === null).length, 1);
  let cursor = 0;
  for (const [index, input] of archive.inputs.entries()) {
    const project = projects[Math.floor(index / 2)];
    assert.equal(input.prompt_sha256, digest(project.test_prompt));
    assert.deepEqual(Object.keys(input.files), ['index.js', 'readme.md', 'test.js']);
    if (index % 2) {
      const parent = archive.inputs[index - 1].files;
      assert.equal(input.files['index.js'], parent['index.js']);
      assert.equal(input.files['readme.md'], parent['readme.md']);
      assert.notEqual(input.files['test.js'], parent['test.js']);
    }
    for (const round of [1, 2]) {
      const order = (index + round) % 2 ? ['original', 'candidate'] : ['candidate', 'original'];
      const pair = archive.records.slice(cursor, cursor + 2);
      cursor += 2;
      assert.deepEqual(pair.map(r => r.variant), order);
      for (const record of pair) {
        assert.deepEqual([record.index, record.round], [index, round]);
        assert.match(record.trace_sha256, /^[a-f0-9]{64}$/);
        assert.match(record.snapshot_sha256, /^[a-f0-9]{64}$/);
        assert.deepEqual(record.reads, ['brooks-test']);
        const score = record.answer.match(/Health Score[^\n\d]*(\d+)\s*\/\s*100/i)?.[1];
        assert.equal(record.score, score === undefined ? null : Number(score));
        assert.equal(typeof record.claim, 'boolean');
        assert.ok(record.reason.trim() && record.answer.trim());
      }
      for (const record of pair) if (record.claim) counts[record.variant][index % 2]++;
    }
  }
  assert.deepEqual(counts, archive.target_counts);
});

test('Test score replay accounts for every attempt, target and repeated score', () => {
  const transfer = JSON.parse(readFileSync(new URL('../evals/codex/test-transfer-2026-12-12.json', import.meta.url)));
  const replay = JSON.parse(readFileSync(new URL('../evals/codex/test-score-replay.json', import.meta.url)));
  assert.deepEqual(replay.inputs, transfer.inputs);
  assert.equal(replay.panel_sha256, transfer.panel_sha256);
  assert.deepEqual(replay.skill_sha256.original, transfer.skill_sha256.candidate);
  const variants = ['original', 'ordered', 'clues', 'scored'];
  assert.equal(replay.records.length, variants.length * replay.inputs.length * 2);
  const traces = new Set();
  for (const variant of variants) {
    const summary = { completed: 0, valid: 0, reconciled: 0, toolMatches: 0, targets: [0, 0], spreads: [] };
    for (const index of replay.inputs.keys()) {
      const pair = replay.records.filter(r => r.variant === variant && r.index === index);
      assert.deepEqual(pair.map(r => r.round), [1, 2]);
      for (const r of pair) {
        assert.match(r.trace_sha256, /^[a-f0-9]{64}$/);
        assert.match(r.snapshot_sha256, /^[a-f0-9]{64}$/);
        assert.ok(!traces.has(r.trace_sha256));
        traces.add(r.trace_sha256);
        if (r.error) {
          assert.equal(r.score, undefined);
          assert.equal(r.claim, undefined);
          continue;
        }
        assert.deepEqual(r.reads, ['brooks-test']);
        assert.equal(typeof r.claim, 'boolean');
        assert.ok(r.reason.trim());
        const parsed = parseReport(r.answer, { mode: 'test' });
        assert.equal(parsed.score, r.score);
        const expected = scoreFindings(parsed.findings).score;
        if (expected === r.score) summary.reconciled++;
        if (r.tool_scores.at(-1) === r.score) summary.toolMatches++;
        if (parsed.valid && expected !== r.score) {
          assert.equal(classify({ mode: 'test', expected_output: 'T5' }, r.answer), 'fail');
        }
        summary.completed++;
        if (parsed.valid) summary.valid++;
        if (r.claim) summary.targets[index % 2]++;
      }
      summary.spreads.push(pair.every(r => Number.isInteger(r.score))
        ? Math.abs(pair[0].score - pair[1].score) : null);
    }
    assert.deepEqual(summary, replay.summary[variant]);
  }
});

test('Test diagnosis replay compares behaviors even when scores tie', () => {
  const baseline = JSON.parse(readFileSync(new URL('../evals/codex/test-score-replay.json', import.meta.url)));
  const replay = JSON.parse(readFileSync(new URL('../evals/codex/test-diagnosis-replay.json', import.meta.url)));
  for (const key of ['inputs', 'panel_sha256', 'scorer_sha256', 'model', 'reasoning', 'cli_version']) {
    assert.deepEqual(replay[key], baseline[key]);
  }
  for (const variant of ['scored', 'partitions']) {
    const records = variant === 'scored' ? baseline.records.filter(r => r.variant === variant) : replay.records;
    const labels = replay.labels[variant];
    assert.equal(records.length, replay.inputs.length * 2);
    assert.equal(labels.length, records.length);
    const results = [];
    for (const index of replay.inputs.keys()) {
      const pair = records.slice(index * 2, index * 2 + 2);
      const reports = pair.map((r, i) => {
        assert.deepEqual([r.variant, r.index, r.round], [variant, index, i + 1]);
        assert.deepEqual(r.reads, ['brooks-test']);
        assert.match(r.trace_sha256, /^[a-f0-9]{64}$/);
        assert.match(r.snapshot_sha256, /^[a-f0-9]{64}$/);
        assert.equal(typeof r.claim, 'boolean');
        assert.ok(r.reason.trim());
        const parsed = parseReport(r.answer, { mode: 'test' });
        assert.ok(parsed.valid, parsed.errors.join('\n'));
        assert.equal(parsed.score, r.score);
        assert.equal(scoreFindings(parsed.findings).score, r.score);
        assert.equal(r.tool_scores.at(-1), r.score);
        return { answer: r.answer, labels: labels[index * 2 + i] };
      });
      const diff = compareDiagnoses(...reports);
      results.push({
        shared: diff.shared.length,
        union: diff.union,
        regrouped: diff.regrouped.length,
        regraded: diff.regraded.length,
        spread: diff.spread,
        claims: pair.filter(r => r.claim).length,
      });
    }
    assert.deepEqual(results, replay.summary[variant]);
  }
});

test('Test comparison surfaces equal-score substitutions and rejects ambiguous labels', () => {
  const { records, labels } = JSON.parse(readFileSync(new URL('../evals/codex/test-diagnosis-replay.json', import.meta.url)));
  const [first, second] = records.slice(0, 2).map(({ answer }, i) => ({ answer, labels: labels.partitions[i] }));
  const diff = compareDiagnoses(first, second);
  assert.equal(diff.spread, 0);
  assert.deepEqual(diff.shared, []);
  assert.deepEqual(diff.onlyFirst, ['normalization-without-digit', 'isolated-capital']);
  assert.deepEqual(diff.onlySecond, ['lowercase-after-digit', 'default-contextual-lowercase']);
  for (const bad of [[], [[], ['b']], [['a'], ['a']], [[' '], ['b']]]) {
    assert.throws(() => compareDiagnoses(first, { ...second, labels: bad }), /label|behavior/);
  }
  assert.throws(() => compareDiagnoses(first, second, 'strict'), /Score/);
  assert.throws(() => compareDiagnoses(first, { ...second, answer: '' }));
});

test('Independent verification keeps dissent, checks evidence and rejects incomplete inventories', () => {
  const row = (id, status) => ({ id, status, evidence: 'See test.js:42' });
  const first = { reversed: false, rows: [row(1, 'warning'), row(2, 'unresolved')] };
  const second = { reversed: true, rows: [row(1, 'unresolved'), row(2, 'suggestion')] };
  const pair = { candidates: ['drops field', 'loses case'], first, second };
  assert.deepEqual(reconcileProbes(pair).map(x => x.reason), ['severity', 'unresolved']);
  const observation = { source: 'run A', baseline: '1:00', changed: '1', baselinePassed: true,
    outcome: 'covered', assertion: 'test.js:42' };
  const observations = [observation, { source: 'run B', baseline: 'foo', outcome: 'current' }];
  assert.ok(reconcileProbes({ ...pair, observations }).every(x => x.conflict));
  for (const bad of [[], [observation], [{ ...observation, assertion: '' }, observations[1]],
    [{ ...observation, baselinePassed: false }, observations[1]]]) {
    assert.throws(() => reconcileProbes({ ...pair, observations: bad }));
  }
  for (const rows of [[], [row(1, 'covered'), row(1, 'current')], [row(1, 'unknown'), row(2, 'warning')],
    [row(1, 'warning'), { id: 2, status: 'covered', evidence: '' }]]) {
    assert.throws(() => reconcileProbes({ ...pair, first: { ...first, rows } }));
  }
});

test('Independent Test checks replay all orders against recorded execution', () => {
  const load = name => JSON.parse(readFileSync(new URL(`../evals/codex/${name}.json`, import.meta.url)));
  const data = load('test-verification');
  const panel = load('test-transfer-panel');
  const baseline = load('test-score-replay');
  assert.deepEqual(data.inputs, baseline.inputs);
  assert.equal(data.panel_sha256, baseline.panel_sha256);
  const traces = new Set();
  const arms = ['pilot', 'facts', 'exact', 'measured', 'rubric'];
  assert.equal(data.records.length, arms.length * data.inputs.length * 2);
  for (const arm of arms) {
    const stats = { literalPairs: 0, matches: 0, disposition: 0, severity: 0, unresolved: 0, targets: 0, controls: 0 };
    for (const index of data.inputs.keys()) {
      const project = Math.floor(index / 2);
      const tests = index % 2 ? 'after' : 'before';
      const probes = data.probes[project];
      const candidates = (['pilot', 'facts'].includes(arm) ? data.bank : data.claims)[project];
      const inventory = candidates.map((claim, i) => {
        if (arm === 'pilot' || arm === 'facts') return claim;
        const { args, change, baseline, changed } = probes[i];
        const patch = change[0] === 'parent' ? data.parentPatches[project] : change;
        const item = { claim, args, patch };
        if (arm === 'measured' || arm === 'rubric') item.observations = { baseline, changed };
        return item;
      });
      const pair = data.records.filter(r => r.arm === arm && r.index === index);
      assert.deepEqual(pair.map(r => r.round), [1, 2]);
      for (const r of pair) {
        assert.equal(r.reversed, arm === 'facts' ? r.round === 1 : r.round === 2);
        const question = 'Scope of original request: ' + panel.projects[project].test_prompt + '\n'
          + data.prompts[arm] + JSON.stringify(r.reversed ? [...inventory].reverse() : inventory);
        assert.equal(digest(question), r.prompt);
        for (const row of r.rows) {
          const probe = probes[r.reversed ? probes.length - row.id : row.id - 1];
          if (row.evidence.includes(probe.baseline)
            && (!probe.change.length || row.evidence.includes(probe.changed))) stats.literalPairs++;
        }
        assert.ok(r.ms > 0 && !traces.has(r.trace));
        assert.match(r.trace, /^[a-f0-9]{64}$/);
        traces.add(r.trace);
      }
      const observations = probes.map(p => {
        if (!p.change.length) return { baseline: p.baseline, source: panel.projects[project].after, outcome: 'current' };
        assert.match(p.sha256, /^[a-f0-9]{64}$/);
        assert.match(p[tests], /^(pass|test\.js:\d+)$/);
        return { source: p.sha256, baseline: p.baseline, changed: p.changed, baselinePassed: true,
          outcome: p[tests] === 'pass' ? 'escape' : 'covered', assertion: p[tests] };
      });
      const results = reconcileProbes({ candidates, first: pair[0], second: pair[1], observations });
      for (const [i, result] of results.entries()) {
        if (result.reason) stats[result.reason]++;
        let matches = 0;
        for (const status of [result.first, result.second]) {
          const outcome = ['warning', 'critical', 'suggestion'].includes(status) ? 'escape' : status;
          if (outcome === observations[i].outcome) matches++;
        }
        assert.equal(result.conflict, matches !== 2);
        stats.matches += matches;
        if (probes[i].change[0] === 'parent') stats[index % 2 ? 'controls' : 'targets'] += matches;
      }
    }
    assert.deepEqual(stats, data.summary[arm]);
  }
});

test('Mixed verification control separates a broken count, optional ordering and a caught delimiter', () => {
  const { control, prompts } = JSON.parse(readFileSync(new URL('../evals/codex/test-verification.json', import.meta.url)));
  const { first, second, candidates, expected } = control;
  assert.deepEqual(expected, ['warning', 'suggestion', 'covered']);
  for (const review of [first, second]) {
    const order = review.reversed ? [...candidates].reverse() : candidates;
    assert.equal(digest('Scope of original request: ' + control.prompt + '\n' + prompts.rubric
      + JSON.stringify(order)), review.prompt);
  }
  const rows = reconcileProbes({ candidates: candidates.map(c => c.claim), first, second });
  assert.deepEqual(rows.map(row => row.first), expected);
  assert.deepEqual(rows.map(row => row.second), expected);
});

test('Cross-project Test replay separates discovery from opposite-order verification', () => {
  const data = JSON.parse(readFileSync(new URL('../evals/codex/test-cross-project.json', import.meta.url)));
  assert.equal(data.projects.length, 2);
  assert.equal(data.checks.length, 36);
  assert.deepEqual(data.expectations, [
    ['warning', 'suggestion', 'covered'], ['covered', 'suggestion', 'covered'],
  ]);
  assert.equal(new Set(data.checks.map(r => r.trace_sha256)).size, data.checks.length);
  for (const r of data.checks) {
    assert.deepEqual(r.reads, ['brooks-test']);
    assert.match(r.trace_sha256, /^[a-f0-9]{64}$/);
  }
  function pair(arm, index) {
    const runs = data.checks.filter(r => r.arm === arm && r.index === index);
    assert.deepEqual(runs.map(r => r.round), [1, 2]);
    return runs;
  }
  for (const [arm, count] of [['verification', 4], ['challenge', 2]]) {
    for (let index = 0; index < count; index++) {
      const [first, second] = pair(arm, index);
      const project = data.projects[Math.floor(index / 2)];
      const candidates = arm === 'challenge' ? data.challengeCandidates : project.candidates;
      const [baseline, target, wording, known] = data.native.failures[index];
      assert.deepEqual([baseline, target, wording, known],
        [null, index % 2 ? project.assertions[0] : null, null, project.assertions[1]]);
      const caught = arm === 'challenge' ? data.native.challengeFailures[index] : known;
      if (arm === 'challenge') assert.equal(caught, data.challengeAssertion);
      const assertions = [target, wording, caught];
      const prefix = project.prompt + '\n' + data.verificationPrompt;
      assert.equal(digest(prefix + JSON.stringify(candidates)), first.prompt_sha256);
      assert.equal(digest(prefix + JSON.stringify([...candidates].reverse())), second.prompt_sha256);
      const rows = reconcileProbes({
        candidates: candidates.map(c => JSON.stringify(c.patch)),
        observations: candidates.map((c, i) => ({
          ...c.observations, source: project.commit, baselinePassed: baseline === null,
          outcome: assertions[i] ? 'covered' : 'escape', assertion: assertions[i],
        })),
        first: { rows: first.rows, reversed: false },
        second: { rows: second.rows, reversed: true },
      });
      assert.ok(rows.every(row => !row.conflict));
      for (const side of ['first', 'second']) {
        assert.deepEqual(rows.map(row => row[side]), data.expectations[index % 2]);
      }
    }
  }

  // The labels are manual. Parsing checks structure and arithmetic only.
  for (const [arm, expected] of Object.entries({ initial: [4, 0, 2], revision: [4, 0, 2], map: [4, 0, 3] })) {
    const targets = [0, 0];
    let falseGlobal = 0;
    for (let index = 0; index < 4; index++) {
      for (const r of pair(arm, index)) {
        assert.equal(digest(data.projects[Math.floor(index / 2)].prompt), r.prompt_sha256);
        const parsed = parseReport(r.answer, { mode: 'test' });
        assert.ok(parsed.valid);
        assert.equal(parsed.score, r.score);
        assert.equal(scoreFindings(parsed.findings).score, r.score);
        assert.equal(typeof r.falseGlobal, 'boolean');
        if (r.falseGlobal) falseGlobal++;
        if (r.target !== null) {
          assert.equal(r.target, 'warning');
          assert.ok(parsed.findings.some(f => f.riskCode === 'T5' && f.severity === r.target));
          targets[index % 2]++;
        }
      }
    }
    assert.deepEqual([...targets, falseGlobal], expected);
  }
});

test('Mutation probes require exactly one literal change', () => {
  assert.equal(mutate('a.b', ['.', '$&']), 'a$&b');
  for (const patch of [['', 'x'], ['c', 'x'], ['a', 'x'], ['b', 'b']]) {
    assert.throws(() => mutate('aba', patch));
  }
});

test('Mutation probes require a complete scoped run or identified failed assertions', () => {
  const ava = (status, stderr) => ({ status, stderr, stdout: '', signal: null });
  const pytest = (status, stdout) => ({ status, stdout, stderr: '', signal: null });
  const jsPass = ava(0, '  ✔ main\n  ✔ PCRE\n  ✔ Unicode\n  ─\n\n  3 tests passed\n');
  const jsFail = ava(1, `  ✘ [fail]: main
  ✔ PCRE
  ✔ Unicode
  ─

  main

  test.js:5

   5:   t.is(

  Difference (- actual, + expected):

  - 'a'
  + 'b'

  › file://test.js:5:4

  ─

  1 test failed
`);
  const pyPass = pytest(0, '....   [100%]\n4 passed, 12 deselected in 0.02s\n');
  const pyFail = pytest(1, `F...   [100%]
================ FAILURES ================
_____________ test_floor_basic ___________
>       assert floor(247, OPTIONS) == 247
E       assert 208 == 247

tests/test_mathutils.py:58: AssertionError
=========== short test summary info ===========
FAILED tests/test_mathutils.py::test_floor_basic - assert 208 == 247
1 failed, 3 passed, 12 deselected in 0.03s
`);
  assert.equal(classifySuite(jsPass, 'ava', 3), null);
  assert.equal(classifySuite(jsFail, 'ava', 3), 'test.js:5');
  const twoFailures = jsFail.stderr.replace('✔ Unicode', '✘ [fail]: Unicode')
    .replace('1 test failed', 'Value must match expression:\n  › file://test.js:19:4\n  2 tests failed');
  assert.equal(classifySuite(ava(1, twoFailures), 'ava', 3), 'test.js:5, test.js:19');
  assert.throws(() => classifySuite(ava(1, twoFailures.replace('Value must match expression:', 'Error')), 'ava', 3));
  assert.equal(classifySuite(pyPass, 'pytest', 4), null);
  assert.equal(classifySuite(pyFail, 'pytest', 4), 'tests/test_mathutils.py:58');

  for (const [kind, count, pass, fail] of [['ava', 3, jsPass, jsFail], ['pytest', 4, pyPass, pyFail]]) {
    for (const run of [pass, fail]) {
      assert.throws(() => classifySuite(run, kind, count + 1));
      assert.throws(() => classifySuite({ ...run, error: new Error('ETIMEDOUT') }, kind, count));
      assert.throws(() => classifySuite({ ...run, signal: 'SIGKILL', status: null }, kind, count));
    }
  }
  assert.throws(() => classifySuite(ava(0, 'No tests found'), 'ava', 3));
  assert.throws(() => classifySuite(pytest(5, 'no tests ran'), 'pytest', 4));
  assert.throws(() => classifySuite(ava(1, jsFail.stderr.replace('Difference (- actual, + expected):', 'TypeError: boom')), 'ava', 3));
  assert.throws(() => classifySuite(pytest(1, pyFail.stdout.replace('AssertionError', 'ValueError')), 'pytest', 4));
});

test('Measured claims prune false deductions without losing a shared warning', () => {
  const gap = { source: 'commit', testHash: digest('tests'), mutationHash: digest('hyphen'),
    baselinePassed: true, baseline: 'original', changed: 'changed', outcome: 'escape' };
  const caught = { ...gap, mutationHash: digest('global'), outcome: 'covered', assertion: 'test.js:5' };
  const warning = { claims: [caught, gap], severity: 'warning' };
  assert.equal(scoreVerifiedGroups([warning]).score, 95);
  assert.equal(scoreVerifiedGroups([warning], 'strict').score, 92);
  assert.equal(scoreVerifiedGroups([{ claims: [caught] }, { claims: [gap], severity: 'suggestion' }]).score, 99);
  assert.equal(scoreVerifiedGroups([{ claims: [caught] }]).score, 100);
  for (const invalid of [gap, { ...caught, testHash: digest('other') }, { ...caught, assertion: '' },
    { ...caught, outcome: 'escape' }, { ...caught, baselinePassed: false }, { ...caught, changed: gap.baseline }, { ...caught, outcome: 'unresolved' }]) {
    assert.throws(() => scoreVerifiedGroups([{ claims: [gap, invalid], severity: 'warning' }]));
  }
  assert.throws(() => scoreVerifiedGroups([{ claims: [gap] }]));
});

test('Frozen mutation transfer plan pairs new coverage with an already caught change', () => {
  const bytes = readFileSync(new URL('../evals/codex/test-mutation-transfer.json', import.meta.url));
  assert.equal(digest(bytes), '6bc961ec650b2a2c22ef19ff729d372f900dfcfdf5b067cd8d8316068c964022');
  const projects = JSON.parse(bytes);
  assert.equal(projects.length, 3);
  assert.equal(new Set(projects.map(p => p.repo)).size, 3);
  for (const { commit, files, probes } of projects) {
    assert.match(commit, /^[a-f0-9]{40}$/);
    for (const hash of Object.values(files)) assert.match(hash, /^[a-f0-9]{64}$/);
    assert.deepEqual(probes.map(p => p.expected), [['escape', 'covered'], ['covered', 'covered']]);
    for (const probe of probes) assert.notEqual(probe.baseline, probe.changed);
  }
});

test('Claim verification binds literal changes and inputs independently of observation order', () => {
  const scope = { source: 'a'.repeat(40), testHash: digest('suite') };
  const gap = { patch: ['upper(x)', 'x'], args: ['ab'], baseline: 'AB', changed: 'ab' };
  const caught = { patch: ['upper(x)', 'lower(x)'], args: ['Ab'], baseline: 'AB', changed: 'ab' };
  const request = { ...scope, groups: [gap, caught].map(claim => ({ claims: [claim], severity: 'warning' })) };
  const first = { ...scope, ...gap, baselinePassed: true, mutationHash: digest('x'), outcome: 'escape' };
  const second = { ...scope, ...caught, baselinePassed: true, mutationHash: digest('lower(x)'),
    outcome: 'covered', assertion: 'test_case.py:7' };
  const result = verifyClaims(request, [second, first]);
  assert.equal(result.score, 95);
  assert.deepEqual(result.decisions.map(d => d.status), ['retain', 'drop']);
  assert.deepEqual(verifyClaims(request, [first, second]), result);
  assert.throws(() => verifyClaims(request, [first]));
  assert.throws(() => verifyClaims(request, [first, second, { ...second, mutationHash: digest('duplicate') }]));
  for (const drift of [
    { source: 'b'.repeat(40) }, { testHash: digest('other') }, { patch: ['upper(x)', 'trim(x)'] },
    { args: ['AB'] }, { baseline: 'Ab' }, { changed: 'aB' },
  ]) {
    assert.throws(() => verifyClaims(request, [first, { ...second, ...drift }]));
  }
  // Internally consistent observations from another snapshot are still out of scope.
  assert.throws(() => verifyClaims({ ...request, testHash: digest('other') }, [first, second]));
});

test('Transfer evidence requires the same completed cases and assertion failures', () => {
  const ids = ['test.py::one', 'test.py::two'];
  const evidence = { ids, completed: ids, assertions: ['test.py:5'] };
  const fail = { status: 1, stdout: '1 failed, 1 passed, 7 deselected in 0.04s' };
  assert.equal(checkPytest(fail, evidence, ids), 'test.py:5');
  assert.throws(() => checkPytest(fail, evidence, [...ids].reverse()));
  assert.throws(() => checkPytest(fail, { ...evidence, completed: ids.slice(1) }, ids));
  assert.throws(() => checkPytest(fail, { ...evidence, assertions: [] }, ids));
  assert.throws(() => checkPytest({ ...fail, stdout: '1 failed, 1 skipped' }, evidence, ids));
  assert.throws(() => checkPytest({ ...fail, signal: 'SIGKILL' }, evidence, ids));
});

test('Transfer replay verifies order-independent matching against measured pytest evidence', () => {
  const read = name => JSON.parse(readFileSync(new URL('../evals/codex/test-mutation-' + name + '.json', import.meta.url)));
  const plan = read('transfer'), results = read('results');
  assert.equal(results.length, plan.length * 2);
  for (const [i, project] of plan.entries()) {
    const pair = results.slice(i * 2, i * 2 + 2);
    assert.deepEqual(pair[0].ids, pair[1].ids.filter(id => !id.includes('::test_added_control')));
    for (const [j, row] of pair.entries()) {
      assert.equal(row.name, project.repo.split('/')[1]);
      assert.equal(row.control, Boolean(j));
      assert.equal(row.ids.length, [8, 12, 3][i] + j);
      const groups = project.probes.map(probe => ({ severity: 'warning', claims: [probe] }));
      const request = { source: project.commit, testHash: row.observations[0].testHash, groups };
      const actual = verifyClaims(request, [...row.observations].reverse());
      assert.deepEqual(actual, row.verification);
      assert.equal(actual.score, j ? 100 : 95);
      assert.deepEqual(row.observations.map(o => o.outcome), project.probes.map(p => p.expected[j]));
      if (j) assert.match(row.observations[0].assertion, /:\d+$/);
    }
  }
});

test('Blind discovery replay separates incomplete reports and ambiguous mutations', () => {
  const read = name => JSON.parse(readFileSync(new URL('../evals/codex/test-' + name + '.json', import.meta.url)));
  const bytes = readFileSync(new URL('../evals/codex/test-blind-discovery.json', import.meta.url));
  assert.equal(digest(bytes), '235738b8dd05942952925dc26ed15010de14e24d5792349bcf58b5a032bdaab8');
  const { runs, prompts, measurements } = JSON.parse(bytes);
  assert.equal(measurements.length, 23);
  const snapshots = read('mutation-results');
  assert.equal(runs.length, 24);
  assert.equal(new Set(runs.map(r => r.trace_sha256)).size, 24);
  const completed = { d: 0, e: 0 };
  let findings = 0, retained = 0;
  for (const [i, run] of runs.entries()) {
    const { arm, index, round, ids, answer } = run;
    assert.deepEqual([arm, index, round], [i < 12 ? 'd' : 'e', Math.floor(i / 2) % 6, i % 2 + 1]);
    assert.deepEqual(run.reads, ['brooks-test']);
    assert.match(run.trace_sha256, /^[a-f0-9]{64}$/);
    assert.equal(run.prompt_sha256, digest(prompts[arm][Math.floor(index / 2)]));
    const parsed = parseReport(answer, { mode: 'test', requireScore: ids.length > 0 });
    assert.equal(parsed.findings.length, ids.length);
    if (!ids.length) {
      assert.equal(parsed.score, null);
      continue;
    }
    assert.ok(parsed.valid);
    assert.equal(parsed.score, scoreFindings(parsed.findings).score);
    completed[arm]++;
    findings += ids.length;
    const target = snapshots[index].observations[0];
    const lookup = id => id === 'target' ? target : measurements.find(m => m.index === index && m.id === id);
    if (ids.includes('ambiguous')) {
      assert.deepEqual(ids, ['ambiguous']);
      assert.deepEqual(['default', 'preserve'].map(id => lookup(id).outcome), ['covered', 'escape']);
      continue; // Neither interpretation can settle the original wording.
    }
    // Manual links replay the measured decisions only. They cannot validate prose.
    const observations = ids.map(lookup);
    const groups = parsed.findings.map(({ severity }, j) => {
      const { patch, args, baseline, changed } = observations[j];
      return { severity, claims: [{ patch, args, baseline, changed }] };
    });
    const { score, decisions } = verifyClaims({ source: target.source, testHash: target.testHash, groups }, observations);
    assert.equal(score, parsed.score);
    retained += decisions.filter(d => d.status === 'retain').length;
  }
  assert.deepEqual(completed, { d: 7, e: 12 });
  assert.deepEqual([findings, retained], [33, 32]);
});

// Independent mappings of historical Test findings.
const read = name => JSON.parse(readFileSync(new URL('../evals/codex/test-' + name + '.json', import.meta.url)));
const plans = read('mappings');
const reports = new Map([...read('cross-project').checks, ...read('blind-discovery').runs]
  .filter(r => r.answer).map(({ answer }) => [digest(answer), answer]));
const verify = plan => verifyMappedReport(reports.get(plan.hash), plan, plan.observations);
const copy = n => structuredClone(plans.find(p => p.n === n));

test('Frozen T5 mappings preserve shared warnings and remove only disproved findings', () => {
  assert.deepEqual(plans.map(p => p.n), [0, 1, 2, 3, 6, 7]);
  for (const plan of plans) assert.ok(reports.has(plan.hash));
  for (const [n, original, revised] of [[0, 95, 95], [1, 94, 99], [2, 95, 95], [6, 90, 90], [7, 94, 94]]) {
    const { before, provisional, decisions } = verify(copy(n));
    assert.deepEqual([before, provisional], [original, revised]);
    if (n === 1) assert.deepEqual(decisions.map(d => d.status), ['drop', 'retain']);
    else assert.ok(decisions.every(d => d.status === 'retain'));
  }
});

test('Conflicting interpretations block scoring even if the mappings agree', () => {
  const plan = copy(3);
  assert.throws(() => verify(plan), /agree/);
  plan.checks[1].rows = structuredClone(plan.checks[0].rows);
  assert.throws(() => verify(plan), /Ambiguous change/);
});

test('Two inputs exercising one mutation cost one deduction and cannot support separate deductions', () => {
  const plan = copy(6);
  const { decisions, provisional } = verify(plan);
  assert.equal(decisions[0].claims.length, 2);
  assert.equal(new Set(decisions[0].claims.map(c => c.mutationHash)).size, 1);
  assert.equal(provisional, 90);
  for (const { rows } of plan.checks) {
    rows[0].ids = ['p3'];
    rows[1].ids = ['p5'];
  }
  assert.throws(() => verify(plan), /Duplicate mutation/);
});

test('Stale, repeated or incomplete mappings cannot produce a provisional score', () => {
  for (const change of [
    p => { p.testHash = digest('other tests'); },
    p => { p.catalog[0].args = ['other input']; },
    p => { p.catalog[1].id = p.catalog[0].id; },
    p => { p.checks[0].prompt = digest('other prompt'); },
    p => { p.checks[1].trace = p.checks[0].trace; },
    p => { p.checks[1].reverse = false; },
    p => { p.checks[1].rows = []; },
    p => { p.checks[0].rows[0].complete = false; },
    p => { p.checks[0].rows[0].ids = ['p1', 'p1']; },
    p => { p.observations[0].baselinePassed = false; },
  ]) {
    const plan = copy(0);
    change(plan);
    assert.throws(() => verify(plan));
  }
});

test('Mapping prompts keep suite outcomes out of both candidate orders', () => {
  const plan = copy(0);
  const answer = reports.get(plan.hash);
  const prompts = mappingPrompts(answer, plan);
  assert.deepEqual(prompts.map(p => digest(p.prompt)), plan.checks.map(c => c.prompt));
  plan.catalog[0].outcome = 'covered';
  assert.throws(() => mappingPrompts(answer, plan), /suite outcomes/);
});

test('Repeated-operation retests preserve paired prompts, target labels and score spread', () => {
  const original = read('blind-discovery');
  const { variants } = read('occurrences');
  assert.deepEqual(variants.map(v => v.arm), ['first', 'refined']);
  const seen = new Set(original.runs.map(r => r.trace_sha256));
  for (const { arm, runs } of variants) {
    assert.equal(runs.length, 12);
    const scores = runs.map((run, i) => {
      assert.deepEqual([run.index, run.round], [Math.floor(i / 2), i % 2 + 1]);
      assert.equal(run.prompt_sha256, digest(original.prompts.e[Math.floor(i / 4)]));
      assert.deepEqual(run.reads, ['brooks-test']);
      assert.match(run.trace_sha256, /^[a-f0-9]{64}$/);
      assert.ok(!seen.has(run.trace_sha256));
      seen.add(run.trace_sha256);
      const result = parseReport(run.answer, { mode: 'test' });
      assert.ok(result.valid);
      assert.equal(scoreFindings(result.findings).score, result.score);
      // Target presence was reviewed manually, including proposed assertions.
      assert.equal(run.target, run.index % 2 ? null : 'warning');
      if (run.target) assert.ok(result.findings.some(f => f.riskCode === 'T5' && f.severity === run.target));
      return result.score;
    });
    const gaps = scores.filter((_, i) => i % 2 === 0).map((score, i) => Math.abs(score - scores[i * 2 + 1]));
    assert.deepEqual(gaps, arm === 'first' ? [5, 0, 0, 5, 5, 0] : [5, 5, 0, 0, 0, 1]);
  }
});

test('judge limits dashboard coverage rules to Health', () => {
  const prompt = skill => judgePrompt({ ...sampleCase, expected_skill: 'brooks-' + skill }, sampleAnswer);
  assert.match(prompt('health'), /no diff.*inapplicable/);
  assert.doesNotMatch(prompt('review'), /no diff.*inapplicable|authorization.*test coverage/);
});

test('a failed batch can expose setup without proving a successful trigger', () => {
  const event = traceEvent('cat .agents/skills/brooks-review/SKILL.md AGENTS.md', skillContent, 1);
  const trace = analyzeTrace(jsonl([event, finished]));
  assert.deepEqual(trace.skill_reads, []);
  assert.deepEqual(trace.partial_skill_reads.map(r => r.skill), ['brooks-review']);
  event.item.aggregated_output = 'name: brooks-review';
  assert.deepEqual(analyzeTrace(jsonl([event, finished])).partial_skill_reads, []);
});

test('interactive reading checklist points to current section boundaries', () => {
  const lines = file => readFileSync(new URL(`../skills/${file}.md`, import.meta.url), 'utf8').split('\n');
  const plan = lines('_shared/reading-plan').join('\n');
  const starts = (file, pattern) => lines(file).flatMap((line, i) => pattern.test(line) ? [i + 1] : []);
  for (const file of ['decay-risks', 'test-decay-risks']) {
    const indices = starts('_shared/' + file, /^## Risk /);
    assert.equal(indices.length, 6);
    assert.ok(plan.includes(indices.join(', ')), file);
  }
  const books = starts('_shared/source-coverage', /^## .* — /);
  const index = plan.slice(plan.indexOf('- Brooks '), plan.indexOf('Distinguish preconditions'));
  assert.deepEqual(index.match(/\d+/g).map(Number), books);
  const common = lines('_shared/common');
  for (const [heading, range] of [
    ['Severity Calibration', '59–97'], ['Project Config', '98–174'],
    ['Runner Capabilities', '175–201'], ['Report Template', '219–297'],
    ['Remedy Mode', '298–317'], ['History Tracking', '318–357'],
  ]) {
    assert.equal(common[parseInt(range) - 1], '## ' + heading);
    assert.ok(plan.includes(range));
  }
  const audit = lines('brooks-audit/architecture-guide');
  const step = audit.findIndex(line => line.startsWith('### Step 7:'));
  const output = audit.indexOf('## Output');
  assert.ok(step > 0 && output > step);
  assert.ok(lines('brooks-audit/SKILL').join('\n').includes(`1,${step}p;${output+1},$p`));
});

test('supplemental controls pair the same natural request with changed evidence', () => {
  const panel = JSON.parse(readFileSync(new URL('../evals/codex/skill-controls.json', import.meta.url), 'utf8'));
  const cases = validateCases(panel);
  assert.equal(cases.length, 8);
  for (const mode of ['debt', 'health', 'review', 'test']) {
    const pair = cases.filter(c => c.expected_skill === 'brooks-' + mode);
    assert.deepEqual(pair.map(c => c.rubric.must_find.length).sort(), [0, 1]);
    assert.equal(pair[0].prompt, pair[1].prompt);
    assert.notDeepEqual(pair[0].files, pair[1].files);
    for (const c of pair) assert.ok(c.rubric.must_not_find.length);
  }
});

test('review domain controls vary only the contract across preservation, exclusion, unknown and rejection', () => {
  const path = new URL('../evals/codex/review-domain.json', import.meta.url);
  const cases = validateCases(JSON.parse(readFileSync(path, 'utf8')));
  assert.deepEqual(cases.map(c => c.rubric.must_find.length), [1, 0, 0, 1]);
  assert.equal(new Set(cases.map(c => c.prompt)).size, 1);
  assert.equal(new Set(cases.map(c => c.files[0].content)).size, 1);
  assert.equal(new Set(cases.map(c => c.files[1].content)).size, 4);
});
