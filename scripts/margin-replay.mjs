import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { snapshot } from './test-upstream-blind.mjs';
import { additional, probes } from './cross-followup.mjs';
import { projects, extract, grid } from './margin-design.mjs';

const goProbe = `package dedent
import ("encoding/json"; "os"; "testing"; "fmt")
func TestProbe(t *testing.T) {
  var inputs []string
  b, err := os.ReadFile("inputs.json")
  if err != nil || json.Unmarshal(b, &inputs) != nil { t.Fatal("inputs") }
  for i, s := range inputs { inputs[i] = Dedent(s) }
  out, err := json.Marshal(inputs)
  if err != nil { t.Fatal(err) }
  fmt.Println("OUTPUT", string(out))
}`;

const pythonProbe = `
import json, sys, unittest
sys.path.insert(0, '.')
import test_textwrap as suite
tests = unittest.defaultTestLoader.loadTestsFromTestCase(suite.DedentTestCase)
result = unittest.TextTestRunner().run(tests)
assert result.testsRun == 5 and not result.errors and not result.skipped
with open('inputs.json', encoding='utf8') as f:
    print('OUTPUT', json.dumps([suite.dedent(s) for s in json.load(f)]))
sys.exit(int(bool(result.failures)))
`;

function measure(cwd, go, code) {
  writeFileSync(join(cwd, go ? 'dedent.go' : 'textwrap3.py'), code);
  const [cmd, ...args] = go ?
    ['go', 'test', '-count=1', '-v', 'dedent.go', 'dedent_test.go', 'probe_test.go'] :
    [process.env.BROOKS_PYTHON || 'python3', '-I', '-B', '-c', pythonProbe];
  const { stdout, stderr, status } = spawnSync(cmd, args, { cwd, encoding: 'utf8', timeout: 60000,
    env: { ...process.env, GOWORK: 'off', GOFLAGS: '', GOPROXY: 'off' } });
  const failures = Number(go ? /^--- FAIL: (TestDedent|ExampleDedent)/m.test(stdout) :
    /FAILED \(failures=\d+\)/.test(stderr));
  assert.equal(status, failures, stdout + stderr);
  if (go) {
    assert.equal(stdout.match(/^=== RUN\s+(TestDedent|ExampleDedent)/gm)?.length, 6);
    assert.match(stdout, /--- PASS: TestProbe/);
    assert.doesNotMatch(stdout, /panic:|--- SKIP:/);
  }
  return { failures, outputs: JSON.parse(stdout.match(/^OUTPUT (.+)$/m)[1]) };
}

// No report code enters the runner. Extra inputs use the JSON data file.
export function execute(parent, index, extra = []) {
  const go = index === 0;
  const [source, suite] = snapshot(parent, projects[index]).map(f => f.content);
  const edits = extract(source, go).flatMap(d => d.variants);
  const count = edits.length;
  edits.push(...additional(source, index));
  const inputs = [...grid(), ...probes(index), ...extra];
  const cwd = mkdtempSync(join(tmpdir(), 'brooks-margin-'));
  try {
    writeFileSync(join(cwd, 'inputs.json'), JSON.stringify(inputs.map(([s]) => s)));
    writeFileSync(join(cwd, go ? 'dedent_test.go' : 'test_textwrap.py'), suite);
    if (go) writeFileSync(join(cwd, 'probe_test.go'), goProbe);
    const { failures, outputs: baseline } = measure(cwd, go, source);
    assert.equal(failures, 0);
    assert.equal(baseline.length, inputs.length);
    const rows = edits.map(edit => {
      const lines = source.split('\n');
      const line = lines[edit.line - 1];
      lines[edit.line - 1] = line.slice(0, line.length - line.trimStart().length) + edit.replacement;
      const result = measure(cwd, go, lines.join('\n'));
      assert.equal(result.outputs.length, inputs.length);
      const delta = {};
      result.outputs.forEach((value, k) => { if (value !== baseline[k]) delta[k] = value; });
      return { ...edit, failures: result.failures, delta };
    });
    return { inputs, baseline, budget: grid().length, count, rows };
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}
