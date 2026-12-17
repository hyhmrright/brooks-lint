import assert from 'node:assert/strict';
import test from 'node:test';
import { load } from './equivalence-panel.mjs';
import { identifiers,wider } from './verify167-panel.mjs';
import { review } from './verify168-review.mjs';
import { freezeReplay,prepareDelivery } from '../skills/brooks-test/scripts/joint-gate.mjs';
import { verifyProposal } from '../skills/brooks-test/scripts/check-witness.mjs';
import { blind,assistedPanel } from './verify168-panel.mjs';
import { discover } from './verify166-probes.mjs';
import { results } from './verify168-results.mjs';
import { supplemental,luxon } from './verify166-panel.mjs';
import { reconcile } from './verify167-joint.mjs';

const {fresh}=load('verify167','287ccad952fbfe52a08b6df6e1fd7b56574e28efb97a0a67417c300fe67cf09c');
test('wider controls remove caught edits before rendering and mixed evidence cannot create independent charges',()=>{
  for (const [i,p] of identifiers.entries()) {
    const config={...p.config,controls:[...p.config.controls,...wider[i]]};
    const lock=freezeReplay(config);
    for (const r of fresh.records.filter(r=>r.i===i && r.arm==='fixed')) {
      const panel={...p,coverage:p.entry+' against all direct decisions in the supplied tests',additional:wider[i]};
      const run=(pinned=lock)=>review(panel,fresh.locks[i],r,pinned);
      assert.throws(()=>run(fresh.locks[i]));
      const {final,removed,charges}=run();
      assert.equal(removed.length,i?8:2);
      for (const tuple of removed) {
        assert.equal(verifyProposal(config,tuple).status,'caught');
        assert.ok(!final.markdown.includes(JSON.stringify(tuple)));
      }
      assert.equal(final.proposals.examples.length,i?1:6);
      assert.equal(final.score,i?95:85);
      assert.equal(charges.mixed.length,1);
      assert.equal(Object.keys(charges.isolated).length,i?0:2);
      assert.equal(charges.unresolved.length,i?2:0);
      const replay={...config,history:final.groups};
      assert.deepEqual(prepareDelivery(replay,freezeReplay(replay))(final.markdown),final);
    }
  }
});

test('exhausted evidence is held without manufacturing a clean score',()=>{
  const p=identifiers[0];
  const additional=Array.from({length:301},(_,x)=>[[x],x%10===0]);
  const lock=freezeReplay({...p.config,controls:[...p.config.controls,...additional]});
  const record=fresh.records.find(r=>r.i===0 && r.arm==='fixed');
  const result=review({...p,coverage:'full domain',additional},fresh.locks[0],record,lock);
  assert.equal(result.removed.length,8);
  assert.equal(result.final,null);
  assert.ok(result.hold);
});


test('empty generated paths cannot justify a clean report and wider integer cases eliminate most supplements',()=>{
  const narrow=discover(blind[0].config,{checksum:true});
  assert.equal(narrow.baseline,0);
  assert.equal(narrow.vectors.size,16);
  const [{config}]=assistedPanel(discover);
  const wide=discover(config,{checksum:true});
  assert.equal(wide.vectors.size,2);
  const surviving=[...narrow.vectors].filter(([,t])=>verifyProposal(config,t).status==='survives');
  assert.deepEqual(new Map(surviving),wide.vectors);
});

test('the weak 404 assertion cannot affect the HTTP probe results',()=>{
  const {config}=blind[1];
  const direct={...config,controls:config.controls.filter(([[x]])=>x!==404)};
  assert.deepEqual(discover(config,{checksum:true}).vectors,discover(direct,{checksum:true}).vectors);
});

test('the wider review preserves the entire historical joint evidence on unchanged scopes',()=>{
  const old=load('verify166','09024a7e5e04f6d156f1692d0638aaac971d89dec7fe5ce80ce195c88e95691f');
  for (const [key,panel] of Object.entries({python:supplemental,js:luxon})) {
    const {locks,records}=old[key];
    for (const r of records.filter(r=>r.arm==='fixed')) {
      const p=panel[r.i],lock=locks[r.i];
      const prior=reconcile(p.config,lock,r);
      const current=review({...p,coverage:p.scope},lock,r,lock);
      assert.deepEqual(current.final.groups,prior.final.groups);
      assert.equal(current.final.score,prior.final.score);
    }
  }
});

test('preserve blind failures and charge all follow-up sessions separately',()=>{
  const rows=results(load('verify168','407c5077b9b78dd172b6ae94fea1a28a510ee4ce6c0c25f751393b96bd93d6b1'));
  const totals=arm=>rows.filter(r=>r.arm===arm).reduce((n,r)=>n+r.tokens,0);
  assert.deepEqual(['fixed','brief','host'].map(totals),[1009027,652387,583445]);
  assert.equal(totals('brief')+totals('host'),1235832);
  assert.ok(rows.every(r=>!r.invalid));
  assert.deepEqual(rows.filter(r=>!r.strict).map(r=>[r.i,r.score,r.missing]),Array(6).fill([0,100,16]));
  const delivered=rows.filter(r=>r.strict);
  assert.ok(delivered.every(r=>!r.pending && !r.missing));
  assert.deepEqual(delivered.map(r=>r.independent),[3,3,3,3,3,3,2,3,3]);
  assert.deepEqual(delivered.map(r=>r.score),[84,85,85,85,85,85,90,85,85]);
});
