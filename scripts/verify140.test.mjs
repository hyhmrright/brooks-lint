import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { analyzeBlind } from './portable-panel.mjs';
import { request } from './verify134-design.mjs';
import { projects as go } from './verify127-design.mjs';
import { projects as web } from './verify130-design.mjs';
import { parseReport } from './report-parse.mjs';
import { formatOnly } from '../skills/brooks-test/scripts/check-witness.mjs';

const load=name=>JSON.parse(readFileSync('evals/codex/verify'+name+'.json','utf8'));
const fresh=load('140-projects'),known=[go[1],go[2],web[1]];
const native=load('140-native');

function inspect(name,projects) {
  const data=load(name);
  const panel=analyzeBlind(projects,data,undefined,request,{retainIncomplete:true});
  assert.ok(panel.every(p=>!p.arithmeticErrors));
  return {scores:panel.map(p=>p.scores.map(s=>s.computed)),reports:data.runs.map(r=>
    parseReport(r.answer,{mode:'test'}).findings.map(f=>{
      assert.equal(f.riskCode,'T5');
      const tuples=[...f.symptom.matchAll(/\x60([^\x60]+)\x60/g)].flatMap(([,span])=>{
        if (!span.trim().startsWith('[')) return [];
        const t=JSON.parse(span);
        return t.length===6?[t]:[];
      });
      assert.ok(tuples.length);
      return tuples;
    }))};
}

test('new scopes retain the paired loss even when ranges are at most five',()=>{
  const old=inspect('140-baseline',fresh),next=inspect('140-candidate',fresh);
  assert.deepEqual(old.scores,[[85,85,90],[90,90,90]]);
  assert.deepEqual(next.scores,[[85,90,90],[90,90,90]]);
  const interior=trial=>trial.reports.slice(0,3).map(groups=>groups.flat().some(t=>t[1]==='else value'));
  assert.deepEqual(interior(old),[true,true,false]);
  assert.deepEqual(interior(next),[true,false,false]);
});

test('keep the incomplete schedule report and check generated evidence against native tuples',()=>{
  const trial=inspect('141-candidate',known);
  assert.deepEqual(trial.scores,[[80,80,80],[null,50,50],[70,75,75]]);
  for (const [i,groups] of trial.reports.entries()) {
    for (const tuples of Object.values(native[Math.floor(i/3)])) {
      assert.ok(groups.some(g=>JSON.stringify(g)===JSON.stringify(tuples)),String(i)+' '+JSON.stringify(tuples));
    }
  }
});


test('repeat retains generated groups but one rendered report contains padding',()=>{
  const trial=inspect('142-candidate',known);
  assert.deepEqual(trial.scores,[[80,80,80],[50,50,50],[75,75,75]]);
  trial.reports.forEach((groups,i)=>assert.deepEqual(groups,Object.values(native[Math.floor(i/3)])));
  const [padded,...rest]=load('142-candidate').runs;
  assert.throws(()=>formatOnly(padded.answer),/padding/);
  for (const r of rest) assert.deepEqual(formatOnly(r.answer),
    {replayed:false,findings:Object.keys(native[r.index]).length,issues:[]});
});

test('a stable score can conceal a placeholder and unstable scores can lose an interior result',()=>{
  const trial=inspect('143-candidate',fresh);
  assert.deepEqual(trial.scores,[[90,80,90],[90,90,90]]);
  assert.ok(trial.reports.slice(0,3).flat(2).every(t=>t[1]!=='else value'));
  assert.deepEqual(trial.reports.at(-1).at(-1).at(-1),[-765,'','',[],0,0]);
  assert.throws(()=>formatOnly(load('143-candidate').runs.at(-1).answer),/invalid rendered/);
});
