import { parseReport } from './report-parse.mjs';

// Triage for the next catalog. This does not modify frozen scores or execute proposals.
export function reviewQueue(plan,reports) {
  const queue=new Map();
  reports.forEach((report,round)=>{
    const {findings}=parseReport(report,{mode:'test'});
    findings.forEach((f,index)=>{
      if(f.riskCode!=='T5') return;
      const spans=[...f.symptom.matchAll(/`([^\n`]+)`/g)].map(m=>m[1]).filter(s=>/^\s*\[/.test(s));
      function add(reason,edit,example) {
        const key=JSON.stringify([reason,edit]);
        if(!queue.has(key)) queue.set(key,{reason,edit,occurrences:[]});
        queue.get(key).occurrences.push({round:round+1,finding:index+1,example});
      }
      if(!spans.length||f.severity==='critical') add(!spans.length?'missing':'critical',null,f.symptom);
      for(const span of spans) {
        const result=plan.verify(span);
        if(result.status==='verified'||result.rejected) continue;
        if(result.status==='invalid') add(result.status,null,span);
        else {
          const tuple=JSON.parse(span);
          add(result.status,tuple.slice(0,3),tuple.slice(3));
        }
      }
    });
  });
  return [...queue.values()];
}
