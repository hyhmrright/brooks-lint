import assert from 'node:assert/strict';
import { load } from './equivalence-panel.mjs';
import * as design from './retain123-design.mjs';
import { extra } from './verify124-extra.mjs';
import { inventory as previous } from './retain123.mjs';
import { buildInventory } from './evidence-inventory.mjs';
import { parseReport } from './report-parse.mjs';
import { evidenceScore } from './evidence-score.mjs';
import { assess,canonical } from './verify124.mjs';

// Only a verified edit can own a second input and output pair. Leave
// ambiguous, contradicted and incomplete continuations for manual review.
export function bind(plan,finding) {
  const f=canonical(finding);
  if (f.riskCode!=='T5') return f;
  const spans=[...f.symptom.matchAll(/`([^\n`]+)`/g)];
  const index=spans.findIndex(m=>/^\s*\[/.test(m[1]));
  if (index<0 || plan.verify(spans[index][1]).status!=='verified') return f;
  const [line,from,to,args]=JSON.parse(spans[index][1]);
  const rest=spans.slice(index+1,index+4);
  const suffix=f.symptom.slice(spans[index].index+spans[index][0].length);
  if (suffix.includes('@')) return f;
  const roles=suffix.replace(/`[^\n`]+`/g,'@');
  let fields;
  try { fields=rest.map(m=>JSON.parse(m[1])); } catch { return f; }
  const direct=/^[^@]*@(?: changes)? from @ (?:into|to) @/;
  const labeled=/^[^@]*@[:,] (?:the original (?:returns|produces|gives) @,? (?:while|and) the change(?:d version|d code)? (?:returns|produces|gives) @|which changes from @ to @)/;
  const implicit=roles.match(/^[^@]*\bwitness is (\d+): the original returns @, while the change returns @/);
  const reversed=roles.match(/^[^@]*\bencodes (\d+) as @ instead of @/);
  if (fields.length===2 && implicit) fields.unshift(Number(implicit[1]));
  else if (fields.length===2 && reversed) fields=[Number(reversed[1]),fields[1],fields[0]];
  else if (fields.length!==3) return f;
  else if (/^[^@]*returns @ instead of @ for @/.test(roles)) fields.reverse();
  else if (!direct.test(roles) && !labeled.test(roles)) return f;
  if (typeof fields[0]==='number' && args.length===2 && Array.isArray(args[0]))
    fields[0]=[args[0],fields[0]];
  const tuple=JSON.stringify([line,from,to,...fields]);
  if (plan.verify(tuple).status!=='verified') return f;
  return {...f,symptom:f.symptom.slice(0,rest[0].index)+'`'+tuple+'`'+
    f.symptom.slice(rest.at(-1).index+rest.at(-1)[0].length)};
}

export function replay() {
  const data=load('retain123-reports','d404e0efb60e05d10558ef72e3bd64d44958f3e3b2a2d204727765ccc15636a0');
  const native=load('verify124-replay','010892769aaa5aa50053ea6d5b589279f12c78901757122bf723bf92b3e8dc53');
  const original=load('retain123-native','af6a40131dc9e9733be848c044be534d749175b8378baa24e322d6bf16d40136');
  return native.map((observations,i)=>{
    assert.deepEqual(observations.rows.slice(0,original[i].rows.length),original[i].rows);
    const plan=buildInventory(i,observations,{...design,rejectCaught:true,
      rules:design.rules.map((r,j)=>r.concat(extra[j])),
      labels:[design.labels[0].concat('small ring'),design.labels[1]],
      valid:v=>i?Array.isArray(v)&&v.every(n=>Number.isInteger(n)&&n>=0&&n<=255):typeof v==='string'});
    const old=previous(i);
    const batches=data.runs.filter(r=>r.index===i).map(r=>parseReport(r.answer,{mode:'test'}).findings);
    const before=assess(old,batches.map(fs=>fs.map(canonical)));
    const after=assess(plan,batches.map(fs=>fs.map(f=>bind(plan,f))));
    batches.forEach((fs,k)=>{
      for (const span of evidenceScore(old,fs.map(canonical)).state.history[0]) {
        const claim=plan.verify(span);
        assert.equal(claim.status,'verified');
        assert.ok(after.summary.rounds[k].direct.classes.includes(claim.id));
      }
    });
    return {before,after};
  });
}
