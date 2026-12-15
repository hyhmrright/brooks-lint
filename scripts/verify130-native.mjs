// Run only the pinned snippets and reviewed edits. No report text is executable.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { snapshot } from './test-upstream-blind.mjs';
import { projects,domain,oracle,rules } from './verify130-design.mjs';

function measure(p,i) {
  const [source]=snapshot(process.argv[2],p);
  const lines=source.content.split('\n'), inputs=domain(i);
  const expected=inputs.map(a=>oracle(i,a));
  const run=code=>{
    const calls=JSON.stringify(inputs);
    if(i===0) {
      const python=['from operator import index as _index','import json',...code.slice(168,178),
        'out = [_clamp_ambiguous_width(n) for n, in '+calls+']',
        // For circled one the caller returns two only when the helper returns two.
        'print(json.dumps([out, [2 if v == 2 else 1 for v in out]]))'];
      return JSON.parse(execFileSync('python3',['-I','-c',python.join('\n')]));
    }
    const ts=[...code.slice(7,14),'console.log(JSON.stringify('+calls+'.map(([p])=>splitPath(p))))'];
    const out=JSON.parse(execFileSync(process.execPath,['--input-type=module-typescript','-e',ts.join('\n')]));
    return [out,out];
  };
  const checks=i?[[1,['']],[2,['hello']]]:[[1,1],[2,1],[5,2],[7,2]];
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const caught=actual=>checks.some(([k,y])=>!same(actual[k],y));
  const [baseline,observed]=run(lines);
  assert.deepEqual(baseline,expected);
  assert.equal(caught(observed),false);
  const rows=[];
  for(const [line,from,variants] of rules[i]) {
    const original=lines[line-1];
    assert.equal(original.split(from).length,2);
    for(const to of variants) {
      const changed=original.replace(from,()=>to);
      const [out,actual]=run(lines.with(line-1,changed));
      const delta=out.flatMap((y,k)=>same(y,expected[k])?[]:[[k,y]]);
      rows.push({line,original,changed,d:0,type:i?'array':'integer',caught:caught(actual),delta});
    }
  }
  return {rows};
}
console.log(JSON.stringify(projects.map(measure)));
