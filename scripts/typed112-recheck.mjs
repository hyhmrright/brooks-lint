import assert from 'node:assert/strict';
import { assisted, projects } from './typed112-design.mjs';
import { evaluate } from './typed112-ledger.mjs';
import { snapshot } from './test-upstream-blind.mjs';

export { projects };
export function exhaustive(p) {
  return assisted(p).replace('exactly one inline JSON code span','one inline JSON code span PER surviving substitution')+
    ' Enumerate the grammar in order. For each existing assertion, compute the exact difference before and after each operation.'+
    ' For large integer shifts use quotient and remainder, never approximate. For decimals check both sides of the threshold.'+
    ' Include ALL surviving spellings in the same Symptom on a single line, each in its own code span. Do not list caught changes as gaps.'+
    ' When reporting an uninformative failure, quote the exact diagnostic literal in backticks and describe the missing case information.';
}

// Bind this secondary T1 analysis to a single verified table assertion.
// Recheck against the pinned source on native replay.
const literal = 'incorrect interleave result';
export function verifyAnchor(parent) {
  const [,test]=snapshot(parent,projects[2]);
  const section=test.content.split('func TestInterleaving(')[1].split('\n}')[0];
  assert.equal(section.split('t.Errorf("'+literal+'")').length,2);
  assert.match(section,/for _, c := range cases \{\s+res := interleave\(c.x, c.y\)\s+if c.X != res \{\s+t.Errorf\("incorrect interleave result"\)\s+\}/);
  assert.equal(section.match(/\{0x/g).length,10);
  assert.doesNotMatch(section,/t\.(Run|Log)/);
}
export function anchored(i,f) {
  return i===2 && f.riskCode==='T1' && f.severity==='suggestion' &&
    f.symptom.includes('`'+literal+'`') && /\b(only|same|without|identical|no|omits?|missing)\b/i.test(f.symptom) &&
    !/\b(not identical|not the same|different messages|unique message)\b/i.test(f.symptom);
}
export function recheck(plan,i,batches) {
  const normalized=batches.map(batch=>batch.map(f=>anchored(i,f)?{...f,symptom:literal}:f));
  const arm=evaluate(plan,normalized);
  const anchors=batches.map(batch=>batch.filter(f=>anchored(i,f)).length);
  const unresolved=arm.rounds.map((r,j)=>r.pending-anchors[j]);
  const all=plan.witnesses.every(w=>arm.rounds.every(r=>r.claims.some(c=>c.edit===w.edit && c.status==='verified')));
  const consistent=arm.same && arm.sameClasses && arm.spread<=5 &&
    !arm.rejected && unresolved.every(n=>n===0) && anchors.every(n=>n===(i===2?1:0));
  return {arm,anchors,unresolved,all,consistent};
}
