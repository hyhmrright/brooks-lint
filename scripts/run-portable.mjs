// Opt-in execution. Only reviewed, pinned files may enter this runner.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { design, generate, hash, inputs } from '../skills/brooks-test/scripts/portable-probes.mjs';
import { snapshot } from './test-upstream-blind.mjs';

const [parent, toolsDir, mode] = process.argv.slice(2);
assert.ok(!mode || ['--controls', '--challenge'].includes(mode));
assert.ok(parent && toolsDir, 'Expected clone parent and trusted tool directory');
const manifest = readFileSync(new URL('../evals/codex/portable-projects.json', import.meta.url));
assert.equal(hash(manifest), '1f82290056ee51b681d9c220b6371fa495d671aa7408d9d1b77202d9a362be45');
assert.equal(hash(readFileSync(new URL('../skills/brooks-test/scripts/probe-design.json', import.meta.url))),
  'a84d4aa2488156d1157e2268561933015d5ab14bf1948d1aeab285ceae357d1a');
const modules = resolve(toolsDir, 'node_modules');
const env = { PATH: process.env.PATH, HOME: process.env.HOME, GOENV: 'off', GOFLAGS: '', GOWORK: 'off',
  GOPROXY: 'off', GOTOOLCHAIN: 'local', CI: 'true', NO_COLOR: '1' };

function oracle(rule, [x, y, z]) {
  switch (rule) {
    case 'abs': return Math.abs(x);
    case 'interpolate': return x + (y - x) * z;
    case 'up': return Math.ceil(x) || 0;
    case 'down': return Math.floor(x) || 0;
    case 'ordered':
      if (z === undefined) [y, z] = [0, y];
      return y >= z ? 'Error' : x >= y && x < z;
    case 'sorted':
      if (z === undefined) z = 0;
      return y < z ? x >= y && x < z : x >= z && x < y;
    default: throw new Error('Unknown oracle');
  }
}

const pyRunner = `
import doctest, json, contextlib, io, sys, target
out = [getattr(target, sys.argv[1])(*args) for args in json.load(sys.stdin)]
with contextlib.redirect_stdout(io.StringIO()) as log:
    result = doctest.testmod(target)
assert result.attempted and "Exception raised:" not in log.getvalue()
print(json.dumps(dict(outputs=out, count=result.attempted, failed=result.failed)))
`;
const tsRunner = `
import * as module from './inRange.ts';
import {readFileSync} from 'node:fs';
console.log(JSON.stringify(JSON.parse(readFileSync(0, 'utf8')).map(args=>{
  try {return module.inRange(...args)}
  catch(e){if(e.constructor!==Error)throw e; return 'Error'}
})))
`;

function observe(project, source, test, domain, dep, extra) {
  const cwd = mkdtempSync(join(tmpdir(), 'brooks-portable-'));
  const put = (path, content) => writeFileSync(join(cwd, path), content);
  const run = (cmd, args) => {
    const r = spawnSync(cmd, args, { cwd, env, encoding: 'utf8', timeout: 90000, input: JSON.stringify(domain) });
    assert.ok([0, 1].includes(r.status), r.error?.message ?? r.stderr);
    return r;
  };
  try {
    if (!test) {
      put('target.py', source);
      const r = run('python3', ['-I', '-B', '-c', 'import sys;sys.path.insert(0,".")\n' + pyRunner, project.entry]);
      assert.equal(r.status, 0, r.stderr);
      return JSON.parse(r.stdout);
    }
    if (test.path.endsWith('.go')) {
      put('go.mod', 'module github.com/TheAlgorithms/Go\n\ngo 1.22\n');
      mkdirSync(join(cwd, 'math/binary'), { recursive: true });
      if (dep) put('math/binary/abs.go', dep);
      put('math/target.go', source);
      put('math/target_test.go', test.content);
      const calls = domain.map(args => project.entry + '(' + args.join(',') + ')');
      put('math/probe_test.go', 'package math\nimport ("testing";"encoding/json";"fmt")\n' +
        'func TestProbe(t *testing.T){data,err:=json.Marshal([]any{' + calls.join(',') +
        '}); if err!=nil{t.Fatal(err)};fmt.Println("PROBE",string(data))}\n');
      const r = run('go', ['test', '-v', '-count=1', './math']);
      assert.ok(r.stdout.includes('--- PASS: TestProbe') && !r.stdout.includes('panic:') &&
        r.stdout.includes('=== RUN   Test' + project.entry), r.stderr + r.stdout.slice(-350));
      const failed = r.stdout.match(/--- FAIL: Test\w+\//g)?.length ?? 0;
      assert.equal(r.status, Number(failed > 0), r.stdout.slice(-350));
      return { outputs: JSON.parse(/^PROBE (.+)$/m.exec(r.stdout)[1]),
        count: r.stdout.match(/=== RUN   Test\w+\//g).length, failed };
    }
    put('inRange.ts', source);
    put('probe.mjs', tsRunner);
    put('suite.test.ts', test.content);
    if (extra) put('control.test.ts', extra);
    // Resolve only the checkout's public entry, without loading project config.
    put('vitest.config.mjs', 'export default ' + JSON.stringify({ resolve: { alias: {
      radashi: join(cwd, 'inRange.ts'), vitest: join(modules, 'vitest/dist/index.js'),
    } }, test: { globals: true, include: ['*.test.ts'] } }));
    const out = run(process.execPath, ['probe.mjs']);
    assert.equal(out.status, 0, out.stderr);
    const r = run(process.execPath, [join(modules, 'vitest/vitest.mjs'), 'run', '--reporter=json']);
    assert.ok(r.stdout.startsWith('{'), r.stderr.slice(-750));
    const result = JSON.parse(r.stdout);
    assert.ok(result.numTotalTests > 0 && result.numPassedTests + result.numFailedTests === result.numTotalTests,
      r.stderr + r.stdout.slice(-400));
    for (const suite of result.testResults) for (const t of suite.assertionResults) {
      if (t.status === 'failed') assert.match(t.failureMessages.join(' '), /AssertionError|[Ss]napshot|Error: The maximum/);
    }
    assert.equal(r.status, Number(result.numFailedTests > 0));
    return { outputs: JSON.parse(out.stdout), count: result.numTotalTests, failed: result.numFailedTests };
  } finally { rmSync(cwd, { recursive: true, force: true }); }
}

// Independent native check of the only observed non-ceiling score.
// Duplicate the entire suite, then add discriminating public examples one at a time.
function intervention(arm, test, project) {
  if (arm === 'duplicate') return test.content;
  const raw = readFileSync(new URL('../evals/codex/portable-results.json', import.meta.url));
  assert.equal(hash(raw), '49e5e27376aba1a647c4699621eabc2cdd8cf346e33bbb0942b9538ddfa5b8e0');
  const r = JSON.parse(raw).find(r => r.tests === hash(test.content));
  const assertions = r.variants.filter(v => !v.failed).map(v => {
    const i = v.outputs.findIndex((out, j) => out !== r.expected[j]);
    assert.ok(i >= 0);
    const call = project.entry + '(' + r.domain[i].join(',') + ')';
    return r.expected[i] === 'Error' ? 'expect(()=>' + call + ').toThrow()'
      : 'expect(' + call + ').toBe(' + JSON.stringify(r.expected[i]) + ')';
  });
  return "import { inRange } from './inRange'; test('additional boundaries',()=>{" +
    assertions.slice(0, arm).join(';') + '})';
}
// Post-hoc stress cases inspired by blind findings. Never used to fit or
// extend the frozen operator panel. Only the reviewed literals below can run.
const challenges = [
  ['if n < 0 {', 'if n == 1 { return 0 }; if n < 0 {'],
  ['return (1-t)*v0 + t*v1', 'return v0 + t*v1 - t*t*v0'],
  ['return int(x) if', 'if 0 < x < 1: return 0\n    return int(x) if'],
  ['return int(x) if', 'if -1 < x < 0: return 0\n    return int(x) if'],
  ['value < maximum', '(arguments.length === 3 || value < maximum)'],
  ['number < Math.max(start, end)', '(number < Math.max(start, end) || (start > end && arguments.length === 3 && number === start))'],
];
const targets = JSON.parse(manifest);
const cases = mode === '--controls' ? ['duplicate', 1, 2, 3].map(arm => [targets[4], arm]) : targets.map(p => [p, null]);
const panel = cases.map(([project, arm]) => {
  const [file, test] = snapshot(parent, project);
  const plan = generate(file.path, file.content, project.entry, join(modules, 'typescript'));
  const domain = inputs(design.domains[project.oracle]);
  const expected = domain.map(args => oracle(project.oracle, args));
  const dep = project.oracle === 'abs' ? execFileSync('git', ['show', project.commit + ':math/binary/abs.go'],
    { cwd: join(parent, 'Go') }) : null;
  if (dep) assert.equal(hash(dep), '48174f8d1295de8a0b8d124ec69b7732eb5bf68dee0d8d47467291b5283e6879');
  const extra = arm && intervention(arm, test, project);
  const execute = source => observe(project, source, test, domain, dep, extra);
  const baseline = execute(file.content);
  assert.deepEqual(baseline.outputs, expected);
  assert.equal(baseline.failed, 0);
  const bytes = Buffer.from(file.content);
  if (mode === '--challenge') {
    const [before, after] = challenges[targets.indexOf(project)];
    assert.equal(file.content.split(before).length, 2);
    const modified = file.content.replace(before, () => after);
    const result = execute(modified);
    const index = result.outputs.findIndex((value, i) => value !== expected[i]);
    assert.ok(index >= 0 && result.count === baseline.count);
    return { source: plan.source, mutation: hash(modified), input: domain[index], expected: expected[index],
      observed: result.outputs[index], count: result.count, failed: result.failed };
  }
  const variants = plan.edits.map(({ start, op, replacement, mutation }) => {
    const modified = Buffer.concat([bytes.subarray(0, start), Buffer.from(replacement), bytes.subarray(start + op.length)]);
    assert.equal(hash(modified), mutation);
    const result = execute(modified.toString());
    assert.equal(result.count, baseline.count);
    return { mutation, ...result };
  });
  console.error(project.repo, project.entry, variants.length);
  if (arm) return { arm, plan, domain, expected, baseline, variants, tests: hash(JSON.stringify([test.content, extra])) };
  return { plan, domain, expected, baseline, variants, tests: hash(test?.content ?? file.content) };
});
console.log(JSON.stringify(panel));
