import assert from 'node:assert/strict';
import test from 'node:test';
import { load } from './equivalence-panel.mjs';
import { controls,projects,screen,panel,prompt } from './verify177-panel.mjs';
import { mixed,results,summary,pairs } from './verify177-results.mjs';

test('lock every screening disposition and the actual pre-sorted reload',()=>{
  assert.deepEqual(load('verify177-projects','a9f7b293c752beb2f6fb85b7d487b63bcb2ae4208b232c693aaddc63a1920bda'),projects);
  const all=screen.screen;
  assert.equal(new Set(all.map(r=>r.repo)).size,63);
  assert.equal(all.filter(r=>r.commit).length,52);
  assert.deepEqual(all.filter(r=>r.decision==='included').map(r=>[r.repo,r.commit]),
    projects.map(p=>[p.repo,p.commit]));
  const files=projects.flatMap(p=>Object.keys(p.files));
  assert.deepEqual([files.filter(f=>f.endsWith('.go')).length,files.filter(f=>f.endsWith('_test.go')).length],[271,111]);
  for (const arm of ['exact172','retry173']) for (const p of panel(arm))
    assert.doesNotMatch(prompt(p,arm),/invoice|Settlement|TestIteratorMapFilter|verify177-screen/);
  const chains=structuredClone(screen.chains);
  controls(chains);
  assert.deepEqual(chains[0].stacks.map(s=>s.args),[[1,1],[1,1],[10,1],[10,10],[10,10],[10,10]]);
  chains[0].stacks[2].args.reverse();
  assert.throws(()=>controls(chains));
});

test('require both observable survivors and genuine suite refutations before collection',()=>{
  const tests=structuredClone(screen.tests);
  assert.deepEqual(mixed(tests),[{available:4,refuted:0},{available:0,refuted:5}]);
  assert.deepEqual(tests[0][1].changes,['Decision [1 0] 0 approve true']);
  assert.ok(tests[0].slice(1).every(r=>r.changes.every(c=>c.includes(' approve '))));
  assert.ok(tests[1].slice(1).every(r=>r.changes.length && r.changes.every(c=>c.startsWith('Settlement true '))));
  for (const r of tests[0].slice(1)) r.changes=[];
  assert.throws(()=>mixed(tests));
  tests[0]=screen.tests[0];
  for (const r of tests[1]) r.failures=[];
  assert.throws(()=>mixed(tests));
});

test('keep refutations, undefined recall, retries and the losing project round visible',()=>{
  const data=load('verify177','2df288fbe7f351e7270c003ab0cf8f6e09d368d025cbd21858195502bdc81bd2');
  const rows=results(data);
  assert.deepEqual([0,1].flatMap(i=>summary(rows.filter(r=>r.i===i))).map(r=>
    [r.strict,r.recovered,r.invalid,r.edits,r.caught,r.business,r.businessTotal,r.joint,r.tokens,r.uncached]),[
    [3,0,0,3,0,3,12,4,339010,55116],
    [3,0,0,6,0,6,12,3,238618,49613],
    [3,0,0,6,6,0,0,3,247977,45456],
    [3,0,0,9,9,0,0,4,230963,34032]
  ]);
  const paired=pairs(rows);
  assert.ok(paired.every(r=>r.strict && r.score===5 && r.uncached<0));
  assert.deepEqual(paired.map(r=>r.business),[1,1,1,null,null,null]);
  assert.deepEqual(paired.map(r=>r.caught),[0,0,0,1,1,1]);
  assert.deepEqual(paired.filter(r=>r.tokens>=0).map(r=>[r.i,r.round,r.tokens]),[[1,2,13865]]);
  data.records[6].checks=[];
  data.records[9].checks=[];
  const rejected=results(data);
  assert.equal(rejected[6].business,0);
  assert.deepEqual([rejected[9].strict,rejected[9].caught,rejected[9].tokens],[false,3,89082]);
});
