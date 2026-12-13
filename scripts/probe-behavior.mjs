// Opt-in execution of two reviewed, hash-pinned Go files in disposable directories.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { digest } from './codex-eval.mjs';
import { snapshot } from './test-upstream-blind.mjs';

const projects = JSON.parse(readFileSync(new URL('../evals/codex/behavior-projects.json', import.meta.url)));
const project = projects.find(p => p.repo === 'fatih/camelcase');
const [source, tests] = snapshot(process.argv[2], project);
assert.equal(digest(source.content), '49df7b16fb1e527c04770249d5f9533ce8edb715e2766da32b1ec16b0d5e1de9');
assert.equal(digest(tests.content), '2176a5b40d3fc58c7397c5d1382c0ff9bd4d03bad36831cf38be79abbeb48d1f');

const guard = 'if !utf8.ValidString(src) {';
const probes = [
  ['interior', guard, 'last, _ := utf8.DecodeLastRuneInString(src)\n if !utf8.ValidString(src) && last == utf8.RuneError {', '"a\\xffB"'],
  ['lower', 'case unicode.IsLower(r):', 'case r <= 255 && unicode.IsLower(r):', '"aδ"'],
  ['digit', 'case unicode.IsDigit(r):', 'case r >= 48 && r <= 57:', '"1٢"'],
  ['control', guard, 'if false && !utf8.ValidString(src) {', '"a\\xff"'],
];

function observe(content, input) {
  const cwd = mkdtempSync(join(tmpdir(), 'brooks-split-'));
  try {
    writeFileSync(join(cwd, 'split.go'), content);
    writeFileSync(join(cwd, 'split_test.go'), tests.content);
    writeFileSync(join(cwd, 'probe_test.go'), 'package camelcase\nimport ("fmt"; "testing")\n' +
      'func TestWitness(t *testing.T) { fmt.Printf("WITNESS=%#v\\n", Split(' + input + ')) }\n');
    const env = { ...process.env, GOENV: 'off', GOPROXY: 'off', GOWORK: 'off', GOFLAGS: '', GOTOOLCHAIN: 'local' };
    const run = name => {
      const result = spawnSync('go', ['test', '-count=1', '-v', '-run', '^' + name + '$', 'split.go', 'split_test.go', 'probe_test.go'],
        { cwd, env, encoding: 'utf8', timeout: 60000 });
      assert.ok([0, 1].includes(result.status) && result.stdout.includes('=== RUN   ' + name), result.stderr);
      if (result.status === 1) {
        assert.ok(result.stdout.includes('--- FAIL: ' + name + ' ') && result.stdout.includes('got:\n') &&
          result.stdout.includes('want:\n') && !result.stdout.includes('panic:'));
      }
      return result;
    };
    const original = run('ExampleSplit');
    const witness = run('TestWitness');
    const output = /^WITNESS=([^\n]+)$/m.exec(witness.stdout);
    assert.ok(witness.status === 0 && output, witness.stdout);
    return { passes: original.status === 0, output: output[1] };
  } finally { rmSync(cwd, { recursive: true, force: true }); }
}

console.log(JSON.stringify(probes.map(([name, before, after, input]) => {
  assert.equal(source.content.split(before).length, 2);
  const mutation = source.content.replace(before, after);
  const baseline = observe(source.content, input);
  const changed = observe(mutation, input);
  assert.ok(baseline.passes && changed.output !== baseline.output);
  assert.equal(changed.passes, name !== 'control');
  return { name, input, mutation: digest(mutation), baseline, changed };
}), null, 2));
