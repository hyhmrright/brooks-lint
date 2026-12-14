import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { isAbsolute, join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { snapshot } from './test-upstream-blind.mjs';
import { projects, grids, maps, variants } from './ast-design.mjs';
import { validReplay } from './ast-consensus.mjs';
import { challenges } from './ast-challenge.mjs';
import { duties } from './ast-duties.mjs';

function native(cwd, command, args) {
  const { status, stdout, stderr } = spawnSync(command, args, {
    cwd, encoding: 'utf8', timeout: 60000, env: { ...process.env, GOWORK: 'off', GOFLAGS: '', GOPROXY: 'off' },
  });
  assert.ok(status === 0 || status === 1, stdout + stderr);
  const result = stdout.match(/^OBS (.+)$/m);
  assert.ok(result, stdout + stderr);
  return { outputs: JSON.parse(result[1]), stdout, stderr, failures: status };
}

function duration(cwd, code, suite, helper) {
  const equal = helper.match(/func assertEquals\([\s\S]*?^}/m)[0];
  writeFileSync(join(cwd, 'duration.go'), code);
  writeFileSync(join(cwd, 'duration_test.go'), suite + '\n' + equal + '\n');
  writeFileSync(join(cwd, 'probe_test.go'), `package units
import ("time"; "testing"; "os"; "encoding/json"; "fmt")
func TestProbe(t *testing.T) {
  data, err := os.ReadFile("inputs.json")
  var args [][]int64
  if err != nil || json.Unmarshal(data, &args) != nil { t.Fatal("inputs") }
  out := []string{}
  for _, a := range args { out = append(out, HumanDuration(time.Duration(a[0])*time.Millisecond)) }
  b, err := json.Marshal(out)
  if err != nil { t.Fatal(err) }
  fmt.Println("OBS", string(b))
}`);
  const r = native(cwd, 'go', ['test', '-v', '-count=1', 'duration.go', 'duration_test.go', 'probe_test.go']);
  assert.match(r.stdout, /--- PASS: TestProbe/);
  for (const name of ['TestHumanDuration', 'ExampleHumanDuration']) {
    assert.match(r.stdout, new RegExp('--- (PASS|FAIL): ' + name));
  }
  assert.equal(r.failures, Number(r.stdout.includes('--- FAIL:')));
  return r;
}

function factorial(cwd, code, suite) {
  const tests = suite.slice(suite.indexOf('class TestFactorial('), suite.indexOf('class TestHailstone('));
  writeFileSync(join(cwd, 'target.py'), code);
  return native(cwd, process.env.BROOKS_PYTHON || 'python3', ['-I', '-B', '-c', `
import sys, unittest, json
sys.path.insert(0, '.')
from target import factorial
${tests}
result = unittest.TextTestRunner().run(TestFactorial('test_factorial'))
assert result.testsRun == 1 and not result.skipped
def observe(args):
    try:
        return factorial(*(float(x['float']) if isinstance(x, dict) else x for x in args))
    except (TypeError, ValueError, ZeroDivisionError) as error:
        return type(error).__name__
with open('inputs.json') as f:
    print('OBS', json.dumps([observe(args) for args in json.load(f)]))
sys.exit(int(not result.wasSuccessful()))
`]);
}

// Transpile pinned modules only. Supply the number calculator operations
// from the upstream snapshots and the eight scoped equality assertions.
function trailingZeros(compiler, inputs, files) {
  assert.ok(isAbsolute(compiler));
  const ts = createRequire(import.meta.url)(compiler);
  const run = (source, context) => {
    const js = ts.transpileModule(source, { compilerOptions: {
      module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022,
    } }).outputText;
    const exports = {};
    runInNewContext(js, { exports, require: () => context, ...context }, { timeout: 2000 });
    return exports;
  };
  const [code, test, equal, ...ops] = files;
  const types = { DineroComparisonOperator: { EQ: 0, LT: -1, GT: 1 } };
  const calculator = Object.assign({}, ...ops.map(s => run(s, types)));
  const { countTrailingZeros } = run(code, run(equal, types));
  let count = 0, failures = 0;
  const block = (_, fn) => fn();
  run(test, { calculator, countTrailingZeros, describe: block, it: block,
    expect: value => ({ toBe(expected) { count++; if (!Object.is(value, expected)) failures++; } }) });
  assert.equal(count, 8);
  const outputs = runInNewContext('inputs.map(a => fn(...a))',
    { inputs, fn: countTrailingZeros(calculator) }, { timeout: 2000 });
  return { outputs: Array.from(outputs), failures: Number(failures > 0) };
}

export function execute(parent, index, extra, compiler, retrospective = false) {
  const p = projects[index];
  const files = snapshot(parent, p);
  assert.deepEqual(duties(files[0], p.entry, compiler), maps[index]);
  const [source, ...rest] = files.map(f => f.content);
  const inputs = [...grids[index], ...extra];
  assert.ok(inputs.every(a => validReplay(index, a)));
  const cwd = mkdtempSync(join(tmpdir(), 'brooks-ast-'));
  try {
    writeFileSync(join(cwd, 'inputs.json'), JSON.stringify(inputs));
    function measure(code) {
      const result = index === 2 ? trailingZeros(compiler, inputs, [code, ...rest]) :
        index === 1 ? factorial(cwd, code, rest[0]) : duration(cwd, code, ...rest);
      assert.equal(result.outputs.length, inputs.length);
      assert.ok(result.outputs.every(x => typeof x === 'string' || Number.isFinite(x)));
      return result;
    }
    const { outputs: baseline, failures } = measure(source);
    assert.equal(failures, 0);
    const edits = retrospective ? challenges(maps[index]) : variants(maps[index]);
    const rows = edits.map(edit => {
      const lines = source.split('\n');
      const line = lines[edit.line - 1];
      assert.equal(line.split(edit.before).length, 2);
      lines[edit.line - 1] = line.replace(edit.before, () => edit.after);
      const result = measure(lines.join('\n'));
      const delta = {};
      result.outputs.forEach((x, k) => { if (x !== baseline[k]) delta[k] = x; });
      return { ...edit, failures: result.failures, delta };
    });
    return { inputs, baseline, budget: grids[index].length, rows };
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}
