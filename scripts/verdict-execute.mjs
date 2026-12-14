import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { snapshot } from './test-upstream-blind.mjs';
import { challenge } from './verdict-challenge.mjs';
import { duties } from './ast-duties.mjs';
import { projects, maps, edits, grids } from './verdict-design.mjs';

function observe(cwd, command, args, inputs) {
  return JSON.parse(execFileSync(command, args, {
    cwd, encoding: 'utf8', timeout: 60000, input: JSON.stringify(inputs),
    env: { ...process.env, GOWORK: 'off', GOENV: 'off', GOFLAGS: '', GOPROXY: 'off', GOTOOLCHAIN: 'local' },
  }));
}

// Only the pinned equality assertions are adapted. No model output is code.
function bytes(cwd, code, test, inputs) {
  const checks = [...test.split('Context("ToMegabytes"')[0]
    .matchAll(/Expect\((ByteSize\(.+?\))\)\.To\(Equal\(("[^"]+")\)\)/g)];
  assert.equal(checks.length, 15);
  writeFileSync(join(cwd, 'bytes.go'), code.replace('package bytefmt', 'package main'));
  writeFileSync(join(cwd, 'main.go'), `package main
import ("encoding/json"; "os")
const maxUint64 = ^uint64(0)
func main() {
  failed := false
  ${checks.map(([, expr, value]) => 'if ' + expr + ' != ' + value + ' { failed = true }').join('\n')}
  var data [][]uint64
  if err := json.NewDecoder(os.Stdin).Decode(&data); err != nil { panic(err) }
  var out []string
  for _, a := range data { out = append(out, ByteSize(a[0])) }
  json.NewEncoder(os.Stdout).Encode(map[string]any{"caught": failed, "outputs": out})
}`);
  return observe(cwd, 'go', ['run', 'bytes.go', 'main.go'], inputs);
}

function clamp(cwd, code, test, inputs) {
  const cases = test.split('def test_clamp(')[0].split('@parametrize(').at(-1);
  writeFileSync(join(cwd, 'cases.txt'), cases);
  writeFileSync(join(cwd, 'target.py'), code);
  return observe(cwd, process.env.BROOKS_PYTHON || 'python3', ['-I', '-B', '-c', `
from __future__ import annotations
import ast, json, sys
nodes = ast.parse(open('target.py').read()).body
fn, = [n for n in nodes if isinstance(n, ast.FunctionDef) and n.name == 'clamp']
exec(compile(ast.Module(body=[fn], type_ignores=[]), 'target.py', 'exec'))
cases = ast.literal_eval('(' + open('cases.txt').read())[1]
assert len(cases) == 12
tests = [clamp(*args) == expected for args, expected in cases]
print(json.dumps(dict(caught=not all(tests), outputs=[clamp(*a) for a in json.load(sys.stdin)])))
`], inputs);
}

function hue(compiler, code, test, inputs) {
  const ts = createRequire(import.meta.url)(compiler);
  const body = test.split('it("Rounds a hue into [0, 360)", () => {')[1].split('});')[0];
  const source = code.replace(/^import .*$/m, '').replaceAll('export const ', 'const ');
  const js = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2020 } }).outputText;
  const results = [];
  const outputs = runInNewContext(js + '\n' + body + '\ninputs.map(a => roundHue(...a))',
    { inputs, expect: x => ({ toBe: y => results.push(Object.is(x, y)) }) }, { timeout: 2000 });
  assert.equal(results.length, 6);
  return { outputs: Array.from(outputs), caught: results.includes(false) };
}

export function execute(parent, i, extra, followup = false) {
  const p = projects[i], compiler = process.env.BROOKS_TEST_TYPESCRIPT;
  const files = snapshot(parent, p);
  assert.deepEqual(duties(files[0], p.entry, compiler), maps[i]);
  const [source, test] = files.map(f => f.content);
  const plan = followup ? challenge(i, maps[i]) : { rows: edits[i], inputs: grids[i] };
  const inputs = [...plan.inputs, ...extra];
  const cwd = mkdtempSync(join(tmpdir(), 'verdict-'));
  try {
    function measure(code) {
      const r = i === 2 ? hue(compiler, code, test, inputs) : [bytes, clamp][i](cwd, code, test, inputs);
      assert.equal(r.outputs.length, inputs.length);
      assert.ok(r.outputs.every(x => i === 0 ? typeof x === 'string' : Number.isFinite(x)));
      return r;
    }
    const baseline = measure(source);
    assert.equal(baseline.caught, false);
    const rows = plan.rows.map(([line, before, after, behavior, severity]) => {
      const lines = source.split('\n');
      assert.equal(lines[line - 1].split(before).length, 2);
      lines[line - 1] = lines[line - 1].replace(before, () => after);
      const { outputs, caught } = measure(lines.join('\n'));
      assert.equal(caught, severity === null, behavior);
      const delta = {};
      outputs.forEach((x, k) => { if (x !== baseline.outputs[k]) delta[k] = x; });
      assert.ok(Object.keys(delta).some(k => +k < plan.inputs.length), behavior);
      return { line, behavior, severity, caught, delta };
    });
    return { inputs, baseline: baseline.outputs, rows };
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}
