// Opt-in execution of the reviewed, pinned change-case source and tests only.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { snapshot } from './test-upstream-blind.mjs';
import { generate, hash } from '../skills/brooks-test/scripts/portable-probes.mjs';
import { extract, fingerprint } from '../skills/brooks-test/scripts/portable-obligations.mjs';

const [parent, tools] = process.argv.slice(2);
const modules = resolve(tools, 'node_modules');
const manifest = readFileSync(new URL('../evals/codex/decision-projects.json', import.meta.url));
assert.equal(hash(manifest), '7dd829c261187cd77a21951348246d3dafe1a43765b866836dd6b3f047afb206');
const project = JSON.parse(manifest)[1];
const [source, suite] = snapshot(parent, project);
const testSource = suite.content + (process.argv[4] === '--strengthened' ?
  '\nit("honors empty delimiter", () => expect(noCase("FooBar", { delimiter: "" })).toEqual("foobar"));\n' : '');
const compiler = join(modules, 'typescript');
const ts = createRequire(import.meta.url)(compiler);
const plan = generate(source.path, source.content, project.entry, compiler, 'effects');
const domain = [], expected = [];
for (const [input, words] of [['One', ['one']], ['FooBar', ['foo', 'bar']], ['Test String', ['test', 'string']], ['A b c', ['a', 'b', 'c']]]) {
  for (const sep of [null, '', '-', '::']) {
    domain.push([input, sep]);
    expected.push(words.join(sep ?? ' '));
  }
}

function observe(content) {
  const cwd = mkdtempSync(join(tmpdir(), 'decision-'));
  const put = (name, data) => writeFileSync(join(cwd, name), data);
  function run(args) {
    const r = spawnSync(process.execPath, args, { cwd, encoding: 'utf8', timeout: 60000,
      env: { PATH: process.env.PATH, HOME: cwd, LANG: 'en_US.UTF-8', CI: 'true' } });
    assert.ok([0, 1].includes(r.status), r.error?.message || r.stderr);
    return r;
  }
  try {
    put('index.ts', content);
    const program = ts.createProgram([join(cwd, 'index.ts')], {
      target: ts.ScriptTarget.ESNext, types: [], strict: true, noEmit: true, skipLibCheck: true,
    });
    assert.deepEqual(ts.getPreEmitDiagnostics(program).map(d => d.code), []);
    put('index.spec.ts', testSource);
    put('vitest.config.mjs', 'export default ' + JSON.stringify({
      resolve: { alias: { vitest: join(modules, 'vitest/dist/index.js') } },
    }));
    put('probe.mjs', "import {noCase} from './index.ts'; const inputs=" + JSON.stringify(domain) +
      '; console.log(JSON.stringify(inputs.map(([s,d]) => d === null ? noCase(s) : noCase(s,{delimiter:d}))));');
    const probe = run(['probe.mjs']);
    assert.equal(probe.status, 0, probe.stderr);
    const tests = run([join(modules, 'vitest/vitest.mjs'), 'run', '--reporter=json']);
    const result = JSON.parse(tests.stdout);
    const rows = result.testResults.flatMap(s => s.assertionResults);
    assert.equal(rows.length, result.numTotalTests);
    assert.equal(result.numPassedTests + result.numFailedTests, rows.length);
    for (const row of rows) if (row.status === 'failed') assert.match(row.failureMessages.join(' '), /AssertionError/);
    assert.equal(tests.status, Number(result.numFailedTests > 0));
    return { outputs: JSON.parse(probe.stdout), count: rows.length, failed: result.numFailedTests,
      names: hash(JSON.stringify(rows.map(t => t.fullName).sort())) };
  } finally { rmSync(cwd, { recursive: true, force: true }); }
}

const baseline = observe(source.content);
assert.equal(baseline.failed, 0);
assert.deepEqual(baseline.outputs, expected);
const bytes = Buffer.from(source.content);
const variants = plan.edits.map(({ start, op, replacement, mutation }) => {
  const changed = Buffer.concat([bytes.subarray(0, start), Buffer.from(replacement), bytes.subarray(start + Buffer.byteLength(op))]);
  assert.equal(hash(changed), mutation);
  const result = observe(changed.toString());
  assert.equal(result.names, baseline.names);
  return { mutation, ...result };
});
const evidence = { plan, tests: hash(testSource), domain, expected, baseline, variants };
extract(evidence, fingerprint(evidence));
console.log(JSON.stringify(evidence, null, 2));
