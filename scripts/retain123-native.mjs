// Only reviewed substitutions on pinned source enter the Go toolchain.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { snapshot } from './test-upstream-blind.mjs';
import { projects, rules, domain, oracle } from './retain123-design.mjs';

function measure(i, project) {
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
  const cwd = mkdtempSync(join(tmpdir(),'retain123-'));
  function run(code) {
    const body = i ? ['package mysql','import ("bytes"; "testing"; "encoding/binary")',
      ...code.slice(500,503),...code.slice(578,631),...test.slice(19,55)] :
      ['package consistenthash','import ("testing"; "hash/crc32"; "sort"; "strconv")',
        ...code.slice(25),...test.slice(23,66)];
    body.splice(1,0,'import "encoding/json"');
    body.push(probe,`func TestProbe(t *testing.T) {
      data,err:=json.Marshal([]any{${calls.join(',')}})
      if err!=nil {t.Fatal(err)}
      t.Log("OUTPUT",string(data))
    }`);
    writeFileSync(join(cwd,'panel_test.go'),body.join('\n'));
    const r = spawnSync('go',['test','-count=1','-v','panel_test.go'],{cwd,encoding:'utf8',
      timeout:90000,env:{...process.env,GOWORK:'off',GOPROXY:'off',GOTOOLCHAIN:'local'}});
    const caught = r.status===1 && /^--- FAIL: Test(Hashing|LengthEncodedInteger) /m.test(r.stdout);
    assert.match(r.stdout,/^--- (PASS|FAIL): Test(Hashing|LengthEncodedInteger) /m);
    assert.ok((r.status===0||caught)&&r.stdout.includes('--- PASS: TestProbe '),r.stderr+r.stdout);
    const values = JSON.parse(r.stdout.match(/OUTPUT (.+)/)[1]);
    assert.equal(values.length,inputs.length);
    return {caught,values};
  }
  try {
    assert.deepEqual(run(src),{caught:false,values:expected});
    const rows = [];
    for (const [line,d,from,targets] of rules[i]) {
      const original = src[line-1];
      assert.equal(original.split(from).length,2);
      for (const to of targets) {
        const changed = original.replace(from,()=>to);
        const code = src.slice();
        code[line-1] = changed;
        const {caught,values} = run(code);
        const delta = values.flatMap((v,k)=>JSON.stringify(v)===JSON.stringify(expected[k])?[]:[[k,v]]);
        rows.push({line,d,original,changed,caught,delta,type:i?'bytes':'node'});
      }
    }
    return {rows};
  } finally { rmSync(cwd,{recursive:true,force:true}); }
}

console.log(JSON.stringify(projects.map((p,i)=>measure(i,p))));
