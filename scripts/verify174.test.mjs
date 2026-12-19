import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './equivalence-panel.mjs';
import { digest } from './codex-eval.mjs';
import { projects } from './verify174-panel.mjs';
import { results,summary,verifyLog } from './verify174-results.mjs';
import { inventory } from './verify173-panel.mjs';

const archive=()=>load('verify174','f857c30c38e8709692788e51a0677fdf442a32fee0db9f1423eb3867edc5ab00');

test('lock all tracked Go files, finite denominators and original controls',()=>{
  assert.deepEqual(load('verify174-projects','ca5ae65c2120dfa27775b52e2659636535647980a1db71d22e61b2911e457411'),projects);
  const names=projects.flatMap(p=>Object.keys(p.files));
  assert.deepEqual([names.length,names.filter(s=>s.endsWith('_test.go')).length],[225,121]);
  const contracts=[([y])=>y%4===0 && (y%100!==0 || y%400===0),([half])=>half>0,
    ([open,close,bang])=>open>=0 && open<close && close<bang];
  projects.forEach(({config},i)=>{
    const {baseline,vectors}=inventory(config);
    assert.deepEqual([baseline,vectors.size],[[2,2],[2,2],[4,7]][i]);
    for (const [args,out] of config.controls) assert.equal(contracts[i](args),out);
    const controls=config.domain.map(args=>[args,contracts[i](args)]);
    assert.equal(inventory({...config,controls}).vectors.size,0);
  });
});

test('reject stale suite labels even with a matching trace digest',()=>{
  const log='--- FAIL: TestGDA (0.01s)\nFAIL\tpkg\n';
  const run={sha256:digest(log),failures:['TestGDA']};
  verifyLog(log,run);
  assert.throws(()=>verifyLog(log,{...run,failures:[]}));
  assert.throws(()=>verifyLog(log+'extra',run));
});

test('real callers expose the missing year, alias dispatch and workbook quoting',()=>{
  const {chains,tests}=archive();
  assert.deepEqual(chains.map(c=>c.stacks.map(s=>s.args)),[
    [[1],[2015],[2016]],[[-1],[-1]],[[0,2,10],[0,2,10]],[[0,2,10],[0,2,10]]]);
  assert.deepEqual(chains[1].stacks[0].frames.slice(1),['Quantize','quantize','Rounder.ShouldAddOne','roundHalfDown']);
  assert.deepEqual(chains[2].stacks[0].frames.slice(1),['InsertRows','adjustHelper','adjustRowDimensions',
    'adjustSingleRowFormulas','adjustFormula','adjustFormulaRef','isExternalSheetReference']);
  assert.equal(chains[3].force,true);
  assert.deepEqual(tests[0][2].failures,['TestComparerSuite','TestGetterSuite']);
  assert.ok(tests[1].slice(1).every(t=>t.failures.includes('TestGDA')));
  assert.deepEqual(tests[2][6].changes,["[abc!A1 '[abc'!A1","[!]A1 '['!]A1"]);
});

test('paired holdout charges all calls and preserves mixed outcomes within a fingerprint',()=>{
  const data=archive();
  const rows=results(data);
  const [exact,retry]=summary(rows);
  assert.deepEqual([exact,retry].map(r=>[r.strict,r.invalid,r.delivered,r.total,r.joint,r.tokens,r.uncached]),[
    [9,0,24,33,9,1080253,168380],[9,0,27,33,10,737704,137525]]);
  assert.deepEqual([exact,retry].map(r=>[r.edits,r.caught,r.surviving,r.available]),[[54,15,18,27],[57,15,21,27]]);
  for (const round of [1,2,3]) {
    const [a,b]=summary(rows.filter(r=>r.round===round));
    assert.ok(b.delivered>a.delivered && b.tokens<a.tokens && b.uncached<a.uncached);
    assert.equal(b.caught,a.caught);
  }
  for (const i of [0,1,2]) {
    const scores=rows.filter(r=>r.i===i).map(r=>r.score);
    assert.ok(Math.max(...scores)-Math.min(...scores)<=5);
  }
  data.tests[0].splice(2,1);
  assert.throws(()=>results(data));
});
