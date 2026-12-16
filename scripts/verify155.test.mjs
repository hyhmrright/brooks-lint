import { request } from './verify134-design.mjs';
import { analyzeBlind } from './portable-panel.mjs';
import { verifyProposal } from '../skills/brooks-test/scripts/check-witness.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { check } from '../skills/brooks-test/scripts/check-witness.mjs';
import { deliveryGate } from '../skills/brooks-test/scripts/deliver.mjs';

const load=n=>JSON.parse(readFileSync('evals/codex/verify155-'+n+'.json'));
const [go,py,ts]=load('controls');

test('delivery gate snapshots the independent inputs and never emits rejected Markdown',()=>{
  const config=structuredClone(go);
  const filter=deliveryGate(config);
  const [example]=Object.values(check(config).groups)[0];
  const report='**Mode:** Test Quality Review\n**Scope:** scalar\n**Health Score:** 95/100\n'+
    '## Findings\n### Warning\n**T5 Coverage Illusion (Warning)**\nSymptom: `'+JSON.stringify(example)+
    '`\nSource: book\nConsequence: drift\nRemedy: test\n## Summary\nDone\n';
  config.controls=[];
  assert.equal(filter(report).markdown,report);
  assert.notEqual(filter(report).sha256,filter(report.trim()).sha256);
  for (const bad of [report.replace('95','90'),report.replace('185','186'),report.replace('Warning','Critical')]) {
    assert.equal(filter(bad).accepted,false);
    assert.equal(filter(bad).markdown,undefined);
  }
  const cli=draft=>spawnSync(process.execPath,['skills/brooks-test/scripts/deliver.mjs'],
    {input:JSON.stringify(go)+'\n'+draft,encoding:'utf8'});
  assert.equal(cli(report).stdout,report);
  assert.equal(cli('incomplete').stdout,'');
  assert.equal(cli('incomplete').status,1);
  assert.throws(()=>deliveryGate({...go,markdown:report}));
});

test('typed numeric calls and Python signed residues agree with scoped controls',()=>{
  for(const [i,c] of [go,py,ts].entries()) {
    const {groups,excluded,issues}=check(c);
    assert.deepEqual(issues,[]);
    assert.equal(Object.values(groups).flat().length,[1,10,4][i]);
    assert.equal(excluded.length,[2,10,3][i]);
  }
  const negative={...py,controls:[[[-1],365],[[-400],366]]};
  assert.deepEqual(check(negative).issues,[]);
  const fraction={...ts,source:'return Math.max(value * 0.5, range) > 0.25;',
    controls:[[[0.5,0],false],[[1,-1],true]]};
  assert.deepEqual(check(fraction).issues,[]);
  for (const source of ['return Math.random() > value;', 'return Math.min(range, "3") > value;',
    'return value % range === 0;', 'return value.toString() === "0";']) {
    assert.throws(()=>check({...ts,source}),/unsupported/);
  }
});

test('ASCII length, literal equality, ladders and unknown syntax',()=>{
  const data={first:10,ast:{params:['s'],language:'python',types:['string']},
    domain:[[''],['$0'],['a'],['foo']],controls:[[['a'],1],[['foo'],3]],
    source:'if s == "$0":\n    return 0\nelif len(s) < 2:\n    return 1\nelse:\n    return 3'};
  assert.ok(Object.values(check(data).groups).flat().some(t=>t[3][0]==='$0' && t[4]===0));
  for(const language of ['go','typescript']) {
    const len=language==='go'?'len(s)':'s.length';
    const source='if (s == "$0") {\n return 0\n} else if ('+len+' < 2) {\n return 1\n} else {\n return 3\n}';
    assert.deepEqual(check({...data,ast:{...data.ast,language},source}).issues,[]);
  }
  assert.throws(()=>check({...data,domain:[['é']]}),/unsupported/);
  assert.throws(()=>check({...data,source:data.source.replace('    return 1','return 1')}),/unsupported/);
  assert.throws(()=>check({...data,source:'return eval(s)'}),/unsupported/);
});


test('additional substitutions are reparsed at the exact input and must have a unique anchor',()=>{
  const tuple=[681,'Math.min(0, range)','Math.min(0, range * 1.25)',[-1.5,-1],false,true];
  assert.equal(verifyProposal(ts,tuple).status,'unchanged');
  const cli=spawnSync(process.execPath,['skills/brooks-test/scripts/check-witness.mjs','--proposal'],
    {input:JSON.stringify({...ts,tuple}),encoding:'utf8'});
  assert.equal(cli.status,1);
  assert.deepEqual(JSON.parse(cli.stdout).outputs,[false,false]);
  assert.throws(()=>verifyProposal(py,[56,'year % 4','year % 8',[2020],true,false]));
  assert.equal(verifyProposal(py,[56,'year % 4 ==','year % 8 ==',[2020],true,false]).status,'survives');
  assert.throws(()=>verifyProposal(ts,[681,'Math.min','untrusted',[1,1],true,false]));
  assert.throws(()=>verifyProposal(go,[185,'>','!=',[2,0],false,true]),/outside domain/);
});

test('extended exploration preserves previous evidence without accepting changed scope',()=>{
  for (const [i,c] of [go,py,ts].entries()) {
    const history=check(c).groups;
    const result=check({...c,ast:{...c.ast,probes:'extended'},history});
    assert.equal(Object.values(result.groups).flat().length,[3,13,8][i]);
    assert.ok(result.retention.every(row=>row.status==='survives'));
    assert.deepEqual(result.issues,[]);
  }
});

test('all isolated drafts count, including rejected deliveries and invalid examples',()=>{
  const seen=new Set();
  const expected={
    baseline:[[90,90,85],[85,85,85],[80,70,90]],
    candidate:[[90,90,90],[90,90,85],[80,90,80]],
    repeat:[[85,85,85],[85,85,85],[80,80,80]],
  };
  for (const [arm,scores] of Object.entries(expected)) {
    const data=load(arm);
    const panel=analyzeBlind(load('projects'),data,undefined,request);
    assert.deepEqual(panel.map(p=>p.scores.map(s=>s.computed)),scores);
    assert.ok(panel.every(p=>!p.arithmeticErrors));
    const traces=load(arm==='repeat'?'repeat-receipts':'receipts').filter(x=>x.arm===arm);
    assert.equal(traces.filter(t=>t.interactive).length,{baseline:0,candidate:1,repeat:9}[arm]);
    let valid=0;
    const failures=[];
    for (const [i,r] of data.runs.entries()) {
      const config=load('controls')[r.index];
      if (arm==='repeat') config.ast.probes='extended';
      const trace=traces[i];
      assert.deepEqual([trace.index,trace.round,trace.trace,trace.score],
        [r.index,r.round,r.trace_sha256,scores[r.index][r.round-1]]);
      assert.ok(!seen.has(trace.trace));
      seen.add(trace.trace);
      if (arm!=='baseline') {
        assert.equal(r.receipt.sha256,trace.answer);
        const {sha256,markdown,...actual}=deliveryGate(config)(r.answer);
        // Sanitization removes transient absolute links only after live verification.
        assert.deepEqual({...actual,sha256:trace.answer},r.receipt);
        assert.equal(actual.accepted,arm==='repeat'||r.index===2 && r.round===2);
      }
      for(const [,text] of r.answer.matchAll(/`(\[\d+,[^\n`]+\])`/g)) {
        const tuple=JSON.parse(text);
        let result;
        try { result=verifyProposal(config,tuple).status; }
        catch (err) {
          assert.match(err.message,/ambiguous source anchor/);
          assert.equal(tuple[1],'year % 4');
          result='ambiguous';
        }
        if (result==='survives') valid++;
        else failures.push([r.index,r.round,result]);
      }
    }
    assert.deepEqual(failures,arm==='candidate'?[[1,3,'ambiguous'],[2,1,'unchanged']]:[]);
    assert.equal(valid,{baseline:34,candidate:27,repeat:72}[arm]);
  }
});
