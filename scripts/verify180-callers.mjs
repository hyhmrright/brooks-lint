// Opt-in post-hoc replay. Executes pinned upstream Go code.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { panel, screen } from './verify179-panel.mjs';
import { mutations } from './verify174-suite.mjs';

const fixed = JSON.parse(readFileSync(new URL('../evals/codex/verify179-remedies.json', import.meta.url)));
const helper = `package internal
import "testing"
func TestForward(t *testing.T) {
 assertEquality(t,nil,false,"[0]","[1]")
 assertEquality(t,nil,false,"[0]","[-1]")
}
func TestNested(t *testing.T) { assertEquality(t,nil,false,"[[0]]","[[1]]") }
func TestReverse(t *testing.T) { assertEquality(t,nil,false,"[[1]]","[[0]]") }
func TestSelf(t *testing.T) { assertEquality(t,nil,true,"[0]","[0]") }
`;
const expected = [[], ['Forward','Nested'], ['Forward','Reverse'], ['Self'], ['Forward','Nested'], ['Reverse']];
const root = resolve(process.argv[2]);
const temp = mkdtempSync(join(tmpdir(),'caller-'));
try {
  for (const [i,p] of panel('retry173').entries()) {
    const cwd = join(root,basename(p.repo));
    function run(cmd,args,status=0) {
      const r = spawnSync(cmd,args,{cwd,encoding:'utf8',env:{...process.env,GOWORK:'off',GOPROXY:'off',GOTOOLCHAIN:'local',GOFLAGS:''}});
      assert.equal(r.status,status,r.stderr+r.stdout);
      return r.stdout.trim();
    }
    assert.equal(run('git',['rev-parse','HEAD']),p.commit);
    assert.equal(run('git',['status','--porcelain']),'');
    const file = join(cwd,Object.keys(p.files)[0]);
    const lines = readFileSync(file,'utf8').split('\n');
    assert.equal(lines[p.config.first-1],p.config.source);
    const client = join(temp,'main.go');
    writeFileSync(client,i ? fixed.client : helper);
    for (const [j,line] of [null,...mutations(p)].entries()) {
      assert.equal(line,screen.tests[i][j].line);
      const Replace = {};
      if (j) {
        lines[p.config.first-1] = line;
        Replace[file] = join(temp,'source.go');
        writeFileSync(Replace[file],lines.join('\n'));
      }
      const overlay = join(temp,'overlay.json');
      const flag = '-overlay='+overlay;
      writeFileSync(overlay,JSON.stringify({Replace}));
      const sibling = i ? 'TestOperator' : 'Test_In';
      const pkg = i ? '.' : './internal';
      if (!j || j === (i ? 4 : 3)) {
        const out = run('go',['test',flag,'-count=1','-run','^'+sibling+'$',pkg],j ? 1 : 0);
        if (j) {
          assert.ok(out.includes('--- FAIL: '+sibling+' '));
          assert.match(out,i ? /tagexpr_test.go:543: .*got: false, expect: true/ : /parser_test.go:1292:[\s\S]*expected: true\s+actual\s+: false/);
        } else assert.match(out,/^ok\s/m);
        console.log(sibling,j,j ? 'refuted' : 'passed');
      }
      if (i) {
        const rows = run('go',['run',flag,client]).split('\n');
        assert.deepEqual(rows,fixed.outputs[j]);
        console.log('fixed',j,rows.filter((row,k)=>row!==fixed.outputs[0][k]));
      } else {
        Replace[join(cwd,'internal','verify180_test.go')] = client;
        writeFileSync(overlay,JSON.stringify({Replace}));
        const out = run('go',['test',flag,'-count=1','-v','-run','^Test(Forward|Nested|Reverse|Self)$',pkg],j ? 1 : 0);
        assert.deepEqual([...out.matchAll(/^=== RUN\s+Test(\w+)/gm)].map(m=>m[1]).sort(),['Forward','Nested','Reverse','Self']);
        const failed = [...out.matchAll(/^--- FAIL: Test(\w+)/gm)].map(m=>m[1]).sort();
        assert.deepEqual(failed,expected[j]);
        console.log('helper',j,failed);
      }
    }
  }
} finally {
  rmSync(temp,{recursive:true,force:true});
}
