import assert from 'node:assert/strict';
import test from 'node:test';
import { load } from './equivalence-panel.mjs';
import { audit } from './verify178-audit.mjs';
import { controls,projects,screen,panel,prompt } from './verify178-panel.mjs';
import { within,results,summary,pairs } from './verify178-results.mjs';

test('pin dispositions, unmodified inputs and both measured comparison paths',()=>{
  assert.deepEqual(load('verify178-projects','ddabb36149d75e8a5e5d963d446f3e264b43355f963c2b8fa97d99cbdf158e42'),projects);
  const all=screen.screen;
  assert.equal(new Set(all.map(r=>r.repo)).size,92);
  assert.equal(all.filter(r=>r.commit).length,82);
  assert.ok(all.every(r=>r.decision));
  assert.deepEqual(all.filter(r=>r.decision==='included').map(r=>[r.repo,r.commit]),
    projects.map(p=>[p.repo,p.commit]));
  const files=projects.flatMap(p=>Object.keys(p.files));
  assert.deepEqual([files.length,files.filter(f=>f.endsWith('_test.go')).length],[412,155]);
  for (const arm of ['exact172','retry173']) for (const p of panel(arm))
    assert.doesNotMatch(prompt(p,arm),/net\.flow|Margin true|Test_attribute_position|verify178-screen/);
  const chains=structuredClone(screen.chains);
  controls(chains);
  assert.deepEqual(chains[0].stacks.map(s=>s.args),[1,2,-1,7,8,20,30].map(v=>[v,10]));
  assert.deepEqual(chains[2].stacks.map(s=>s.args),[[1,2],[14,0]]);
  chains[2].stacks[1].args.reverse();
  assert.throws(()=>controls(chains));
});

test('reject a project missing either class even when its peer has both',()=>{
  assert.deepEqual(within(screen.tests),[{available:4,refuted:3},{available:1,refuted:5}]);
  for (const i of [0,1]) for (const field of ['failures','changes']) {
    const tests=structuredClone(screen.tests);
    for (const r of tests[i].slice(1)) r[field]=[];
    assert.throws(()=>within(tests));
  }
  const [flow,margin]=screen.tests;
  assert.deepEqual(flow[4].changes,['Flow -1 [-1 0 NaN NaN NaN NaN]']);
  assert.deepEqual(margin[4].changes,['Margin true 0 -1 false']);
  assert.ok(margin.slice(1).every(r=>r.changes.length && r.changes.every(s=>s.startsWith('Margin true '))));
  assert.ok(screen.tests.every(runs=>runs.slice(1).every(r=>r.changes.length)));
});

test('separate explicit body recall from witness reuse and preserve failed pairs',()=>{
  const data=load('verify178','47614ecebe85ee453ce3da1bc926f817c5f40beae84d3a507041471284c9121a');
  const rows=results(data);
  assert.deepEqual([0,1].flatMap(i=>summary(rows.filter(r=>r.i===i))).map(r=>
    [r.strict,r.recovered,r.invalid,r.edits,r.caught,r.business,r.businessTotal,r.joint,r.tokens,r.uncached]),[
    [3,0,0,9,9,0,12,3,413713,63219],
    [3,0,0,12,9,3,12,4,350770,42608],
    [3,0,0,9,9,0,3,3,328366,60617],
    [3,0,0,12,9,3,3,3,280265,45284]
  ]);
  for (const [j,{answer,i,arm}] of data.records.entries()) {
    const independent=audit(answer,i,screen.tests[i]);
    assert.deepEqual(independent,{caught:[1,2,3],named:arm==='retry173'?[4]:[],
      exposed:[4],points:['[-1,-1]','[0,-1]']});
    assert.equal(independent.named.length,rows[j].business);
  }
  const paired=pairs(rows);
  assert.ok(paired.every(r=>r.strict && r.caught===0 && r.business===1));
  assert.deepEqual(paired.map(r=>[r.score,r.tokens,r.uncached]),[
    [5,18693,-7885],[5,-59727,-3467],[5,-21909,-9259],
    [4,-6243,-2776],[6,-4956,-2074],[4,-36902,-10483]
  ]);
  data.records[8].checks=[];
  const rejected=results(data)[8];
  assert.deepEqual([rejected.strict,rejected.business,rejected.caught,rejected.tokens],[false,0,3,117386]);
});
