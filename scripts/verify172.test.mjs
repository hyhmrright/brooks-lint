import assert from 'node:assert/strict';
import test from 'node:test';
import { load } from './equivalence-panel.mjs';
import { discover } from './verify166-probes.mjs';
import { projects } from './verify171-panel.mjs';
import { compare } from './verify171-results.mjs';
import { boundaries } from './verify172-edges.mjs';
import { archive,replay } from './verify172-results.mjs';

function verify(rows,paired,labels,probes) {
  assert.ok(rows.every(r=>r.strict && !r.invalid && !r.lost && !r.absent && !r.missing));
  const sum=k=>rows.reduce((n,r)=>n+r[k],0);
  assert.deepEqual([sum('paired'),sum('labels'),sum('probes')],[paired,labels,probes]);
}

test('new boundaries preserve each earlier round and recover both row and date misses',()=>{
  const prior=load('verify170','e86e1923b8760c23604856860bb38c92e996ad0267fa5061a8a0935c6b232ab3');
  verify(compare(prior,true,boundaries).filter(r=>r.arm==='compact170'),57,25,48);
  verify(replay().filter(r=>r.arm==='lean171'),39,12,27);
});

test('full controls eliminate every additional interval and parity witness',()=>{
  for (const [i,{config}] of projects.entries()) {
    const controls=Array.from({length:config.range[1]+1},(_,n)=>[[n],i?n>=1 && n<=31:n%2===0]);
    const complete={...config,controls};
    assert.equal(discover(complete,{checksum:true,extra:boundaries(complete)}).vectors.size,0);
  }
});

test('count every trial including rejected drafts and keep strict success separate from recovery',()=>{
  const rows=replay(archive());
  for (const [arm,strict,lost,tokens,uncached] of [
    ['batch172',3,13,542342,92317],
    ['guard172',5,2,641555,99331],
    ['exact172',6,0,480829,95395],
    ['pair172',4,6,364682,87884]
  ]) {
    const batch=rows.filter(r=>r.arm===arm);
    const sum=k=>batch.reduce((n,r)=>n+Number(r[k]),0);
    assert.deepEqual(['strict','invalid','lost','tokens','uncached'].map(sum),[strict,0,lost,tokens,uncached]);
    if (arm==='exact172') {
      verify(batch,39,12,27);
      assert.equal(sum('rawLost'),19);
      assert.deepEqual(batch.map(r=>r.score),[90,90,90,85,85,85]);
      const baseline=rows.filter(r=>r.arm==='lean171');
      for (const key of ['tokens','uncached']) assert.ok(sum(key)<baseline.reduce((n,r)=>n+r[key],0));
    }
  }
});
