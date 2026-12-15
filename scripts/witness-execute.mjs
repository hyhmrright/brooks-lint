import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { snapshot } from './test-upstream-blind.mjs';
import { duties } from './ast-duties.mjs';
import { extra } from './witness-challenge.mjs';
import { projects, maps, changes, domain, expected } from './witness-design.mjs';

function native(cwd, command, args, inputs) {
  return JSON.parse(execFileSync(command, args, {
    cwd, encoding: 'utf8', timeout: 60000, input: JSON.stringify(inputs),
    env: { ...process.env, GOWORK: 'off', GOENV: 'off', GOFLAGS: '', GOPROXY: 'off', GOTOOLCHAIN: 'local' },
  }));
}

function angle(cwd, code, test, inputs) {
  const target = code.match(/func interp_angle[^]*?\n}/)[0];
  const comparator = test.match(/func almosteq_eps[^]*?const delta = [^\n]+/)[0];
  const cases = test.slice(test.indexOf('var anglevals ='), test.indexOf('func TestInterpolation'));
  writeFileSync(join(cwd, 'main.go'), `package main
import ("math"; "os"; "encoding/json")
${target}
${comparator}
${cases}
func main() {
 if len(anglevals) != 24 { panic("cases") }
 failed := false
 for _, v := range anglevals {
   if !almosteq_eps(interp_angle(v.a0,v.a1,v.t), v.at, 1e-15) ||
      !almosteq_eps(interp_angle(v.a1,v.a0,1-v.t), v.at, 1e-15) { failed = true }
 }
 var args [][3]float64
 if err := json.NewDecoder(os.Stdin).Decode(&args); err != nil { panic(err) }
 var out []float64
 for _, a := range args { out = append(out, interp_angle(a[0],a[1],a[2])) }
 json.NewEncoder(os.Stdout).Encode([]any{failed,out})
}`);
  return native(cwd, 'go', ['run', 'main.go'], inputs);
}

function ordinal(cwd, code, test, inputs) {
  writeFileSync(join(cwd, 'source.py'), code);
  writeFileSync(join(cwd, 'cases.py'), test);
  return native(cwd, process.env.BROOKS_PYTHON || 'python3', ['-I','-B','-c', `
from __future__ import annotations
import ast, json, re, sys
body = ast.parse(open('source.py').read()).body
engine, = [n for n in body if isinstance(n, ast.ClassDef) and n.name == 'engine']
fn, = [n for n in engine.body if isinstance(n, ast.FunctionDef) and n.name == 'ordinal']
fn.decorator_list = []
defs = [n for n in body if isinstance(n, ast.Assign) and
        getattr(n.targets[0], 'id', '') in ('nth', 'DIGIT')]
exec(compile(ast.Module(body=defs+[fn], type_ignores=[]), 'source.py', 'exec'))
cases = []
for node in ast.parse(open('cases.py').read()).body:
    if isinstance(node, ast.FunctionDef) and node.name in ('test_ordinal','test_negative_ordinals'):
        for stmt in node.body:
            if isinstance(stmt, ast.Assert):
                expr = stmt.test
                for call in [expr.left, *expr.comparators[:-1]]:
                    assert isinstance(call, ast.Call) and call.func.attr == 'ordinal'
                    x = ast.literal_eval(call.args[0])
                    if type(x) is int:
                        cases.append(ordinal(None, x) == ast.literal_eval(expr.comparators[-1]))
assert len(cases) == 40
print(json.dumps([not all(cases), [ordinal(None,x) for x, in json.load(sys.stdin)]]))
`], inputs);
}

function clamp(cwd, code, test, inputs) {
  const ts = createRequire(import.meta.url)(process.env.BROOKS_TEST_TYPESCRIPT);
  const source = code.split('\n')[14].replace('export ', '');
  const js = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2020 } }).outputText;
  const body = test.split("it('should clamp', () => {")[1].split('})')[0];
  const results = [];
  const values = runInNewContext(js + '\n' + body + '\ninputs.map(a => clamp(...a))',
    { inputs, expect: x => ({ toBe: y => results.push(Object.is(x, y)) }) }, { timeout: 2000 });
  assert.equal(results.length, 2);
  return [results.includes(false), Array.from(values)];
}

export function execute(parent, i, exploratory = false) {
  const p = projects[i], files = snapshot(parent, p);
  assert.deepEqual(duties(files[0], p.entry, process.env.BROOKS_TEST_TYPESCRIPT), maps[i]);
  const [source, test] = files.map(f => f.content);
  const inputs = domain(i), oracle = inputs.map(a => expected(i, a));
  const cwd = mkdtempSync(join(tmpdir(), 'witness-'));
  try {
    const measure = code => [angle, ordinal, clamp][i](cwd, code, test, inputs);
    assert.deepEqual(measure(source), [false, oracle]);
    return (exploratory ? extra[i] : changes[i]).map(([line, before, after]) => {
      const lines = source.split('\n');
      assert.equal(lines[line-1].split(before).length, 2);
      lines[line-1] = lines[line-1].replace(before, () => after);
      const [caught, outputs] = measure(lines.join('\n'));
      assert.equal(outputs.length, inputs.length);
      const delta = outputs.flatMap((v,k) => v === oracle[k] ? [] : [k]);
      return { caught, delta, example: delta.length ? outputs[delta[0]] : null };
    });
  } finally { rmSync(cwd, { recursive: true, force: true }); }
}
