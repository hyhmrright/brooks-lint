import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { snapshot } from './test-upstream-blind.mjs';
import { compact } from './text-replay.mjs';
import { unique } from './text-probes.mjs';
import { generate } from './probe-grid.mjs';
import { projects } from './probe-design.mjs';

const goTest = `package shellquote
import ("encoding/json";"os";"testing")
func TestOutputs(t *testing.T) {
  data, err := os.ReadFile("inputs.json"); if err != nil { t.Fatal(err) }
  var inputs [][]string
  if err := json.Unmarshal(data, &inputs); err != nil { t.Fatal(err) }
  var out []string
  for _, args := range inputs { out = append(out, Join(args...)) }
  result, err := json.Marshal(out); if err != nil { t.Fatal(err) }
  if err := os.WriteFile("outputs.json", result, 0600); err != nil { t.Fatal(err) }
}`;

const pythonTest = `import json, pytest, pathlib
from pathvalidate import sanitize_ltsv_label
inputs = json.loads(pathlib.Path("inputs.json").read_text())
outputs = [sanitize_ltsv_label(*args) for args in inputs]
pathlib.Path("outputs.json").write_text(json.dumps(outputs))
raise SystemExit(pytest.main(["-q", "--tb=no", "test/test_ltsv.py::Test_sanitize_ltsv_label"]))`;

function native(index, parent, dir, files, inputs) {
  const go = index === 0;
  if (go) writeFileSync(join(dir, 'outputs_test.go'), goTest);
  else {
    mkdirSync(join(dir, 'pathvalidate'));
    mkdirSync(join(dir, 'test'));
    writeFileSync(join(dir, 'test/__init__.py'), '');
    writeFileSync(join(dir, 'runner.py'), pythonTest);
    // Read support modules from the same immutable commit, never the working tree.
    for (const name of ['__init__', '__version__', '_base', '_common', '_const', '_types',
      '_filename', '_filepath', '_symbol', 'error', 'handler']) {
      const path = 'pathvalidate/' + name + '.py';
      writeFileSync(join(dir, path), execFileSync('git', ['show', projects[1].commit + ':' + path],
        { cwd: join(parent, 'pathvalidate') }));
    }
  }
  for (const { path, content } of files.slice(1)) writeFileSync(join(dir, path), content);
  writeFileSync(join(dir, 'inputs.json'), JSON.stringify(inputs));
  return source => {
    writeFileSync(join(dir, files[0].path), source);
    rmSync(join(dir, 'outputs.json'), { force: true });
    const cmd = go ? 'go' : process.env.BROOKS_PYTHON || 'python3';
    const args = go ? ['test', '-count=1', 'quote.go', 'quote_test.go', 'outputs_test.go'] : ['-B', 'runner.py'];
    const { stdout, stderr, status } = spawnSync(cmd, args, { cwd: dir, encoding: 'utf8', timeout: 60000,
      env: { ...process.env, GOWORK: 'off', GOFLAGS: '', PYTEST_DISABLE_PLUGIN_AUTOLOAD: '1', PYTEST_ADDOPTS: '' } });
    const failures = go ? (stdout.match(/quote_test\.go:\d+: Input /g) || []).length :
      Number(stdout.match(/(\d+) failed/)?.[1] || 0);
    assert.equal(status, failures ? 1 : 0, stdout + stderr);
    if (go) assert.doesNotMatch(stdout, /FAIL: TestOutputs|panic:/);
    else assert.equal(failures + Number(stdout.match(/(\d+) passed/)?.[1] || 0), 201);
    return { failures, outputs: JSON.parse(readFileSync(join(dir, 'outputs.json'))) };
  };
}

function router(source, tests, inputs) {
  const fn = source.split('\n').slice(44, 50).join('\n').replace('export ', '').replaceAll(': string', '');
  const suite = tests.split('\n').slice(381, 413).join('\n');
  let count = 0, failures = 0;
  const context = {
    describe: { each: cases => (_, run) => cases.forEach(run) },
    it: (_, run) => run(),
    expect: value => ({ toBe(expected) { count++; if (value !== expected) failures++; } }),
  };
  runInNewContext(fn + '\n' + suite, context, { timeout: 2000 });
  assert.equal(count, 15);
  return { failures, outputs: inputs.map(args => context.removeTrailingSlash(...args)) };
}

export function execute(parent, index, extra = []) {
  const files = snapshot(parent, projects[index]);
  const source = files[0].content;
  const grid = generate(source, ...(index === 2 ? [45, 50] : []));
  const inputs = unique([...grid.inputs, ...extra]);
  const dir = mkdtempSync(join(tmpdir(), 'brooks-probes-'));
  try {
    const measure = index === 2 ? code => router(code, files[1].content, inputs) : native(index, parent, dir, files, inputs);
    const { outputs: baseline, failures } = measure(source);
    assert.equal(failures, 0);
    assert.equal(baseline.length, inputs.length);
    const rows = grid.rows.map(edit => {
      const lines = source.split('\n');
      lines[edit.line - 1] = lines[edit.line - 1].replace(edit.promise, () => edit.replacement);
      const result = measure(lines.join('\n'));
      assert.equal(result.outputs.length, inputs.length);
      const delta = {};
      result.outputs.forEach((x, i) => { if (x !== baseline[i]) delta[i] = x; });
      return { ...edit, failures: result.failures, delta };
    });
    return compact({ inputs, baseline, rows }, grid.inputs.length, extra);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
