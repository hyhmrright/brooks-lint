// Opt-in execution. Only reviewed, pinned files may enter this runner.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { generate, hash } from '../skills/brooks-test/scripts/portable-probes.mjs';
import { snapshot } from './test-upstream-blind.mjs';
import { cases } from './semantic-design.mjs';
import { extract, fingerprint } from '../skills/brooks-test/scripts/portable-obligations.mjs';

const [parent, toolsDir, python, mode] = process.argv.slice(2);
assert.ok(!mode || ['--followup', '--effects'].includes(mode));
assert.ok(parent && toolsDir && python, 'Expected clone parent, trusted tool directory and Python with pytest');
const manifest = readFileSync(new URL('../evals/codex/semantic-projects.json', import.meta.url));
assert.equal(hash(manifest), 'f051b96e0417f92ce9c907b4aba69c1efe366f08b90248e450e56337c863fbb1');
const modules = resolve(toolsDir, 'node_modules');
const env = { PATH: process.env.PATH, HOME: process.env.HOME, GOENV: 'off', GOFLAGS: '', GOWORK: 'off',
  GOPROXY: 'off', GOTOOLCHAIN: 'local', CI: 'true', NO_COLOR: '1', PYTEST_DISABLE_PLUGIN_AUTOLOAD: '1' };

const pyRunner = `
import sys, json, pytest
sys.path.insert(0, '.')
from validators import length
def probe(args):
    s, lo, hi = args
    result = length(s, min_val=lo, max_val=hi)
    reason = getattr(result, "reason", "").replace(chr(96), "")
    if "min_val is less" in reason: return "negative-min"
    if "max_val is less" in reason: return "negative-max"
    return reason or bool(result)
outputs = [probe(args) for args in json.load(sys.stdin)]
class Results:
    count = failed = 0
    def pytest_runtest_logreport(self, report):
        if report.when == "call":
            self.count += 1
            if report.failed:
                assert "AssertionError" in report.longreprtext or "assert " in report.longreprtext
                self.failed += 1
results = Results()
status = pytest.main(["-q", "test_length.py"], plugins=[results])
assert status == int(results.failed > 0) and results.count
print(json.dumps(dict(outputs=outputs, count=results.count, failed=results.failed)))
`;

function observe(files, source, domain, kind) {
  const cwd = mkdtempSync(join(tmpdir(), 'brooks-semantic-'));
  const put = (path, content) => writeFileSync(join(cwd, path), content);
  const [, test, ...deps] = files;
  function run(cmd, args, allowFailure = false) {
    const r = spawnSync(cmd, args, { cwd, env, encoding: 'utf8', timeout: 90000, input: JSON.stringify(domain) });
    assert.ok(r.status === 0 || (allowFailure && r.status === 1), r.error?.message || r.stderr + r.stdout.slice(-500));
    return r;
  }
  try {
    if (test.path.endsWith('.py')) {
      mkdirSync(join(cwd, 'validators'));
      put('validators/__init__.py', 'from .length import length\nfrom .utils import ValidationError\n');
      put('validators/length.py', source);
      for (const dep of deps) put(dep.path.slice(4), dep.content);
      put('test_length.py', test.content);
      return JSON.parse(run(resolve(python), ['-I', '-B', '-c', pyRunner]).stdout.trim().split('\n').at(-1));
    }
    if (test.path.endsWith('.go')) {
      put('go.mod', 'module example.org/semver\n\ngo 1.24\n');
      put('semver.go', source);
      put('semver_test.go', test.content);
      const calls = domain.map(args => 'Compare(' + args.map(x => JSON.stringify(x)).join(',') + ')');
      put('probe_test.go', 'package semver\nimport ("testing";"encoding/json";"fmt")\n' +
        'func TestProbe(t *testing.T){data,err:=json.Marshal([]int{' + calls.join(',') +
        '}); if err!=nil{t.Fatal(err)};fmt.Println("PROBE",string(data))}\n');
      const r = run('go', ['test', '-v', '-count=1', '.'], true);
      assert.ok(r.stdout.includes('--- PASS: TestProbe') && !r.stdout.includes('panic:') &&
        r.stdout.includes('=== RUN   TestCompare'), r.stderr + r.stdout.slice(-350));
      const failed = r.stdout.match(/^--- FAIL: Test/gm)?.length ?? 0;
      assert.equal(r.status, Number(failed > 0));
      return { outputs: JSON.parse(/^PROBE (.+)$/m.exec(r.stdout)[1]),
        count: r.stdout.match(/^=== RUN   Test/gm).length - 1, failed };
    }
    const helpers = source.match(/const TRAILING_SLASH_RE = .+;/)[0] + '\n' +
      source.slice(source.indexOf('export function hasTrailingSlash'), source.indexOf('export function hasLeadingSlash'));
    mkdirSync(join(cwd, 'test'));
    put('src.ts', helpers);
    if (!kind || kind === 'swap') {
      const ts = createRequire(import.meta.url)(join(modules, 'typescript'));
      const program = ts.createProgram([join(cwd, 'src.ts')], {
        target: ts.ScriptTarget.ESNext, types: [], skipLibCheck: true, noEmit: true,
      });
      const errors = ts.getPreEmitDiagnostics(program).map(d => d.code);
      if (kind && errors.length && errors.every(code => code === 2345)) return { rejected: 'TS2345' };
      assert.deepEqual(errors, []);
    }
    put('test/suite.test.ts', test.content);
    put('probe.mjs', "import { withoutTrailingSlash } from './src.ts'; import {readFileSync} from 'node:fs';" +
      "console.log(JSON.stringify(JSON.parse(readFileSync(0,'utf8')).map(args => withoutTrailingSlash(...args))))");
    put('vitest.config.mjs', 'export default ' + JSON.stringify({ resolve: { alias: {
      vitest: join(modules, 'vitest/dist/index.js'),
    } } }));
    const outputs = JSON.parse(run(process.execPath, ['probe.mjs']).stdout);
    const r = run(process.execPath, [join(modules, 'vitest/vitest.mjs'), 'run', '--reporter=json'], true);
    const result = JSON.parse(r.stdout);
    assert.ok(result.numTotalTests && result.numPassedTests + result.numFailedTests === result.numTotalTests);
    for (const suite of result.testResults) for (const t of suite.assertionResults) {
      if (t.status === 'failed') assert.match(t.failureMessages.join(' '), /AssertionError/);
    }
    assert.equal(r.status, Number(result.numFailedTests > 0));
    return { outputs, count: result.numTotalTests, failed: result.numFailedTests };
  } finally { rmSync(cwd, { recursive: true, force: true }); }
}

function evaluate(project) {
  const files = snapshot(parent, project);
  const [{ path, content }, test] = files;
  const plan = generate(path, content, project.entry, join(modules, 'typescript'), mode === '--effects' ? 'effects' : true);
  const rows = cases(project.entry);
  const domain = rows.map(row => row.args);
  const expected = rows.map(row => row.expected);
  const baseline = observe(files, content, domain);
  assert.deepEqual(baseline.outputs, expected);
  assert.equal(baseline.failed, 0);
  if (mode === '--followup') {
    // Separately replay a manually selected hypothesis per scope after the blind reviews.
    const [before, after] = {
      Compare: ['compareInt(pv.major, pw.major)', 'compareInt(pv.major, pv.major)'],
      length: ['min_val=min_val, max_val=max_val', 'min_val=min_val'],
      withoutTrailingSlash: ['s.join("?")', 's.join("")'],
    }[project.entry];
    const start = content.indexOf(before, content.indexOf('function ' + project.entry));
    assert.ok(start >= 0);
    const changed = content.slice(0, start) + after + content.slice(start + before.length);
    const result = observe(files, changed, domain);
    assert.equal(result.count, baseline.count);
    const i = expected.findIndex((value, j) => result.outputs[j] !== value);
    assert.ok(i >= 0);
    return { source: plan.source, before, after, mutation: hash(changed), input: domain[i],
      expected: expected[i], observed: result.outputs[i], count: result.count, failed: result.failed };
  }
  const bytes = Buffer.from(content);
  const variants = [], rejected = [], edits = [];
  for (const edit of plan.edits) {
    const { start, op, replacement, mutation } = edit;
    const changed = Buffer.concat([bytes.subarray(0, start), Buffer.from(replacement), bytes.subarray(start + Buffer.byteLength(op))]);
    assert.equal(hash(changed), mutation);
    console.error(project.entry, op, replacement);
    const result = observe(files, changed.toString(), domain, edit.kind);
    if (result.rejected) rejected.push({ edit, reason: result.rejected });
    else {
      edits.push(edit);
      variants.push({ mutation, ...result });
    }
  }
  const run = { plan: { ...plan, edits }, rejected, tests: hash(test.content), domain, expected, baseline, variants };
  extract(run, fingerprint(run));
  return run;
}
console.log(JSON.stringify(JSON.parse(manifest).map(evaluate)));
