import assert from 'node:assert/strict';
import test from 'node:test';
import { load } from './equivalence-panel.mjs';
import { gains } from './verify179-audit.mjs';
import { controls,projects,screen,panel,prompt } from './verify179-panel.mjs';
import { within,results,summary,pairs } from './verify179-results.mjs';

test('pin both unfamiliar repositories, exclusions and complete traces',()=>{
  assert.deepEqual(load('verify179-projects','4f5d1581e367810b0480bbdd68ea39fc7994185d381144ae21d6d86d0d3b7985'),projects);
  assert.equal(new Set([...screen.screen.map(r=>r.repo),...screen.excludedBeforeClone]).size,107);
  assert.equal(screen.screen.filter(r=>r.commit).length,91);
  assert.ok(screen.screen.every(r=>r.decision));
  assert.deepEqual(screen.screen.filter(r=>r.decision==='included').map(r=>[r.repo,r.commit]),
    projects.map(p=>[p.repo,p.commit]));
  const files=projects.flatMap(p=>Object.keys(p.files));
  assert.deepEqual([files.length,files.filter(f=>f.endsWith('_test.go')).length],[56,19]);
  for (const arm of ['exact172','retry173']) for (const p of panel(arm))
    assert.doesNotMatch(prompt(p,arm),/actual == expected|Enabled|Test_Ternary_Simple|TestOperator|verify179-screen/);
  const chains=structuredClone(screen.chains);
  controls(chains);
  assert.deepEqual(chains.map(r=>r.stacks.length),[28,20,3,3]);
  chains[2].stacks[0].args.reverse();
  assert.throws(()=>controls(chains));
  for (const [i,stacks] of screen.publicStacks.entries()) {
    assert.deepEqual(stacks.map(s=>s.args),projects[i].config.domain);
    for (const s of stacks) {
      if (i) assert.ok(s.frames.includes('/v2.(*andExprNode).Run'));
      else assert.equal(s.frames.filter(f=>f==='/internal.deepEqual').length,3);
    }
  }
});

test('require both reference classes per repository and reject masked changes',()=>{
  assert.deepEqual(within(screen.tests),[{available:2,refuted:3},{available:3,refuted:3}]);
  for (const i of [0,1]) for (const field of ['failures','changes']) {
    const tests=structuredClone(screen.tests);
    for (const r of tests[i].slice(1)) r[field]=[];
    assert.throws(()=>within(tests));
  }
  const [stock,slot]=screen.tests;
  assert.ok(stock[4].changes.includes('Stock 0 1 1'));
  assert.ok(stock[5].changes.includes('Stock 1 0 1'));
  assert.equal(slot[0].changes.filter(x=>x.endsWith(' false false')).length,36);
  assert.ok(slot.slice(1).every(r=>r.changes.length && r.changes.every(s=>s.split(' ')[3]==='true')));
  assert.deepEqual(slot[3].changes,['Slot 1 0 true true']);
  assert.deepEqual(screen.preliminary['flake.base'].failures,Array(7).fill('TestIssue12'));
});

test('distinguish an extra input from exposing or naming another survivor',()=>{
  const a={detecting:['[0,1]'],exposed:[4],named:[]};
  const b={detecting:['[0,1]','[0,2]','[1,0]'],exposed:[4,5],named:[4,5]};
  assert.deepEqual(gains(a,b),{newInputs:['[0,2]','[1,0]'],lostInputs:[],
    newlyExposed:[5],namedOnExisting:[4],namedOnNew:[5]});
});

test('fixed-cap remedy reaches F1 and F3 while minute alignment masks F2',()=>{
  const {outputs}=load('verify179-remedies','0e4c037142c133026b4f589b390e2be44c3ec2d60cfdcecb14ddb0eab3f5cb3d');
  assert.equal(outputs[0][3],'86401 false false false');
  assert.equal(outputs[3][3],'86401 true false true');
  assert.deepEqual(outputs[5],outputs[0]);
  assert.deepEqual(outputs[6],outputs[0]);
});

test('keep the recovered baseline, all refutations and every retry charge',()=>{
  const data=load('verify179','4ae40a77ce1aa5323dfc5800a067dfe674692effc504b8b9aef461e04d5ab3da');
  const rows=results(data);
  assert.deepEqual([0,1].flatMap(i=>summary(rows.filter(r=>r.i===i))).map(r=>
    [r.strict,r.recovered,r.invalid,r.edits,r.caught,r.business,r.businessTotal,r.joint,r.tokens,r.uncached]),[
    [2,1,0,6,6,0,6,4,348816,49565],
    [3,0,0,9,9,0,6,5,273938,38759],
    [3,0,0,9,6,3,9,3,265109,49305],
    [3,0,0,12,9,3,9,3,242454,38341]
  ]);
  for (const {verified:v,i,arm} of rows) {
    assert.deepEqual(v.caught,arm==='exact172'?[1,2]:[1,2,i?4:3]);
    assert.deepEqual(v.exposed,i?[3,5,6]:[4]);
    assert.deepEqual(v.named,i?[3]:[]);
    assert.deepEqual(v.detecting,i?['[0,0]','[1,0]']:['[0,1]','[0,-1]']);
  }
  const paired=pairs(rows);
  assert.ok(paired.every(r=>r.caught===1 && r.business===0));
  assert.ok(paired.every(r=>Object.values(r.rawGains).every(g=>!g.length)));
  assert.deepEqual(paired.map(r=>r.deliveredGains===null),[false,true,false,false,false,false]);
  assert.deepEqual(paired.map(r=>[r.score,r.tokens,r.uncached]),[
    [5,-10805,5089],[3,-34891,-7779],[6,-29182,-8116],
    [5,-24480,-2029],[6,31068,-5094],[5,-29243,-3841]
  ]);
  data.records[9].checks=[];
  const withheld=results(data)[9];
  assert.deepEqual([withheld.strict,withheld.business,withheld.caught,withheld.tokens],[false,0,3,56049]);
});
