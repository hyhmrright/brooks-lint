import assert from 'node:assert/strict';
import test from 'node:test';
import { load } from './equivalence-panel.mjs';
import { results } from './verify166-results.mjs';
import { discover } from './verify166-probes.mjs';
import { supplemental,luxon } from './verify166-panel.mjs';

test('supplements are deterministic, additive and blocked by complete controls',()=>{
  for (const {config} of [...supplemental,...luxon]) {
    const original=structuredClone(config);
    const first=discover(config);
    assert.deepEqual(discover(config),first);
    for (const key of discover(config,{extended:false}).vectors.keys()) assert.ok(first.vectors.has(key));
    assert.deepEqual(config,original);
  }
  const {config}=supplemental[2];
  const controls=Array.from({length:402},(_,i)=>[[199+i],i>=201 && i<=400]);
  assert.equal(discover({...config,controls}).vectors.size,0);
  assert.throws(()=>discover({...config,controls:[[[400],false]]}));
  assert.throws(()=>discover({...config,range:[0,512]}));
  assert.throws(()=>discover({...config,history:{}}));
});

test('strict delivery, report recall and supplemental recall stay separate by round',()=>{
  const data=load('verify166','09024a7e5e04f6d156f1692d0638aaac971d89dec7fe5ce80ce195c88e95691f');
  const rows=results(data);
  const sum=(batch,key)=>batch.reduce((s,r)=>s+r[key],0);
  assert.ok(rows.every(r=>r.strict && !r.invalid && r.needsReview));
  for (const [arm,tokens,uncached,examples] of [['host',2690141,252980,203],['fixed',1454676,226936,111]]) {
    const batch=rows.filter(r=>r.arm===arm);
    assert.deepEqual(['tokens','uncached','examples'].map(k=>sum(batch,k)),[tokens,uncached,examples]);
  }
  const fixed=rows.filter(r=>r.arm==='fixed');
  assert.deepEqual(fixed.map(r=>r.score),[80,80,80,90,90,90,80,80,80,85,85,85]);
  for (const [arm,total,missing] of [['separate',58,40],['boundary',51,33],['host',111,66]]) {
    const refs=fixed.map(r=>r.comparisons[arm]).filter(Boolean);
    assert.deepEqual(['total','missingInReport','missingInProbe','lost'].map(k=>sum(refs,k)),[total,missing,0,0]);
  }
  const initial=results(data,{extended:false}).filter(r=>r.arm==='fixed');
  assert.equal(sum(initial.map(r=>r.comparisons.host),'lost'),9);
  assert.ok(initial.slice(0,6).every(r=>!r.comparisons.separate.lost && !r.comparisons.boundary.lost));
});
