// Supplemental analysis of frozen reports. Never run text from model output.
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { load } from './equivalence-panel.mjs';
import { execute } from './gate118-execute.mjs';
import { projects,labels,rules,domain,oracle } from './gate118-design.mjs';
import { data,inventory } from './gate118-ledger.mjs';
import { spaced,transitions } from './gate116-ledger.mjs';
import { buildInventory } from './evidence-inventory.mjs';
import { adjacentEvidence,evidenceRounds } from './evidence-score.mjs';
import { parseReport } from './report-parse.mjs';
import { digest } from './codex-eval.mjs';

const product='int64(x)*int64(y)';
const sign='('+product+'>>63 & 31)';
const changes=[
  ['1<<5',['32 + '+sign,'(1<<5 | '+sign+')']],
  [product,[product+' + '+sign,product+' + ('+product+'&63)*('+product+'>>63&1)']],
  ['int64(y)',['int64(y &^ 1)']],
];
export function measure(parent) {
  const rows=changes.flatMap(edit=>execute(parent,0,[edit]).rows);
  // The last change masks an operand rather than changing rounding.
  rows.at(-1).d=2;
  return {rows};
}

export function normalize(finding) {
  if(finding.riskCode!=='T5') return finding;
  const symptom=finding.symptom.replace(/`(\[[^\n`]+)`/g,(span,body)=>{
    let fields;
    try { fields=JSON.parse(body); } catch { return span; }
    if(!Array.isArray(fields)) return span;
    // Bare numeric pairs describe inputs. Without a complete tuple the
    // finding still has no evidence and remains pending.
    if(fields.length===2&&fields.every(Number.isFinite)) return body;
    if(fields.length===6&&typeof fields[0]==='string'&&/^[1-9]\d*$/.test(fields[0])
       &&Number.isSafeInteger(Number(fields[0]))) {
      fields[0]=Number(fields[0]);
      return '`'+JSON.stringify(fields)+'`';
    }
    return span;
  });
  return {...finding,symptom};
}

export function goPlan(extra) {
  const rows=data[0].rows.concat(extra.rows);
  const plan=buildInventory(0,{rows},{projects,domain,oracle,rejectCaught:true,
    rules:[rules[0].concat(changes)],labels:[[...labels[0],'operand fidelity']],valid:Number.isInteger});
  return adjacentEvidence(spaced(plan,rows));
}

// Route missing direct classes back to review with a reproducible, verified
// representative. Never merge these examples into the direct batches.
export function followUp(plan,history) {
  return history.missing.map(id=>{
    const witness=plan.witnesses.find(w=>w.id===id);
    if(!witness) return {id,status:'unavailable'};
    const check=plan.verify(JSON.stringify(witness.example));
    if(check.status!=='verified'||check.id!==id) return {id,status:'invalidated'};
    return {id,status:'recheck',example:witness.example};
  });
}

export function replay(extra) {
  const sources=[
    load('gate118-reports','d285ce72ac3d7e33705a918bf52f59c51e3fb54b3bfe266dc69771c251db540d'),
    load('gate118-assisted','f2007e060e696ccd8c92747bb496d0438f9059fa8a04f602852ff730162ee874'),
  ];
  return [goPlan(extra),inventory(1),inventory(2)].map((base,i)=>{
    const plan={...base,scope:digest(JSON.stringify([base.scope,'canonical-lines-v1']))};
    return sources.map(source=>{
      const batches=source.runs.filter(r=>r.index===i).map(r=>{
        const report=parseReport(r.answer,{mode:'test'});
        assert.ok(report.valid);
        return report.findings.map(normalize);
      });
      const rounds=evidenceRounds(plan,batches);
      const history=transitions(rounds);
      return rounds.map(({direct,cumulative,pending,rejected},j)=>({
        direct,cumulative,history:history[j],followUp:followUp(plan,history[j]),pending:pending.length,rejected:rejected.map(c=>c.status),
      }));
    });
  });
}

export const observations=load('rounds119','9ac2d8b681da8d2e69ccbe318b220a578afff9ff6d04612d628e049ae35d0116');
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href) {
  const extra=observations;
  if(process.argv[2]) assert.deepEqual(measure(process.argv[2]),extra);
  console.log(JSON.stringify(replay(extra),null,2));
}
