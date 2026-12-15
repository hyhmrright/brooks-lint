import assert from 'node:assert/strict';
import { digest } from './codex-eval.mjs';
import { load } from './equivalence-panel.mjs';
import { projects, assisted, domain, oracle } from './poly114-design.mjs';
import { inventory } from './poly114-ledger.mjs';

export { projects };
export const extra=load('poly114-extra','dec43caa063abf7ea5faa5b58376b53a4e46148ebd4e76878f8d33e81dc97989');
const key=JSON.stringify;
const hash=x=>digest(key(x));
const extensions=[
  [
    ['boolean result type',53,'        return True','True','1',extra[1],[]],
    ['null rejection',49,'    if not isinstance(value, (int, float, str)):','not isinstance(value, (int, float, str))',
      'value is not None and not isinstance(value, (int, float, str))',extra[2],[]],
  ],
  [
    ['whole string',104,'    if _plain_int_re[base].fullmatch(value) is None:','fullmatch','match',extra[4][1],extra[4][0]],
    ['whole string',104,'    if _plain_int_re[base].fullmatch(value) is None:','fullmatch(value)','fullmatch(value.rstrip("\\n"))',extra[5][1],extra[5][0]],
  ],
  [
    ['copy identity',20,'    return [...array];','[...array]','index < -1 ? array : [...array]',extra[6].map(k=>[k,'same']),[]],
  ],
];

export function repeat(p) {
  const i=projects.indexOf(p);
  return assisted(p)+' Run a second independent pass over these additional probes [duty, line, before, after]: '+
    key(extensions[i].map(([label,line,,from,to])=>[label,line,from,to]))+
    '. For these probes ONLY, deliberately check type violations too. Use JSON number 1 for Python int 1, '+
    'string "TypeError" for a raised TypeError, and strings "copy" and "same" as outputs for the identity probe. '+
    'In particular check all existing failure cases, negative remainders and identity assertions before accepting any example. '+
    'Only put verified surviving proposals in Symptom. Keep failed attempts outside findings.';
}

export function expanded(i) {
  const base=inventory(i), inputs=domain(i);
  const scope=hash([base.scope,extensions[i]]);
  const labels=[...base.labels];
  const rows=extensions[i].map(([label,line,original,from,to,delta,failures])=>{
    if(!labels.includes(label)) labels.push(label);
    const d=labels.indexOf(label),changed=original.replace(from,to);
    const id=hash([scope,d,delta]), edit=hash([scope,line,changed]);
    const expected=k=>i===2?'copy':oracle(i,inputs[k]);
    return {id,edit,d,line,original,changed,expected,delta:new Map(delta),caught:!!failures.length};
  });
  const witnesses=base.witnesses.concat(rows.filter(r=>!r.caught).map(r=>{
    const [k,y]=r.delta.entries().next().value;
    return {id:r.id,edit:r.edit,d:r.d,example:[r.line,r.original,r.changed,inputs[k],r.expected(k),y]};
  }));
  function verify(span) {
    const first=base.verify(span);
    if(first.status!=='unknown') return first;
    const [line,from,to,args,y,z]=JSON.parse(span);
    const r=rows.find(r=>r.line===line&&r.original.includes(from)&&
      r.original.indexOf(from)===r.original.lastIndexOf(from)&&r.original.replace(from,()=>to)===r.changed);
    if(!r) return first;
    const k=inputs.findIndex(a=>key(a)===key(args));
    if(k===-1) return {status:'outside'};
    const original=r.expected(k), changed=r.delta.get(k)??original;
    const status=r.caught?'caught':key(y)!==key(original)?'wrong original':key(z)!==key(changed)?'wrong changed':
      !r.delta.has(k)?'unchanged':'verified';
    return {id:r.id,edit:r.edit,d:r.d,status,original,changed,rejected:status!=='verified'};
  }
  const plan={scope,labels,active:[...new Set(witnesses.map(w=>w.d))].sort(),witnesses,verify};
  for(const w of witnesses) assert.equal(verify(key(w.example)).id,w.id);
  return plan;
}
