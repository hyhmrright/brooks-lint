import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './equivalence-panel.mjs';
import { compare } from './verify162-results.mjs';
import { panel } from './verify162-panel.mjs';
import { results } from './verify163-results.mjs';

test('match by project and round even when completion order differs',()=>{
  const base=panel.flatMap((_,i)=>[1,2,3].map(round=>({
    arm:'base',i,round,score:100,behaviors:[String(round)]
  })));
  const repeat=base.map(r=>({...r,arm:'repeat'})).reverse();
  const check=()=>compare([...base,...repeat],['repeat']);
  assert.ok(check().every(r=>r.pairedReference===3 && r.pairedLosses===0));
  repeat[0].behaviors=['1'];
  assert.equal(check().at(-1).pairedLosses,1);
  repeat[0].round=1;
  assert.throws(check,/duplicate round/);
  repeat.shift();
  assert.throws(check,/missing or duplicate/);
});

test('frozen repeats retain all baseline vectors without pooling rounds',()=>{
  const {paired,other}=results(load('verify163','d653a2b0f873720bdb8ed892a1804c3efc28838a832e23b01b5d85039331d190'));
  for (const [arm,losses,tokens,uncached] of [
    ['retain',2,3021421,341956],
    ['compact',0,3047168,341982]
  ]) {
    const batch=paired.filter(r=>r.arm===arm);
    const sum=k=>batch.reduce((n,r)=>n+r[k],0);
    assert.deepEqual(['strict','recovered','invalid','pairedReference','pairedLosses','tokens','uncached'].map(sum),
      [15,0,0,62,losses,tokens,uncached]);
    assert.ok(batch.every(r=>r.spread===0));
    assert.equal(batch[4].scores,'100/100/100');
    assert.equal(batch[4].examples,0);
    if (!losses) assert.ok(batch.every(r=>r.evidence===1));
  }
  assert.ok(other.every(r=>!r.invalid && !r.recovered));
  assert.deepEqual(other.filter(r=>r.arm==='extended').map(r=>[r.strict,r.score]),
    [[false,85],[false,85],[true,75],[true,100],[true,100],[true,100],[true,94],[false,94],[false,94]]);
  assert.ok(other.filter(r=>r.i===1).every(r=>r.strict && r.score===100 && !r.examples));
  assert.deepEqual(other.filter(r=>r.arm==='blind' && r.i===0).map(r=>[r.strict,r.score]),
    [[false,80],[false,85],[false,90]]);
});
