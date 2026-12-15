import { execFileSync } from 'node:child_process';
import { load } from './equivalence-panel.mjs';
import assert from 'node:assert/strict';
import { snapshot } from './test-upstream-blind.mjs';
import { measureGo } from './measure-go-panel.mjs';
import { projects,domain,oracle } from './verify125-design.mjs';

const neighbors=process.argv[3]==='--neighbors';
const base=neighbors && load('verify125-native','afa11018268b0a5f9af2e0af8f6d931fe63424426cfd7dec2cee2dfc076464a5');
function measure(project,i) {
  const [src,test,extra]=snapshot(process.argv[2],project).map(f=>f.content.split('\n'));
  const [start,end]=[[78,108],[83,88],[12,45]][i];
  const unit=['package panel',...Array(start-2).fill(''),...src.slice(start-1,end)].join('\n');
  const generated=JSON.parse(execFileSync('go',['run','scripts/go-panel/generate.go',project.entry,...(neighbors?['neighbors']:[])],
    {input:unit,env:{...process.env,GOWORK:'off',GOPROXY:'off',GOTOOLCHAIN:'local'}}));
  const rules=[];
  for (const {Line:l,From:from,To:to} of generated) {
    // Keep the reviewed panic guards weakening-only. The upstream test must
    // finish so the separate probe runs even for a caught substitution.
    if (i===2 && !(l===30 || (l===33 && (to==='false'||(neighbors&&from==='n'))) || l===44)) continue;
    if (neighbors) {
      if (base[i].rows.some(r=>r.line===l && r.changed===src[l-1].replace(from,to))) continue;
    }
    const d=[l<=81?0:l<=103?1:2,0,l===30?0:l===33?1:2][i];
    assert.equal(src[l-1].split(from).length,2);
    rules.push([l,d,from,[to]]);
  }
  const inputs=domain(i);
  const calls=inputs.map(a=>(i===2?'probe':project.entry)+'('+a.join(',')+')');
  const bodyFor=code=>{
    const body=['package panel','import "testing"',...code.slice(start-1,end)];
    if (!i) return [...body,'const (',extra[71],extra[77],')',...test.slice(54,61)];
    if (i===1) return [...body,'type BloomFilter struct {m,k uint; b any}',
      ...src.slice(91,94).map(s=>s.replace('bitset.New(m)','nil')),...test.slice(130,139)];
    body.splice(1,0,'import ("math/big"; "unsafe")');
    return [...body,...test.slice(34,101)];
  };
  const probe=i===2?`func probe(n,k int)(out any) {
    defer func(){if recover()!=nil {out="panic"}}()
    return Binomial(n,k)
  }`:'';
  return measureGo({src,inputs,expected:inputs.map(a=>oracle(i,a)),calls,probe,bodyFor,rules,
    type:'integer',testName:['TestMaxEncodedLenOfMaxBlockSize','TestNewWithLowNumbers','TestBinomial'][i]});
}
console.log(JSON.stringify(projects.map(measure)));
