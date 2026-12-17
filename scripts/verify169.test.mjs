import assert from 'node:assert/strict';
import test from 'node:test';
import { execFileSync } from 'node:child_process';
import { load } from './equivalence-panel.mjs';
import { results } from './verify169-results.mjs';
import { request } from './verify134-design.mjs';
import { instruction } from './verify165-panel.mjs';
import { check } from '../skills/brooks-test/scripts/check-witness.mjs';
import { freezeReplay,prepareDelivery } from '../skills/brooks-test/scripts/joint-gate.mjs';
import { supplemental,luxon } from './verify166-panel.mjs';
import { discover } from './verify166-probes.mjs';
import { blind,widerMoment } from './verify168-panel.mjs';
import { preflight } from './verify169-preflight.mjs';
import { control,regression,trial } from './verify169-panel.mjs';

test('before the first draft, wide controls eliminate caught evidence and lock the survivors',()=>{
  const p={...regression,config:blind[0].config,additional:widerMoment.additional};
  const original=structuredClone(p);
  const early=preflight(p);
  assert.deepEqual(p,original);
  assert.deepEqual(early,preflight(regression));
  assert.deepEqual(Object.values(early.config.history).flat().map(t=>t[3]),[[1920],[2200]]);
  const lock=freezeReplay(early.config);
  assert.throws(()=>prepareDelivery(regression.config,lock));
  assert.throws(()=>preflight(early));
  assert.throws(()=>preflight(control),/Hold for manual review/);
  assert.equal(preflight(blind[1]).config.history,undefined);
});

test('compact replay reproduces every full probe group without sending generated paths twice',()=>{
  for (const panel of [...supplemental,...luxon,...trial('brief')]) {
    const {baseline,groups,vectors}=discover(panel.config,{checksum:true});
    const {config,format}=preflight(panel);
    assert.deepEqual(check(config).groups,groups);
    assert.equal(Object.values(config.history??{}).flat().length,vectors.size-baseline);
    const {source,...header}=config;
    assert.ok(format.endsWith(JSON.stringify(header)+'\n'+source));
  }
});

test('the exact two lines in the corrected prompt replay directly through the bundled CLI',()=>{
  for (const p of trial('block')) {
    const prompt=instruction(request(p),'block');
    const input=prompt.split(' Input=')[1].split('\nEnd of input.')[0];
    assert.equal(input.split('\n').length,2);
    const output=execFileSync(process.execPath,['skills/brooks-test/scripts/check-witness.mjs','--brief'],{input});
    assert.deepEqual(JSON.parse(output).groups,check(p.config).groups);
  }
});

test('retain all three arms including rejected reports and the costly first prompt',()=>{
  const data=load('verify169','2433f933399de17257d77872bbed079867d6c3eeb1d102dad23de0dc4893e6eb');
  assert.deepEqual(data.early.locks,data.block.locks);
  const rows=results(data);
  assert.ok(rows.every(r=>r.invalid===0));
  const totals=(batch,key)=>batch.reduce((sum,r)=>sum+Number(r[key]),0);
  for (const [arm,expected] of [
    ['brief',[6,21,18,1244655,161083]],
    ['early',[9,21,0,1661978,172264]],
    ['block',[9,21,0,803105,182219]]
  ]) {
    const batch=rows.filter(r=>r.arm===arm);
    assert.deepEqual(['strict','expected','missing','tokens','uncached'].map(k=>totals(batch,k)),expected);
    if (arm==='brief') continue;
    assert.deepEqual(batch.map(r=>r.score),[89,89,89,85,85,85,90,90,90]);
    assert.deepEqual(batch.map(r=>r.pending),[1,1,1,1,1,1,0,0,0]);
  }
});
