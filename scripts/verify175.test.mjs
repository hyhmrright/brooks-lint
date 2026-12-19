import assert from 'node:assert/strict';
import test from 'node:test';
import { load } from './equivalence-panel.mjs';
import { projects,controls } from './verify175-panel.mjs';
import { inventory } from './verify173-panel.mjs';
import { results,summary } from './verify175-results.mjs';
import { projects as prior } from './verify174-panel.mjs';
import { verifyProposal } from '../skills/brooks-test/scripts/check-witness.mjs';

const archive=()=>load('verify175','1c554f4b53687864247b374f7600abe6beca46ffd872562bcc4c750adb524058');

test('include defaults even when the historic finite domain missed them',()=>{
  const data=load('verify174','f857c30c38e8709692788e51a0677fdf442a32fee0db9f1423eb3867edc5ab00');
  const {config}=prior[0];
  const controls=data.chains[0].stacks.map(({args:[y]})=>[[y],y%400===0 || (y%4===0 && y%100!==0)]);
  const edit=[87,config.source.trim(),data.tests[0][2].line.trim(),[2000],true,false];
  assert.equal(verifyProposal(config,edit).status,'survives');
  assert.equal(verifyProposal({...config,controls},edit).status,'caught');
});

test('pin original sources and require all preflight arguments before replay',()=>{
  assert.deepEqual(load('verify175-projects','056f2fc8dc8dc5eacaea96a8cd7acfdfddf2018536d8b541aee1d4dde8e23ba5'),projects);
  const files=projects.flatMap(p=>Object.keys(p.files));
  assert.deepEqual([files.length,files.filter(f=>f.endsWith('_test.go')).length],[193,82]);
  assert.deepEqual(projects.map(p=>inventory(p.config).vectors.size),[6,3,3]);
  const {chains}=archive();
  controls(chains);
  assert.deepEqual(chains[2].stacks.map(s=>s.args),[[0,0],[0,0]]);
  chains[2].stacks[0].args=[0,1];
  assert.throws(()=>controls(chains));
});

test('separate valid direct calls, masked defaults and suite-refuted business changes',()=>{
  const {tests,publicStacks}=archive();
  assert.deepEqual(publicStacks[0][0].frames.slice(1,5),['/field.(*Composite).Pack',
    '/field.(*Composite).pack','/field.(*Composite).packByTag','/field.orderedKeys']);
  assert.ok(tests[0][5].failures.includes('TestSortFieldIDs'));
  assert.ok(tests[0][5].changes.includes('Pack [1 0 11] BBAACC'));
  assert.deepEqual(tests[1][3].changes,['Direct 0 1 false','Direct 0 2 false','Direct 0 59 false']);
  assert.deepEqual(publicStacks[1].filter(s=>s.frames.includes('/calendar.(*Lunar).GetShuJiu'))
    .map(s=>s.args),Array(8).fill([0,0]));
  assert.deepEqual(publicStacks[2].map(s=>s.args),[[2],[0]]);
  assert.deepEqual(tests[2][3].changes,['Line 1 true']);
  assert.ok(tests[2][3].failures.includes('TestRingXIntersectsSegment'));
});

test('preserve failed strict delivery and the cost and false-positive tradeoff',()=>{
  const rows=results(archive());
  const totals=summary(rows);
  assert.deepEqual(totals.map(r=>[r.strict,r.recovered,r.invalid,r.raw,r.delivered,r.total,r.joint,r.tokens,r.uncached]),
    [[8,1,0,21,19,36,13,945596,157501],[9,0,0,30,30,36,12,768912,129284]]);
  assert.deepEqual(totals.map(r=>[r.caught,r.edits,r.surviving,r.available,r.api,r.apiTotal,r.business,r.businessTotal]),
    [[12,24,7,15,4,9,0,0],[18,33,12,15,9,9,0,0]]);
  for (const round of [1,2,3]) {
    const [a,b]=summary(rows.filter(r=>r.round===round));
    assert.ok(b.tokens<a.tokens && b.uncached<a.uncached && b.delivered>a.delivered);
    assert.equal(b.caught-a.caught,2);
  }
  for (const i of [0,1,2]) {
    const scores=rows.filter(r=>r.i===i).map(r=>r.score);
    assert.equal(Math.max(...scores)-Math.min(...scores),5);
  }
});
