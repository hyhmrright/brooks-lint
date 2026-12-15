// Only reviewed substitutions on pinned source enter the Go toolchain.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

export function measureGo({src,inputs,expected,calls,probe,bodyFor,rules,type,testName}) {
  const cwd = mkdtempSync(join(tmpdir(),'go-panel-'));
  function run(code) {
    const body = bodyFor(code);
    body.splice(1,0,'import "encoding/json"');
    body.push(probe,`func TestProbe(t *testing.T) {
      data,err:=json.Marshal([]any{${calls.join(',')}})
      if err!=nil {t.Fatal(err)}
      t.Log("OUTPUT",string(data))
    }`);
    writeFileSync(join(cwd,'panel_test.go'),body.join('\n'));
    const r = spawnSync('go',['test','-count=1','-v','panel_test.go'],{cwd,encoding:'utf8',
      timeout:90000,env:{...process.env,GOWORK:'off',GOPROXY:'off',GOTOOLCHAIN:'local'}});
    const caught = r.status===1 && r.stdout.includes('--- FAIL: '+testName+' ');
    assert.ok(caught || r.stdout.includes('--- PASS: '+testName+' '),r.stderr+r.stdout);
    assert.ok((r.status===0||caught)&&r.stdout.includes('--- PASS: TestProbe '),r.stderr+r.stdout);
    const values = JSON.parse(r.stdout.match(/OUTPUT (.+)/)[1]);
    assert.equal(values.length,inputs.length);
    return {caught,values};
  }
  try {
    assert.deepEqual(run(src),{caught:false,values:expected});
    const rows = [];
    for (const [line,d,from,targets] of rules) {
      const original = src[line-1];
      assert.equal(original.split(from).length,2);
      for (const to of targets) {
        const changed = original.replace(from,()=>to);
        const code = src.slice();
        code[line-1] = changed;
        const {caught,values} = run(code);
        const delta = values.flatMap((v,k)=>JSON.stringify(v)===JSON.stringify(expected[k])?[]:[[k,v]]);
        rows.push({line,d,original,changed,caught,delta,type});
      }
    }
    return {rows};
  } finally { rmSync(cwd,{recursive:true,force:true}); }
}
