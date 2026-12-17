import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { check,verifyProposal } from '../skills/brooks-test/scripts/check-witness.mjs';
import { summarize } from './verify160-metrics.mjs';
import { load } from './equivalence-panel.mjs';
import { protectedProjects } from './verify159-panel.mjs';
import { panel,fresh,expected } from './verify160-panel.mjs';

const repeats=panel('repeat','candidate');
test('guarded fallback probes distinguish both ties and remain mandatory until caught',()=>{
  for (const [i,{config}] of repeats.entries()) {
    const baseline=panel('repeat','base')[i].config;
    assert.equal(check(baseline).groups['paths:FF'],undefined);
    const history=check(config).groups;
    assert.deepEqual(Object.keys(history).sort(),['paths:FF','paths:FT','paths:T']);
    const ties=history['paths:FF'];
    assert.deepEqual(ties.map(t=>t.slice(4)),i?[[200,199.5],[100,100.5]]:[[11,12],[20,19]]);
    for (const tuple of ties) assert.equal(verifyProposal(config,tuple).status,'survives');
    const [first,second]=ties;
    const partial=check({...config,history,controls:[...config.controls,first.slice(3,5)]});
    assert.deepEqual(partial.groups['paths:FF'],[second]);
    assert.equal(partial.retention.filter(r=>r.status==='caught').length,1);
    const protectedResult=check({...config,history,controls:protectedProjects[i+1].config.controls});
    assert.deepEqual(protectedResult.groups,{});
    assert.ok(protectedResult.retention.every(r=>r.status==='caught'));
    const ast={...config.ast};
    delete ast.types;
    assert.deepEqual(check({...config,ast}).groups,history);
  }
});

test('reversed guards use the correct edge and shadowed builtins never become calls',()=>{
  const {config}=repeats[0];
  const source=config.source.replace('a < min_a','min_a > a').replace('a > max_a','max_a < a');
  assert.deepEqual(check({...config,source}).groups['paths:FF'],check(config).groups['paths:FF']);
  const go=structuredClone(fresh[0].config);
  go.ast.probes='interval';
  assert.deepEqual(check(go).groups,check(fresh[0].config).groups);
  const renamed={...go,source:go.source.replaceAll('min','lo').replaceAll('max','hi'),
    ast:{...go.ast,params:['value','lo','hi']}};
  assert.ok(check(renamed).groups['paths:FF'].some(t=>t[2]==='return min(value, hi - 0.5)'));
});

test('fixed Boolean obligations collapse different routes and keep all supporting edits',()=>{
  for (const i of [1,2]) {
    const c=structuredClone(fresh[i].config);
    const old=check(c).groups;
    c.ast.probes='cases';
    const {groups}=check(c);
    assert.equal(Object.keys(groups).length,i===1?2:5);
    assert.deepEqual(Object.values(groups).flat().sort(),Object.values(old).flat().sort());
    assert.equal(groups['cases:0'].length,i===1?8:3);
    const controls=c.domain.map(args=>[args,expected(i,args)]);
    assert.deepEqual(check({...c,controls}).groups,{});
    assert.throws(()=>check({...c,domain:[...c.domain,c.domain[0]]}));
  }
  const c=structuredClone(fresh[0].config);
  c.ast.probes='cases';
  assert.throws(()=>check(c));
});

test('TypeScript number fallback probes accept integer literals and ignore other axes',()=>{
  const c={first:1,ast:{params:['x','y'],language:'typescript',probes:'interval'},
    source:'if (0 > x) return 0;\nif (y > 10) return 1;\nreturn x;',
    domain:[[0,1],[1,1],[1,11]],controls:[[[1,1],1]]};
  assert.deepEqual(check(c).groups['paths:FF'],[[3,'return x;','return Math.max(x, 0 + 0.5);',[0,1],0,0.5]]);
});

test('brief discovery preserves mandatory evidence and never certifies a draft',()=>{
  for (const {config} of [repeats[1],fresh[2]]) {
    const {source,...data}=config;
    const input=JSON.stringify({...data,history:check(config).groups})+'\n'+source+'\n';
    const run=(mode,suffix='')=>spawnSync(process.execPath,
      ['skills/brooks-test/scripts/check-witness.mjs',mode],{input:input+suffix,encoding:'utf8'});
    const full=run('--block'), brief=run('--brief');
    assert.equal(full.status,0,full.stderr);
    assert.equal(brief.status,0,brief.stderr);
    const {decisions,excluded,...rest}=JSON.parse(full.stdout);
    const {excludedCounts,...kept}=JSON.parse(brief.stdout);
    assert.deepEqual(kept,rest);
    assert.equal(Object.values(excludedCounts).reduce((a,b)=>a+b,0),excluded.length);
    assert.ok(brief.stdout.length<full.stdout.length);
    assert.notEqual(run('--brief','---REPORT---\ndraft').status,0);
  }
});

test('paired reports keep all previously exposed inputs, including rejected drafts',()=>{
  const records=load('verify160','bd9e75755fc01d4181c213d7bc738a27884ca7aa617f67dbd46519004a6a526f');
  const rows=summarize(records);
  assert.equal(records.length,50);
  assert.equal(records.filter(r=>r.hostAccepted && r.interactive).length,32);
  assert.equal(rows.reduce((n,r)=>n+r.valid,0),460);
  assert.equal(rows.reduce((n,r)=>n+r.host,0),34);
  assert.equal(rows.reduce((n,r)=>n+r.accepted,0),39);
  for (const r of rows) {
    assert.equal(r.valid,r.total);
    assert.ok(r.total>0);
    const original=rows.find(b=>b.name===r.name && b.index===r.index && b.arm==='base');
    for (const [i,inputs] of r.inputs.entries()) {
      for (const input of original.inputs[i].split(',')) assert.ok(inputs.split(',').includes(input));
    }
    if (r.name==='repeat' && r.arm!=='base') {
      assert.deepEqual(r.explicit,['0,1,3,4','0,1,3,4','0,1,3,4']);
      assert.deepEqual(r.scores,[85,85,85]);
    }
  }
});
