import assert from 'node:assert/strict';
import test from 'node:test';
import { load } from './equivalence-panel.mjs';
import { projects,inventory,arms,panel } from './verify173-panel.mjs';
import { verifyProposal,check } from '../skills/brooks-test/scripts/check-witness.mjs';
import { anchor } from './verify173-anchors.mjs';
import { results,totals,widerLoki } from './verify173-results.mjs';

const decisions=[
  ([previous,time,current])=>current!==0 && current<time && current!==previous,
  ([offset,length,size])=>Math.min(offset,length)>=0 && offset+length<=size,
  ([start,block,end])=>!(block<start || block>end)
];

test('original controls agree with the contracts and full controls suppress every witness',()=>{
  assert.deepEqual(load('verify173-projects','a5a2d7566974d99b5c6e7ceb33f88f33019ae69e5ae8c65732b8a602d3ff7557'),projects);
  for (const [i,{config}] of projects.entries()) {
    const oracle=decisions[i];
    for (const [args,value] of config.controls) assert.equal(oracle(args),value);
    const {baseline,vectors}=inventory(config);
    assert.deepEqual([baseline,vectors.size],[[2,2],[8,10],[0,3]][i]);
    const controls=config.domain.map(args=>[args,oracle(args)]);
    const protectedConfig={...config,controls:[...config.controls,...controls]};
    assert.equal(inventory(protectedConfig).vectors.size,0);
    for (const t of vectors.values()) {
      assert.equal(oracle(t[3]),t[4]);
      assert.equal(verifyProposal(protectedConfig,t).status,'caught');
    }
  }
});

test('preflight handles empty paths and adds only one new behavior to the longer predicate',()=>{
  for (const [a,arm] of arms.entries()) {
    const counts=panel(arm).map(({config})=>{
      const {groups,issues,lost}=check(config);
      assert.deepEqual([issues,lost],[[],[]]);
      return new Set(Object.values(groups).flat().map(t=>verifyProposal(config,t,{fingerprint:true}).behavior)).size;
    });
    assert.deepEqual(counts,[2,8+a,1]);
  }
});

test('wider original Loki controls invalidate scoped helper witnesses',()=>{
  const {config}=projects[1];
  const wide=inventory(widerLoki(config));
  assert.equal(wide.vectors.size,5);
});

test('compact substitutions preserve the full line and every replayed behavior',()=>{
  for (const {config} of panel('short173')) {
    for (const t of Object.values(check(config).groups).flat()) {
      const [a,b]=anchor(config.source,t);
      assert.equal(config.source.indexOf(a),config.source.lastIndexOf(a));
      assert.equal(config.source.replace(a,b),config.source.replace(t[1],t[2]));
      const replay=tuple=>verifyProposal(config,tuple,{fingerprint:true});
      assert.deepEqual(replay([t[0],a,b,...t.slice(3)]),replay(t));
    }
  }
});

test('replay original transcripts without substituting recovery or dropping retries',()=>{
  const data=load('verify173','6e32df864bcac67396dbf33e92b7dfdd12cf927de916d8f590f632ee20e9b376');
  const rows=results(data);
  const [exact,short,anchorRun,retry]=totals(rows);
  assert.deepEqual([exact,short,anchorRun,retry].map(r=>[r.strict,r.invalid,r.raw,r.delivered,r.total,r.widerCaught,r.tokens,r.uncached]),[
    [9,0,33,33,45,15,991849,150846],
    [9,0,36,36,45,15,961943,159928],
    [8,0,27,27,45,10,717344,116148],
    [9,0,36,36,45,15,775090,125600]
  ]);
  for (const i of [0,1,2]) {
    const scores=rows.filter(r=>r.i===i && r.strict).map(r=>r.score);
    assert.ok(Math.max(...scores)-Math.min(...scores)<=5);
  }
  assert.ok(short.tokens<exact.tokens && short.uncached>exact.uncached);
  assert.ok(short.joint>short.strict);
  const failed=rows.find(r=>r.arm==='anchor173' && !r.strict);
  assert.deepEqual([failed.i,failed.round,failed.score,failed.tokens],[1,3,null,111406]);
  const first=data[0].records[0];
  first.checks=[];
  const changed=results(data)[0];
  assert.equal(changed.strict,false);
  assert.equal(changed.delivered,0);
  assert.equal(changed.raw,2);
  assert.equal(changed.tokens,rows[0].tokens);
  first.trace=data[1].records[0].trace;
  assert.throws(()=>results(data));
});
