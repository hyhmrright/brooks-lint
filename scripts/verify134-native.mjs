// Run only the pinned snippets and reviewed edits. No report text is executable.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { snapshot } from './test-upstream-blind.mjs';
import { projects,domain,oracle,rules } from './verify134-design.mjs';

function measure(p,i) {
  const [source]=snapshot(process.argv[2],p);
  const lines=source.content.split('\n'), inputs=domain(i);
  const expected=inputs.map(a=>oracle(i,a));
  const run=code=>{
    const calls=JSON.stringify(inputs);
    if(i===0) {
      const python=['import itertools,json',...code.slice(353,360),
        'print(json.dumps([list(take_nth(n,s)) for n,s in '+calls+']))'];
      return JSON.parse(execFileSync('python3',['-I','-c',python.join('\n')]));
    }
    const ts=[...code.slice(69,85),'console.log(JSON.stringify('+calls+'.map(a=>maxLengthFromMinLength(...a))))'];
    return JSON.parse(execFileSync(process.execPath,['--input-type=module-typescript','-e',ts.join('\n')]));
  };
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const caught=out=>i ? out.some((y,k)=> (k%5 && y<out[k-1]) || (k>=5 && y<out[k-5])) :
    !same(out[6],['A','C','E']);
  const baseline=run(lines);
  assert.deepEqual(baseline,expected);
  assert.equal(caught(baseline),false);
  const rows=[];
  for(const [d,[line,from,variants]] of rules[i].entries()) {
    const original=lines[line-1];
    assert.equal(original.split(from).length,2);
    for(const to of variants) {
      const changed=original.replace(from,()=>to);
      const out=run(lines.with(line-1,changed));
      const delta=out.flatMap((y,k)=>same(y,expected[k])?[]:[[k,y]]);
      rows.push({line,original,changed,d,type:i?'integer':'array',caught:caught(out),delta});
    }
  }
  return {rows};
}
console.log(JSON.stringify(projects.map(measure)));
