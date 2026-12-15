import { adjacentEvidence, evidenceScore } from './evidence-score.mjs';
import { panel } from './poly114-panel.mjs';
import { extra, expanded } from './poly114-repeat.mjs';
import { summarizeChallenge } from './poly114-challenge.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { load } from './equivalence-panel.mjs';
import { parseReport } from './report-parse.mjs';
import { scoreTestReport } from './score-test-report.mjs';
import { inventory, data } from './poly114-ledger.mjs';
import { retain } from './edit111-ledger.mjs';

const [arrow,werkzeug,radix]=[0,1,2].map(i=>inventory(i));
const span=w=>JSON.stringify(w.example);

test('Recompute from active findings, preserve evidence and reject ambiguous headers',()=>{
  const corpus=load('typed112-exhaustive','abca96017e7f1b7032655568144ea391308701db706ccf45324e5688e4829fec');
  const text=corpus.runs[2].answer;
  const result=scoreTestReport(text);
  assert.deepEqual([result.reported,result.score,result.corrected],[90,95,true]);
  assert.equal(result.report,text.replace('90/100','95/100'));
  assert.deepEqual(parseReport(text,{mode:'test'}).findings,parseReport(result.report,{mode:'test'}).findings);
  assert.equal(scoreTestReport(result.report).corrected,false);
  assert.equal(scoreTestReport(text,'strict').score,92);
  assert.equal(scoreTestReport(text,'legacy-friendly').score,97);
  assert.throws(()=>scoreTestReport(text+'\nHealth Score: 90/100'));
  assert.throws(()=>scoreTestReport(text.replace('Test Quality Review','PR Review')));
  assert.throws(()=>scoreTestReport('Health Score: 100/100'));
});

test('The native catalog partitions typed survivors, unchanged cases and controls',()=>{
  assert.deepEqual(data.map(x=>[x.skipped.length,x.rows.filter(r=>r.caught).length,
    x.rows.filter(r=>!r.caught&&!r.delta.length).length]),[[2,2,0],[2,5,0],[2,7,1]]);
  for(const plan of [arrow,werkzeug,radix]) {
    for(const w of plan.witnesses) {
      const v=plan.verify(span(w));
      assert.equal(v.status,'verified');
      assert.equal(v.id,w.id);
    }
  }
  assert.deepEqual([arrow,werkzeug,radix].map(p=>new Set(p.witnesses.map(w=>w.id)).size),[3,2,3]);
});

test('Python bool and integer are distinct, wrong claims cannot become historical evidence',()=>{
  const w=arrow.witnesses[0];
  const invalid=[{4:1},{5:0},{2:'return True or other()'},{3:[20]}]
    .map(p=>JSON.stringify(Object.assign([...w.example],p)));
  assert.deepEqual(invalid.map(s=>arrow.verify(s).status),['wrong original','wrong changed','unknown','outside']);
  assert.deepEqual(retain(arrow,null,invalid).provenance,[]);
  const previous=retain(arrow,null,[span(w)]);
  assert.throws(()=>retain(werkzeug,previous,[]),/scope/);
});

test('Merge equivalent outputs, preserve differing behavior even at the same first witness',()=>{
  const [a,b,c]=arrow.witnesses;
  assert.equal(a.id,b.id);
  assert.notEqual(a.edit,b.edit);
  assert.notEqual(a.id,c.id);
  const history=retain(arrow,retain(arrow,null,[span(a)]),[span(b),span(c)]);
  assert.deepEqual(history.provenance.map(r=>r.rounds),[[1,2],[2]]);
  const bad=structuredClone(data[0]);
  bad.rows[1].delta[0][1]=0;
  assert.throws(()=>inventory(0,bad));
});

test('TypeScript structural array equality and missing elements remain distinguishable',()=>{
  const w=radix.witnesses.find(w=>w.example[5].includes(null));
  assert.ok(w);
  const wrong=w.example.slice();
  wrong[5]=wrong[5].map(n=>n??0);
  assert.equal(radix.verify(JSON.stringify(wrong)).status,'wrong changed');
  const caught=data[2].rows.find(r=>r.caught);
  assert.equal(radix.verify(JSON.stringify([caught.line,caught.original,caught.changed,[[0,1],1],[1,0],[1,0]])).status,'caught');
});

test('Supplemental probes separate type, exception and reference from value equality',()=>{
  const stats=summarizeChallenge(extra);
  assert.equal(stats.type,7);
  assert.deepEqual(stats.prefixFailures,[[2,123],[9,123]]);
  assert.equal(stats.same,false);
  const [python,parser,ts]=[0,1,2].map(expanded);
  assert.equal(python.verify('[53,"True","1",[1],true,1]').status,'verified');
  assert.equal(python.verify('[53,"True","1",[1],true,true]').status,'wrong changed');
  assert.equal(python.verify(span(python.witnesses.at(-1))).changed,'TypeError');
  assert.equal(parser.verify(JSON.stringify([104,'fullmatch','match',['1\n',10],'ValueError',1])).status,'caught');
  assert.equal(parser.verify(span(parser.witnesses.at(-1))).status,'verified');
  const copy=ts.witnesses.at(-1);
  assert.equal(ts.verify(span(copy)).changed,'same');
  assert.equal(ts.verify(JSON.stringify([...copy.example.slice(0,4),'copy','copy'])).status,'wrong changed');
  assert.throws(()=>retain(ts,retain(radix,null,[]),[]),/scope/);
});

test('Independent results retain class recall without passing on raw score stability alone',()=>{
  const results=panel();
  assert.deepEqual(results.map(p=>p.passed),[false,false,false]);
  assert.deepEqual(results.map(p=>p.guided.computedSpread),[13,5,5]);
  assert.deepEqual(results.map(p=>p.guided.spread),[8,5,10]);
  assert.deepEqual(results.map(p=>p.guided.stableClasses.length),[3,2,3]);
  assert.deepEqual(results.map(p=>p.guided.rejected),[0,0,2]);
  for(const p of results) {
    assert.ok(p.guided.complete);
    assert.ok(Object.values(p.losses).every(l=>!l.length));
  }
});

test('Mixed claims charge the supported duty once without accepting a caught edit',()=>{
  const w=radix.witnesses[0], r=data[2].rows.find(row=>row.caught);
  const caught=JSON.stringify([r.line,r.original,r.changed,[[0,1],1],[1,0],[1,0]]);
  const finding=(...spans)=>({riskCode:'T5',severity:'warning',symptom:spans.map(s=>'`'+s+'`').join(' ')});
  const mixed=evidenceScore(radix,[finding(span(w),caught),finding(span(w))]);
  assert.equal(mixed.direct.score,95);
  assert.equal(mixed.rejected.length,1);
  assert.equal(mixed.state.provenance.length,1);
  const drift=evidenceScore(radix,[finding(span(radix.witnesses[1]))],mixed.state);
  assert.equal(drift.direct.score,mixed.direct.score);
  assert.notEqual(drift.direct.identity,mixed.direct.identity);
  assert.equal(drift.cumulative.score,90);
  const unknown=evidenceScore(radix,[finding(span(w),'[]')]);
  assert.equal(unknown.direct.score,null);
  assert.equal(unknown.pending.length,1);
  assert.equal(evidenceScore(radix,[finding(caught)]).direct.score,100);
});

test('Adjacent location recovery requires unique exact replay and leaves frozen outcomes intact',()=>{
  const [a,b,c]=panel();
  assert.deepEqual([a,b,c].map(p=>p.secondary.passed),[true,false,false]);
  assert.equal(b.secondary.followup.rejected,2);
  assert.equal(c.secondary.followup.unresolved,2);
  assert.deepEqual(c.recovered.map(r=>r.locations.length),[0,0,2]);
  assert.deepEqual(c.recovered.map(r=>r.direct.score),[80,85,80]);
  assert.equal(c.recovered[0].direct.identity,c.recovered[2].direct.identity);
  assert.notEqual(c.recovered[0].direct.identity,c.recovered[1].direct.identity);
  assert.equal(new Set(c.recovered.map(r=>r.cumulative.identity)).size,1);
  const example=radix.witnesses[0].example.slice();
  example[0]--;
  const shifted=JSON.stringify(example);
  const ambiguous={...radix,verify(s){
    return s===shifted?{status:'unknown'}:{status:'verified'};
  }};
  assert.equal(adjacentEvidence(ambiguous).verify(shifted).status,'unknown');
  example[5]=[99];
  assert.equal(adjacentEvidence(radix).verify(JSON.stringify(example)).status,'unknown');
});
