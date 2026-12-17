import assert from 'node:assert/strict';
import test from 'node:test';
import { load } from './equivalence-panel.mjs';
import { reconcile } from './verify167-joint.mjs';
import { results } from './verify167-results.mjs';
import { identifiers } from './verify167-panel.mjs';
import { supplemental } from './verify166-panel.mjs';
import { discover } from './verify166-probes.mjs';
import { prepareDelivery,freezeReplay } from '../skills/brooks-test/scripts/joint-gate.mjs';

test('a joint body is bound to the original and requires every supplemental group and the recalculated score',()=>{
  const {python}=load('verify166','09024a7e5e04f6d156f1692d0638aaac971d89dec7fe5ce80ce195c88e95691f');
  const {config}=supplemental[0];
  const lock=python.locks[0];
  const record=python.records.find(r=>r.arm==='fixed');
  const {original,originalHash,final,overlap}=reconcile(config,lock,record);
  assert.equal(original,record.answer);
  assert.ok(overlap.needsReview && final.markdown.includes(originalHash));
  assert.equal(final.score,55);
  const replay={...config,history:final.groups};
  const gate=prepareDelivery(replay,freezeReplay(replay));
  assert.deepEqual(gate(final.markdown),final);
  for (const text of [original,final.markdown.replace('55/100','80/100'),
    final.markdown.replace(/`\[.*?\]`/,''),final.markdown.replace(/\*\*T5 [^]*?Remedy:.*\n/,'')])
    assert.equal(gate(text).accepted,false);
  assert.throws(()=>reconcile(config,lock,{...record,checks:[]}));
  assert.throws(()=>reconcile(config,lock,{...record,answer:original+' '}));
  assert.throws(()=>reconcile({...config,range:[15,405]},lock,record));
});

test('additional direct controls remove scoped checksum claims and complete controls remove all',()=>{
  for (const [i,{config}] of identifiers.entries()) {
    const probe=controls=>discover({...config,controls},{checksum:true}).vectors;
    const more=i?[[[0],true],[[110],true],[[164],false],[[1],false],[[161],false],[[195],false]]:[[[58],false]];
    const narrow=probe(config.controls);
    const broad=probe([...config.controls,...more]);
    assert.equal(narrow.size,i?9:8);
    assert.equal(broad.size,i?1:6);
    for (const v of broad.keys()) assert.ok(narrow.has(v));
    assert.equal(probe(Array.from({length:config.range[1]+1},(_,x)=>[[x],x%(i?11:10)===0])).size,0);
  }
});

test('same-round joint evidence and compact prompt failures remain visible',()=>{
  const data=load('verify167','287ccad952fbfe52a08b6df6e1fd7b56574e28efb97a0a67417c300fe67cf09c');
  const all=results(data);
  const rows=all.filter(r=>r.id!=='routing-0');
  const sum=(batch,k)=>batch.reduce((n,r)=>n+Number(r[k]),0);
  for (const [arm,passes,tokens,uncached] of [
    ['host',17,4402820,359952],['fixed',18,2299181,327481],['lean',17,2017763,353045]
  ]) {
    const batch=rows.filter(r=>r.arm===arm);
    assert.deepEqual(['strict','invalid','tokens','uncached'].map(k=>sum(batch,k)),[passes,0,tokens,uncached]);
  }
  assert.equal(rows.filter(r=>r.score===null).length,1);
  const fixed=rows.filter(r=>r.arm==='fixed');
  assert.deepEqual(fixed.map(r=>r.joint),[55,55,55,70,70,70,70,70,70,70,70,70,85,85,85,80,80,80]);
  assert.equal(sum(fixed,'examples'),393);
  assert.equal(sum(fixed,'prior'),58);
  assert.equal(sum(fixed,'priorLost'),0);
  assert.equal(sum(fixed.slice(0,12),'reference'),111);
  assert.equal(sum(fixed.slice(12),'reference'),20);
  assert.equal(sum(fixed,'before'),10);
  assert.equal(sum(fixed,'missed'),0);
  assert.deepEqual(fixed.slice(-6).map(r=>r.caught),[2,2,2,8,8,8]);
  const routing=all.filter(r=>r.id==='routing-0');
  assert.equal(routing.length,6);
  assert.ok(routing.every(r=>r.strict && !r.invalid));
  assert.deepEqual(routing.slice(3).map(r=>[r.joint,r.reference,r.missed,r.examples]),
    [[80,7,0,11],[80,5,0,11],[80,6,0,11]]);
});
