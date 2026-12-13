// Opt-in finite-domain execution. Only run the reviewed sources at the pinned revisions.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { snapshot } from './test-upstream-blind.mjs';
import { hash } from '../skills/brooks-test/scripts/portable-probes.mjs';
import { sourcePlan } from '../skills/brooks-test/scripts/source-obligations.mjs';
import { projects } from './source-panel.mjs';

const [parent, compiler] = process.argv.slice(2);
function observe(language, source, domain) {
  const cwd = mkdtempSync(join(tmpdir(), 'source-panel-'));
  function run(command, args, file, text) {
    writeFileSync(join(cwd, file), text);
    return JSON.parse(execFileSync(command, [...args, file], { cwd, timeout: 60000,
      encoding: 'utf8', env: { PATH: process.env.PATH, HOME: process.env.HOME,
        GOENV: 'off', GOPROXY: 'off', GOWORK: 'off', GOTOOLCHAIN: 'local' } }));
  }
  try {
    const inputs = JSON.stringify(domain);
    if (language === '.go') {
      const body = source.match(/func Clamp\[[\s\S]*?\n\}/)[0].replace('constraints.Ordered', 'cmp.Ordered');
      return run('go', ['run'], 'main.go', `package main
import ("cmp";"os";"encoding/json")
${body}
func main(){
  var inputs [][3]int
  if err:=json.Unmarshal([]byte(${JSON.stringify(inputs)}), &inputs);err!=nil {panic(err)}
  out:=[]int{}
  for _, x:=range inputs {out=append(out,Clamp(x[0],x[1],x[2]))}
  json.NewEncoder(os.Stdout).Encode(out)
}`);
    }
    if (language === '.py') return run('python3', ['-I'], 'target.py', source +
      '\nimport json\nprint(json.dumps([duration_iso_string(datetime.timedelta(microseconds=x)) for x, in ' + inputs + ']))');
    assert.equal(language, '.ts');
    return run('deno', ['run', '--no-config', '--no-remote'], 'target.ts', source + `
console.log(JSON.stringify(${inputs}.map(([n,a,b])=>{
  try { return clamp(n,a,b) } catch(e) { if(e instanceof RangeError) return "RangeError"; throw e }
})))`);
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}

function examples(language) {
  // First rows transcribe selected upstream assertions. Remaining rows are independent probes.
  if (language === '.py') return [
    [3785000000, 'P0DT01H03M05S'], [90185000000, 'P1DT01H03M05S'],
    [3785012345, 'P0DT01H03M05.012345S'], [-90185000000, '-P1DT01H03M05S'],
    [0, 'P0DT00H00M00S'], [-1, '-P0DT00H00M00.000001S'], [1, 'P0DT00H00M00.000001S'],
  ];
  const rows = language === '.go' ? [[0,-10,10],[-42,-10,10],[42,-10,10]] :
    [[5,1,10],[-5,1,10],[15,1,10],[5,10,1]];
  for (const n of [-2, -1, 0, 1, 2]) for (const [a,b] of [[-1,1],[1,1],[0,2]]) rows.push([n,a,b]);
  return rows.map(([n,a,b]) => [n,a,b,a > b ? 'RangeError' : [n,a,b].sort((x,y) => x-y)[1]]);
}

const runs = projects.map(project => {
  const [source, tests] = snapshot(parent, project);
  const plan = sourcePlan(source.path, source.content, project.entry, compiler, process.argv[4] === '--boundaries');
  assert.deepEqual([...new Set(plan.edits.map(e => e.line))], project.lines);
  const rows = examples(plan.language);
  const domain = rows.map(row => row.slice(0,-1)), expected = rows.map(row => row.at(-1));
  const count = plan.language === '.go' ? 3 : 4;
  const evaluate = content => {
    const outputs = observe(plan.language, content, domain);
    assert.equal(outputs.length, domain.length);
    return { count, failed: outputs.slice(0,count).filter((v,i) => v !== expected[i]).length, outputs };
  };
  const baseline = evaluate(source.content);
  assert.deepEqual(baseline.outputs, expected);
  const bytes = Buffer.from(source.content);
  const variants = plan.edits.map(({ start, op, replacement, mutation }) => {
    const changed = Buffer.concat([bytes.subarray(0,start), Buffer.from(replacement), bytes.subarray(start+Buffer.byteLength(op))]);
    assert.equal(hash(changed), mutation);
    return { mutation, ...evaluate(changed.toString()) };
  });
  return { plan, tests: hash(tests.content), domain, expected, baseline, variants };
});
console.log(JSON.stringify(runs, null, 2));
