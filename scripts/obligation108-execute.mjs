import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { snapshot } from './test-upstream-blind.mjs';
import { duties } from './ast-duties.mjs';
import { translations } from './obligation108-recheck.mjs';
import { projects, maps, edits, domain, oracle } from './obligation108.mjs';

function native(cwd, command, args, inputs) {
  return JSON.parse(execFileSync(command, args, {
    cwd, encoding: 'utf8', timeout: 60000, input: JSON.stringify(inputs),
    env: { ...process.env, GOWORK: 'off', GOENV: 'off', GOFLAGS: '', GOPROXY: 'off', GOTOOLCHAIN: 'local' },
  }));
}

function membership(cwd, code, test, inputs) {
  const target = code.match(/func InRangeFloat64[^]*?\n}/)[0];
  const table = test.split('func TestInRangeFloat64(')[1].split('var tests = ')[1].split('for _, test')[0];
  writeFileSync(join(cwd, 'main.go'), `package main
import ("os"; "encoding/json")
${target}
func main() {
 tests := ${table}
 if len(tests) != 8 { panic("missing cases") }
 failed := false
 for _, v := range tests {
   if InRangeFloat64(v.param,v.left,v.right) != v.expected { failed = true }
 }
 var args [][3]float64
 if err := json.NewDecoder(os.Stdin).Decode(&args); err != nil { panic(err) }
 var out []bool
 for _, a := range args { out = append(out, InRangeFloat64(a[0],a[1],a[2])) }
 json.NewEncoder(os.Stdout).Encode([]any{failed,out})
}`);
  return native(cwd, 'go', ['run', 'main.go'], inputs);
}

function checksum(cwd, code, test, inputs) {
  writeFileSync(join(cwd,'source.py'),code);
  return native(cwd, process.env.BROOKS_PYTHON || 'python3', ['-I','-B','-c', `
import ast, doctest, json, sys
tree = ast.parse(open('source.py').read())
fn, = [n for n in tree.body if isinstance(n, ast.FunctionDef) and n.name == 'checksum']
exec(compile(ast.Module(body=[fn], type_ignores=[]), 'source.py', 'exec'))
example, = [e for e in doctest.DocTestParser().get_examples(ast.get_docstring(tree))
            if e.source.startswith('checksum(') and 'alphabet' not in e.source]
x = ast.literal_eval(ast.parse(example.source).body[0].value.args[0])
print(json.dumps([repr(checksum(x)) != example.want.strip(), [checksum(s) for s, in json.load(sys.stdin)]]))
`], inputs);
}

function schedule(cwd, code, test, inputs) {
  const ts = createRequire(import.meta.url)(process.env.BROOKS_TEST_TYPESCRIPT);
  const source = code.replace('export ', '') + '\n' + test.replace(/^import .*$/m,'');
  const js = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2020 } }).outputText;
  const results = [], run = (_,fn) => fn();
  const values = runInNewContext(js + '\ninputs.map(([x]) => clampIntervalMinutes(x))',
    { inputs, describe:run, it:run, expect:x => ({toBe:y => results.push(Object.is(x,y))}) }, {timeout:2000});
  assert.equal(results.length,44);
  return [results.includes(false),Array.from(values)];
}

export function execute(parent,i,claims) {
  const p = projects[i], files = snapshot(parent,p);
  assert.deepEqual(duties(files[0],p.entry,process.env.BROOKS_TEST_TYPESCRIPT), maps[i]);
  const [source,test] = files.map(f => f.content);
  const inputs = domain(i), baseline = inputs.map(a => oracle(i,a));
  const cwd = mkdtempSync(join(tmpdir(),'obligations-'));
  try {
    const measure = code => [membership,checksum,schedule][i](cwd,code,test,inputs);
    assert.deepEqual(measure(source),[false,baseline]);
    function evaluate([site,before,after,line = site]) {
      const lines = source.split('\n');
      assert.equal(lines[line-1].split(before).length,2);
      lines[line-1] = lines[line-1].replace(before,() => after);
      const [caught,outputs] = measure(lines.join('\n'));
      assert.equal(outputs.length,inputs.length);
      return {caught,outputs};
    }
    if (claims) {
      return translations[i].map((patches,arm) => {
        assert.equal(claims[arm].length,patches.length);
        return patches.map((patch,j) => {
          const [line,args,y,z] = JSON.parse(claims[arm][j].span);
          assert.equal(line,patch[0]);
          const k = inputs.findIndex(a => JSON.stringify(a) === JSON.stringify(args));
          assert.ok(k >= 0);
          const {caught,outputs} = evaluate(patch);
          return {caught,original:baseline[k],changed:outputs[k],
            verified:!caught && baseline[k] === y && outputs[k] === z && y !== z};
        });
      });
    }
    return edits[i].map(([, ...patch]) => {
      const {caught,outputs} = evaluate(patch);
      // Group indices by actual wrong output. Never evaluate a model edit.
      const buckets = new Map();
      outputs.forEach((v,k) => {
        if (v === baseline[k]) return;
        if (!buckets.has(v)) buckets.set(v,[]);
        buckets.get(v).push(k);
      });
      return {caught, differences:[...buckets]};
    });
  } finally { rmSync(cwd,{recursive:true,force:true}); }
}
