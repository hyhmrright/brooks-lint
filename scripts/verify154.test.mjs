import { request } from './verify134-design.mjs';
import { analyzeBlind } from './portable-panel.mjs';
import { evaluate } from './verify154-replay.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { check } from '../skills/brooks-test/scripts/check-witness.mjs';

const load=name=>JSON.parse(readFileSync('evals/codex/verify154-'+name+'.json'));
const [go,py,ts]=load('controls');
test('integer AST preserves chain order, short circuits and signed remainders',()=>{
  assert.deepEqual(Object.keys(check(py).groups),['result.0.connector.0',...Array.from({length:4},(_,i)=>'result.0.comparison.'+i)]);
  assert.equal(check(ts).groups['result.0.comparison.0'][0][5],true);
  const data={...ts,source:'return num2 !== 0 && (num1 % num2 === 0)',controls:[[[7,0],false],[[6,2],true]]};
  // Relaxing the guard can expose an unsupported division. Refuse an invalid replay.
  assert.throws(()=>check(data));
  const renamed={...py,ast:{...py.ast,params:['i','j','n','m']},source:'return (0 <= i < n) and (0 <= j < m)'};
  assert.deepEqual(Object.keys(check(renamed).groups),Object.keys(check(py).groups));
  for(const source of ['return f(row)','return row < col < rows # tail','return col < cols or 1',
    'return col < cols\nraise ValueError','return row++ < col','return row >= 0 && col >= 0']) {
    assert.throws(()=>check({...py,source}),/unsupported/);
  }
  assert.throws(()=>check({...ts,source:'return num1 < num2 < 5'}));
  assert.throws(()=>check({...go,range:[1,3],controls:[[[1.5],1]]}));
});

test('prior tuple replay catches drift within a retained key and clears newly caught edits',()=>{
  const history=check(py).groups;
  const data={...py,history};
  assert.ok(check(data).retention.every(r=>r.status==='survives'));
  const extra=[...py.controls,[[-1,0,2,2],false]];
  assert.ok(check({...data,controls:extra}).retention.some(r=>r.status==='caught'));
  const first=Object.values(history)[0][0];
  first[5]=false;
  assert.equal(check(data).retention[0].status,'wrong output');
  first[2]='return False';
  assert.equal(check(data).retention[0].status,'unknown edit');
  assert.ok(check(data).issues.length);
  first[2]=check(py).groups[Object.keys(history)[0]][0][2];
  first[3]=[-99,0,2,2];
  assert.equal(check(data).retention[0].status,'outside domain');
});

test('joint mode binds literal Markdown to the same replay and refuses discovery alone',()=>{
  const {source,...config}=go;
  const input=JSON.stringify(config)+'\n'+source+'\n';
  const cli=suffix=>spawnSync(process.execPath,['skills/brooks-test/scripts/check-witness.mjs','--joint'],
    {input:input+suffix,encoding:'utf8'});
  assert.equal(cli('').status,2);
  const groups=Object.values(check(go).groups);
  const report='**Mode:** Test Quality Review\n**Scope:** absolute\n**Health Score:** '+
    (100-5*groups.length)+'/100\n## Findings\n### Warning\n'+groups.map(ts=>
    '**T5 Coverage Illusion — boundary (Warning)**\nSymptom: '+ts.map(t=>'\x60'+JSON.stringify(t)+'\x60').join(' ')+
    '\nSource: book\nConsequence: drift\nRemedy: test').join('\n')+'\n## Summary\nDone';
  const result=cli('---REPORT---\n'+report+'\n');
  assert.equal(result.status,0,result.stderr);
  assert.equal(JSON.parse(result.stdout).sha256,createHash('sha256').update(report).digest('hex'));
  assert.equal(cli('---REPORT---\n'+report.replace(/\d+\/100/,'0/100')).status,1);
});

test('extended decisions retain every surviving frozen edit under the same controls',()=>{
  const frozen=load('frozen');
  for (const [i,data] of load('controls').entries()) {
    const result=check({...data,history:frozen[i]});
    assert.deepEqual(result.issues,[]);
    assert.equal(result.retention.length,[1,6,1][i]);
    assert.ok(result.retention.every(r=>r.status==='survives'));
    assert.equal(Object.keys(result.groups).length,[2,5,5][i]);
    assert.equal(Object.values(result.groups).flat().length,[2,13,5][i]);
    for (const [id,tuples] of Object.entries(frozen[i])) {
      for (const t of tuples) assert.ok(result.groups[id].some(x=>JSON.stringify(x)===JSON.stringify(t)));
    }
    const controls=[...data.controls,...Object.values(result.groups).flat().map(t=>[t[3],t[4]])];
    assert.deepEqual(check({...data,controls}).groups,{});
  }
});

test('a second pass can distinguish a lost partition from a renamed group',()=>{
  const history=check(ts).groups;
  const prior='result.0.dividend.zero';
  const controls=[...ts.controls,[[0,1],true]];
  const replay=check({...ts,controls,history});
  assert.equal(replay.retention.find(r=>r.prior===prior).status,'caught');
  assert.ok(!Object.hasOwn(replay.groups,prior));
  const moved=check({...ts,history:{renamed:history[prior]}});
  assert.equal(moved.retention[0].status,'review grouping');
  assert.ok(moved.issues.length);
});

test('reject unsafe arithmetic beyond the first witness and preserve shared chain operands',()=>{
  const data={...ts,product:undefined,domain:[[1,2],[2,0]],controls:[[[4,2],true]]};
  assert.throws(()=>check(data),/zero/);
  const chain={...py,source:'return row < 2 < rows',controls:[[[1,0,3,1],true]]};
  const result=check(chain);
  assert.equal(result.excluded.length+Object.values(result.groups).flat().length,2);
});

test('block mode counts blank lines before the chosen body and rejects a shifted anchor',()=>{
  const {source,first,...config}=go;
  const prefix='// start\n'+'\n'.repeat(9)+'func Abs(n int) int {\n---BODY---\n';
  const run=data=>spawnSync(process.execPath,['skills/brooks-test/scripts/check-witness.mjs','--block'],
    {input:JSON.stringify(data)+'\n'+prefix+source,encoding:'utf8'});
  assert.deepEqual(JSON.parse(run(config).stdout).groups,check(go).groups);
  assert.equal(run({...config,first:first+1}).status,2);
});


test('retain blind losses and distinguish observed checks from source replay',()=>{
  const traces=new Set();
  const expected={
    baseline:[[90,90,95],[80,80,80],[75,85,85]],
    candidate:[[95,95,95],[80,80,80],[85,85,85]],
    repeat:[[90,90,90],[80,80,80],[75,75,75]],
    anchor:[[90,90,90],[80,80,75],[75,75,75]],
    connectors:[[90,90,90],[75,75,75],[75,75,75]],
  };
  for (const [arm,scores] of Object.entries(expected)) {
    const data=load(arm);
    const panel=analyzeBlind(load('projects'),data,undefined,request);
    assert.deepEqual(panel.map(p=>p.scores.map(s=>s.computed)),scores);
    assert.ok(panel.every(p=>!p.arithmeticErrors));
    const receipts=arm==='baseline'?null:load(arm+'-receipts');
    for (const [i,r] of data.runs.entries()) {
      assert.ok(!traces.has(r.trace_sha256));
      traces.add(r.trace_sha256);
      if (!receipts) continue;
      const row=receipts[i];
      assert.deepEqual([row.trace,row.index,row.round,row.score],
        [r.trace_sha256,r.index,r.round,scores[r.index][r.round-1]]);
      assert.ok(!row.joint || row.executed && row.offline);
      const replay=()=>evaluate(r,arm,load);
      if (row.offline) assert.equal(replay().score,row.score);
      else assert.throws(replay,/unmatched T5 evidence/);
    }
    if (receipts) assert.deepEqual(['executed','offline','joint'].map(k=>receipts.filter(r=>r[k]).length),
      arm==='candidate'?[1,5,1]:arm==='anchor'?[8,8,8]:arm==='connectors'?[8,9,8]:[9,8,8]);
  }
});

test('changing the connector is visible independently of the four comparisons',()=>{
  const history=load('expanded')[1];
  const result=check({...py,history});
  assert.deepEqual(result.issues,[]);
  const [key]=Object.keys(result.groups).filter(id=>!Object.hasOwn(history,id));
  assert.equal(key,'result.0.connector.0');
  assert.equal(result.groups[key][0][2],'return 0 <= row < rows or 0 <= col < cols');
  const controls=[...py.controls,[[0,-1,2,2],false]];
  assert.ok(!Object.hasOwn(check({...py,controls}).groups,key));
  const pair={source:'return a > 0 || b > 0;',first:3,domain:[[0,1],[1,0],[0,0],[1,1]],
    controls:[[[0,0],false],[[1,1],true]],ast:{language:'typescript',params:['a','b']}};
  assert.equal(check(pair).groups[key][0][2],'return a > 0 && b > 0;');
});
