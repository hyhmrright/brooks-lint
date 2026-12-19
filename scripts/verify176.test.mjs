import assert from 'node:assert/strict';
import test from 'node:test';
import { load } from './equivalence-panel.mjs';
import { controls,projects,screen,panel,prompt } from './verify176-panel.mjs';
import { coverage } from './verify174-results.mjs';
import { results,summary } from './verify176-results.mjs';

test('lock every screening disposition, original Go file and observed control',()=>{
  assert.deepEqual(load('verify176-projects','ced62d94540323af66e4afab48326741cf1b92b298389d7740ce3acc1bcd9565'),projects);
  const all=screen.screen;
  assert.equal(new Set(all.map(r=>r.repo)).size,40);
  assert.equal(all.filter(r=>r.commit).length,38);
  assert.deepEqual(all.filter(r=>r.decision==='included').map(r=>[r.repo,r.commit]),
    projects.map(p=>[p.repo,p.commit]));
  const files=projects.flatMap(p=>Object.keys(p.files));
  assert.deepEqual([files.length,files.filter(f=>f.endsWith('_test.go')).length],[714,162]);
  for (const arm of ['exact172','retry173']) for (const p of panel(arm))
    assert.doesNotMatch(prompt(p,arm),/timer_trigger|waive|Fee 0s|TestFitsMatchesStringWidth|verify176-screen/);
  const chains=structuredClone(screen.chains);
  controls(chains);
  assert.deepEqual(chains[2].stacks.map(s=>s.frames.includes('.Eval')),[false,false,true,true]);
  chains[0].stacks.shift();
  assert.throws(()=>controls(chains));
});

test('first-hit masking, cancelled orders and identical public changes do not inflate recall',()=>{
  const [fit,expr]=screen.tests;
  assert.deepEqual(fit.slice(1).map(r=>r.changes),[[],['Event 0 data'],[]]);
  assert.deepEqual(expr[1].changes,expr[2].changes);
  assert.deepEqual(expr[3].changes,['Fee 0s 1m0s false charge','Fee 0s 1h0m0s false charge']);
  assert.ok(expr.slice(1).every(r=>r.changes.every(c=>c.includes(' false '))));
  const [p,q]=panel('retry173');
  const available=(project,runs)=>coverage(project,runs,r=>r.changes.length)({answer:''},{}).available;
  assert.deepEqual([available(p,fit),available(q,expr)],[1,4]);
  const caught=structuredClone(fit);
  caught[2].failures=['TestTimer'];
  assert.equal(available(p,caught),0);
});

test('count strict body hits and all retry costs, including the losing FIT pair',()=>{
  const data=load('verify176','cdcf19a987537c40c272e7932647b55e1df4d8161b86aa6aa9c91edd0fa44e52');
  const rows=results(data);
  assert.deepEqual(summary(rows).map(r=>[r.strict,r.recovered,r.invalid,r.edits,r.caught,
    r.business,r.businessTotal,r.joint,r.tokens,r.uncached]),[
    [5,1,0,9,0,2,15,7,637817,103976],
    [6,0,0,15,0,9,15,8,494272,75162]
  ]);
  assert.deepEqual(rows.map(r=>r.business),[0,0,0,1,1,0,1,1,1,2,2,2]);
  assert.deepEqual(rows.map(r=>r.score),[95,95,95,95,95,95,90,90,90,90,90,90]);
  for (const round of [1,2,3]) {
    const [a,b]=summary(rows.filter(r=>r.round===round));
    assert.ok(b.tokens<a.tokens && b.uncached<a.uncached);
  }
  assert.equal(rows[8].tokens-rows[2].tokens,1153);
  data.records[6].checks=[];
  const changed=results(data)[6];
  assert.deepEqual([changed.strict,changed.business,changed.tokens],[false,0,rows[6].tokens]);
});
