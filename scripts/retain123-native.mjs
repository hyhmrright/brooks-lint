import { pathToFileURL } from 'node:url';
import { measureGo } from './measure-go-panel.mjs';
import { snapshot } from './test-upstream-blind.mjs';
import { projects, rules, domain, oracle } from './retain123-design.mjs';

export function measure(i, project, edits=rules[i]) {
  const [src,test] = snapshot(process.argv[2],project).map(f=>f.content.split('\n'));
  const inputs = domain(i);
  const expected = inputs.map(a=>oracle(i,a));
  const probe = i ? `
func probe(p []byte,n uint64) []int {
  var result []int
  for _,v := range appendLengthEncodedInteger(p,n) {result = append(result,int(v))}
  return result
}` : `
func probe(nodes string,n int) string {
  ring := New(3,func(b []byte) uint32 { v,_ := strconv.Atoi(string(b)); return uint32(v) })
  for _,c := range nodes {ring.Add(string(c))}
  return ring.Get(strconv.Itoa(n))
}`;
  const calls = inputs.map(([s,n])=>`probe(${i?'[]byte{'+s+'}':JSON.stringify(s)},${n})`);
  const bodyFor = code => i ? ['package mysql','import ("bytes"; "testing"; "encoding/binary")',
      ...code.slice(500,503),...code.slice(578,631),...test.slice(19,55)] :
      ['package consistenthash','import ("testing"; "hash/crc32"; "sort"; "strconv")',
        ...code.slice(25),...test.slice(23,66)];
  return measureGo({src,inputs,expected,calls,probe,bodyFor,rules:edits,type:i?'bytes':'node',
    testName:i?'TestLengthEncodedInteger':'TestHashing'});
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(projects.map((p,i)=>measure(i,p))));
