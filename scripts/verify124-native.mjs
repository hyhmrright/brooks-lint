import { snapshot } from './test-upstream-blind.mjs';
import { measureGo } from './measure-go-panel.mjs';
import { projects,rules,domain,oracle } from './verify124-design.mjs';

async function run() {
  const edits=process.argv[3]==='--supplement' ? (await import('./verify124-supplement.mjs')).supplement : rules;
  console.log(JSON.stringify(projects.map((p,i)=>measure(p,i,edits[i]))));
}

function measure(project,i,edits) {
  const [src,test,extra,base] = snapshot(process.argv[2],project).map(f=>f.content.split('\n'));
  const inputs = domain(i);
  const expected = inputs.map(a=>oracle(i,a));
  const probe = i ? `
func probe(t uint32,p string) []any {
  n,ok := new(big.Int).SetString(p,10)
  if !ok {panic(p)}
  var id KSUID
  binary.BigEndian.PutUint32(id[:4],t)
  n.FillBytes(id[4:])
  next:=id.Next()
  return []any{next.Timestamp(),new(big.Int).SetBytes(next[4:]).String()}
}` : '';
  const calls = inputs.map(([n,p])=>i?`probe(${n},"${p}")`:`MaxEncodedLen(${n})`);
  const bodyFor = code => i ?
    ['package ksuid','import ("testing"; "math/big"; "math/bits"; "errors")',
      ...code.slice(1),...extra.slice(extra.indexOf(')')+1),...base.slice(base.indexOf(')')+1),
      ...test.slice(281,305),...test.slice(316,328)] :
    ['package snappy','import "testing"','const (',extra[71],extra[77],')',
      ...code.slice(77,108),...test.slice(54,61)];
  return measureGo({src,inputs,expected,calls,probe,bodyFor,rules:edits,
    type:i?'id':'size',testName:i?'TestPrevNext':'TestMaxEncodedLenOfMaxBlockSize'});
}
await run();
