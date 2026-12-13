// Explicit live execution only. The two scopes and their dependency are allowlisted.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { protocolHash } from '../skills/brooks-test/scripts/verified-obligations.mjs';
import { generate } from './evidence-cases.mjs';
import { digest } from './codex-eval.mjs';
import { snapshot } from './test-upstream-blind.mjs';
import { planFor } from './behavior-panel.mjs';

const [parent, ...interpreters] = process.argv.slice(2);
assert.ok(parent && interpreters.length, 'Expected clone parent and isolated pytest interpreter');
const read = name => readFileSync(new URL('../evals/codex/behavior-' + name + '.json', import.meta.url), 'utf8');
const manifest = read('projects');
assert.equal(digest(manifest), '6eb9613e09cdc4ddd51bbcd3fd2759bed36bebfaaa180dd781e1ecd78862f10d');
const projects = JSON.parse(manifest);
const observer = fileURLToPath(new URL('observe-encoding.py', import.meta.url));
const goObserver = `package camelcase
import ("encoding/hex"; "encoding/json"; "os"; "testing"; "fmt")
func TestWitness(t *testing.T) {
  var inputs []string
  b, err := os.ReadFile("cases.json")
  if err != nil || json.Unmarshal(b, &inputs) != nil { t.Fatal("bad inputs") }
  for _, arg := range inputs {
    src, err := hex.DecodeString(arg)
    if err != nil { t.Fatal(err) }
    parts := []string{}
    for _, s := range Split(string(src)) { parts = append(parts,hex.EncodeToString([]byte(s))) }
    data, _ := json.Marshal(parts)
    fmt.Println("WITNESS",string(data))
  }
}`;

function observe(cwd, source, tests, inputs, dep, python) {
  const env = { PATH: process.env.PATH, HOME: process.env.HOME, GOENV: 'off', GOWORK: 'off', GOPROXY: 'off',
    GOTOOLCHAIN: 'local', PYTEST_DISABLE_PLUGIN_AUTOLOAD: '1' };
  const opts = { cwd, env, encoding: 'utf8', timeout: 60000, input: JSON.stringify(inputs) };
  if (dep) {
    mkdirSync(join(cwd, 'itsdangerous'));
    for (const [name, data] of Object.entries({ '__init__': '', encoding: source, exc: dep })) {
      writeFileSync(join(cwd, 'itsdangerous', name + '.py'), data);
    }
    writeFileSync(join(cwd, 'test_encoding.py'), tests);
    return JSON.parse(execFileSync(python, ['-I', '-B', observer], opts).trim().split('\n').at(-1));
  }
  writeFileSync(join(cwd, 'split.go'), source);
  writeFileSync(join(cwd, 'split_test.go'), tests);
  writeFileSync(join(cwd, 'probe_test.go'), goObserver);
  writeFileSync(join(cwd, 'cases.json'), opts.input);
  const run = spawnSync('go', ['test', '-v', '-count=1', 'split.go', 'split_test.go', 'probe_test.go'], opts);
  const out = run.stdout;
  assert.ok([0, 1].includes(run.status) && out.includes('--- PASS: TestWitness') && !out.includes('panic:'), run.stderr);
  const passed = run.status === 0;
  assert.ok(passed ? out.includes('--- PASS: ExampleSplit') :
    out.includes('--- FAIL: ExampleSplit') && out.includes('got:\n') && out.includes('want:\n'), out);
  return { outputs: [...out.matchAll(/^WITNESS (.+)$/gm)].map(m => JSON.parse(m[1])),
    tests: { ExampleSplit: passed ? 'passed' : 'failed' } };
}

function measure(project, python) {
  const [file, tests] = snapshot(parent, project);
  const plan = planFor(file);
  const dep = file.path.endsWith('.py') ? execFileSync('git', ['show', project.commit + ':src/itsdangerous/exc.py'],
    { cwd: join(parent, 'itsdangerous'), encoding: 'utf8' }) : null;
  if (dep !== null) assert.equal(digest(dep), '46bddec68d0c44511c3d996dc1e7322b5e955756c4d8af7f175f9dfa58dc527e');
  const runtime = python ? execFileSync(python, ['-I', '-c',
    'import sys,pytest; print(sys.implementation.name,sys.version.split()[0],"pytest",pytest.__version__)'],
    { encoding: 'utf8' }).trim() : execFileSync('go', ['version'], { encoding: 'utf8' }).trim();
  const rows = generate(plan, file.content);
  const inputs = [...new Map(rows.flatMap(r => r.candidates).map(c => [JSON.stringify(c.input), c.input])).values()];
  function execute(source) {
    const cwd = mkdtempSync(join(tmpdir(), 'brooks-observe-'));
    try { return observe(cwd, source, tests.content, inputs, dep, python); }
    finally { rmSync(cwd, { recursive: true, force: true }); }
  }
  const mutations = rows.map(({ source, candidates, ...row }) => ({
    ...row, cases: candidates.map(c => ({ index: inputs.findIndex(x => JSON.stringify(x) === JSON.stringify(c.input)),
      expected: c.expected })),
  }));
  const run = { repo: project.repo, runtime, plan: plan.digest, implementation: digest(file.content), tests: digest(tests.content),
    dependency: dep && digest(dep), inputs, mutations };
  run.protocol = protocolHash(run);
  run.baseline = execute(file.content);
  assert.ok(Object.values(run.baseline.tests).every(v => v === 'passed'), 'Baseline failed');
  mutations.forEach((m, i) => Object.assign(m, execute(rows[i].source)));
  return run;
}

const runs = [measure(projects[2]), ...interpreters.map(python => measure(projects[3], python))];
assert.equal(new Set(runs.map(r => r.runtime)).size, runs.length);
console.log(JSON.stringify(runs));
