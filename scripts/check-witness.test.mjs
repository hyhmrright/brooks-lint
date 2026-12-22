import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { check, replayCounts } from '../skills/brooks-test/scripts/check-witness.mjs';

const result=row=>check({rows:[row]}).results[0];
const min=limit=>['if',['>','$1',limit],'$0',['u32','$1']];
const ssh=k=>({
  id:'payload.limit',
  tuple:[142,'int64(limit)','int64(limit)-'+k,[32768,32767],32767,32768],
  before:min('$0'), after:min(['-','$0',k]),
  controls:[1000,50000,0,2**32,2**32+100].map(n=>[[32768,n],Math.min(n,32768)]),
});

test('SSH preserves equality after a one-unit shift and changes after two',()=>{
  assert.equal(result(ssh(1)).status,'unchanged');
  assert.deepEqual(result(ssh(1)).outputs,[32767,32767]);
  assert.equal(result(ssh(2)).status,'survives');
  assert.equal(result({...ssh(2),after:min(['+','$0',20000])}).status,'caught');
});

test('S2 restores caller arithmetic and evaluates shared expected values on both paths',()=>{
  const size=cut=>['if',['=','$0',0],0,
    [60,256,65536,cut].reduceRight((tail,n,i)=>['if',['<','$0',n],i+1,tail],5)];
  const caller=['+',['+','$0',['div',['+',['bits','$0'],7],7]],'$out'];
  const row={id:'size.last-transition',before:size(2**24),after:size(2**24+1),
    tuple:[143,'1<<24','(1<<24)+1',[2**24],5,4],
    controls:[[[0],1,caller],[[2**24],['+',16777220,'$out'],caller],[[4294967285],4294967295,caller]]};
  assert.equal(result(row).status,'survives');
  assert.deepEqual(result(row).checks[1],[[16777225,16777225],[16777224,16777224]]);
  // The last band has an independently tested point but its endpoint still escapes.
  const endpoint={...row,id:'size.final-value',
    tuple:[146,'return 5','return 5 - int64(n/4294967295)',[4294967295],5,4],
    after:['-',row.before,['div','$0',4294967295]]};
  assert.equal(result(endpoint).status,'survives');
  assert.equal(check({rows:[row,endpoint],previous:[endpoint.id]}).lost.length,0);
  assert.deepEqual(check({rows:[row],previous:[endpoint.id]}).lost,[endpoint.id]);
  row.controls[0][2]='$out';
  assert.equal(result(row).status,'baseline mismatch');
});

test('Hono rejects a false witness even with correct predictions for the changed path',()=>{
  const row={id:'path.empty',tuple:[9,"path.split('/')","path.split(/(?<=\\w)\\/+/)",['hello//world'],
    ['hello','','world'],['hello','world']],
    before:['dropLeadingEmpty',['split','$0','/']],after:['dropLeadingEmpty',['afterWord','$0']],
    controls:[[['/'],['literal',['']]],[['/hello'],['literal',['hello']]]]};
  assert.equal(result(row).status,'caught');
  assert.deepEqual(result(row).checks.map(c=>c[1][0]),[['/'],['/hello']]);
  row.after=['dropLeadingEmpty',['slashes','$0']];
  row.tuple[2]="path.split(/\\/+/)";
  assert.equal(result(row).status,'survives');
});

test('group by behavior, retain examples, flag lost keys, stale predictions and duplicate charges',()=>{
  const rows=[ssh(2),ssh(3)];
  const finding={id:rows[0].id,severity:'warning',tuples:rows.map(r=>r.tuple)};
  const data={rows,previous:[finding.id],report:[finding],score:95};
  assert.equal(check(data).score,95);
  assert.equal(check({...data,preset:'strict',score:92}).score,92);
  assert.equal(check({...data,rows:[rows[1]],report:[{...finding,tuples:[rows[1].tuple]}]}).score,95);
  for (const changes of [{score:90},{report:[]},{report:[finding,finding],score:90},
    {previous:['payload.overflow']},{report:[{...finding,tuples:[ssh(1).tuple]}]},
    {rows:[ssh(1),...rows]}]) assert.equal(check({...data,...changes}).score,undefined);
  assert.deepEqual(check({...data,previous:['other']}).lost,['other']);
  assert.deepEqual(check({rows:[ssh(2),{...ssh(2),id:'other'}]}).issues,[[1,'shared edit needs independent evidence']]);
  rows[0].tuple[5]=32769;
  assert.equal(result(rows[0]).status,'wrong output');
});

test('documented stdin interface and unsupported expressions fail closed',()=>{
  const doc=readFileSync('skills/brooks-test/witness.md','utf8');
  const example=JSON.parse(doc.split('```json')[2].split('```')[0]);
  const run=data=>spawnSync(process.execPath,['skills/brooks-test/scripts/check-witness.mjs'],
    {input:JSON.stringify(data),encoding:'utf8'});
  assert.equal(JSON.parse(run(example).stdout).score,95);
  assert.equal(run({rows:[ssh(1)]}).status,1);
  for(const after of [['constructor',1],['div',1,0],['+',Number.MAX_SAFE_INTEGER,1],'$9'])
    assert.equal(run({rows:[{...ssh(2),after}]}).status,2);
  assert.throws(()=>check({rows:[{...ssh(2),controls:[]}]}));
});

test('reject score-only replay and verify casts before branch selection',()=>{
  assert.throws(()=>check({rows:[],report:[{severity:'warning'}],score:95}),/empty replay/);
  const row={...ssh(2),after:min(['i32','$0']),
    tuple:[142,'int64(limit)','int64(int32(limit))',[4294967295,0],0,4294967295]};
  assert.equal(result(row).status,'survives');
  assert.equal(result({...row,after:min(['u16','$0'])}).status,'unchanged');
});

test('stride checks start position against the scoped assertion',()=>{
  const row={id:'start',tuple:[360,'0','n % 2',[3,'ABCDE'],['A','D'],['B','E']],
    before:['stride','$1',0,['length','$1'],'$0'],
    after:['stride','$1',['mod','$0',2],['length','$1'],'$0'],
    controls:[[[2,'ABCDE'],['literal',['A','C','E']]]]};
  assert.equal(result(row).status,'survives');
  row.after[2]=1;
  assert.equal(result(row).status,'caught');
});

test('numbered source and literal report spans catch Hono line drift and hidden prefixes',()=>{
  const row={id:'path.empty',tuple:[9,"path.split('/')","path.split(/\\/+/)",['hello//world'],
    ['hello','','world'],['hello','world']],
    before:['dropLeadingEmpty',['split','$0','/']],after:['dropLeadingEmpty',['slashes','$0']],
    controls:[[['/'],['literal',['']]],[['/hello'],['literal',['hello']]]]};
  const span=JSON.stringify(row.tuple);
  const data={rows:[row],lines:{8:'export const splitPath = (path: string): string[] => {',
    9:"  const paths = path.split('/')"},report:[{id:row.id,severity:'warning',tuples:[span]}],score:95};
  assert.equal(check(data).score,95);
  data.report[0].tuples=['\u200b'+span];
  assert.throws(()=>check(data),/hidden prefixes/);
  row.tuple[0]=8;
  data.report[0].tuples=[JSON.stringify(row.tuple)];
  assert.deepEqual(check(data).issues,[[0,'missing or ambiguous source anchor']]);
  data.lines[8]=data.lines[9]+data.lines[9];
  assert.equal(check(data).score,undefined);
});

test('whole cap derives width checks and rejects unchanged threshold without losing the duty',()=>{
  const doc=readFileSync('skills/brooks-test/witness.md','utf8');
  const data=JSON.parse(doc.split('```json')[1].split('```')[0]);
  data.domain.push([65536,1]);
  const {groups,excluded}=check(data);
  assert.equal(groups['capSize.threshold'].length,2);
  assert.equal(excluded[0].edit[2],'int64(a)-1');
  assert.equal(groups['capSize.comparisonWidth'][0][5],65536);
  assert.equal(groups['capSize.capped'][0][5],0);
  assert.equal(groups['capSize.uncapped'][0][5],0);
  assert.throws(()=>check({...data,source:data.source.replace(' > ',' >= ')}),/unsupported/);
  assert.throws(()=>check({...data,controls:[[[4,0],1]]}),/baseline mismatch/);
  assert.throws(()=>check({...data,domain:[[2**32,2]]}),/unsupported/);
});

test('schedule probes both sides, masked expectations and independently tested final band',()=>{
  const data={first:20,source:`func size(k int64) int64 {
    if k == 0 {
      return 0
    }
    switch {
    case k < 1<<4:
      return 1
    default:
      return 2
    }
  }`,domain:[[0],[1],[15],[16],[31]],controls:[[[0],0],[[16],'$out'],[[30],2]]};
  const {groups,excluded}=check(data);
  const caller=['+',['+','$0',['div',['+',['bits','$0'],7],7]],'$out'];
  const indirect={...data,caller,controls:[[[0],1],[[16],['+',17,'$out']],[[30],33]]};
  const replay=check(indirect);
  assert.deepEqual(replay.baseline[0],{args:[0],helper:0,actual:1,expected:1});
  assert.deepEqual(replay.groups,groups);
  assert.throws(()=>check({...indirect,caller:['+','$0','$out']}),/baseline mismatch/);
  assert.throws(()=>check({...indirect,controls:[[[0],1,caller]]}),/common or individual/);
  assert.equal(groups['size.cut.16'].length,2);
  assert.deepEqual(groups['size.value.16'],[[28,'return 2','return 2 - k/31',[31],2,1]]);
  assert.equal(excluded[0].status,'caught');
  const changed=check({...data,previous:Object.keys(groups),controls:[...data.controls,[[31],2]]});
  assert.deepEqual(changed.lost,['size.value.16']);
  assert.ok(changed.issues.length);
});

test('path source, rendered tuple, severity, grouping and total must agree',()=>{
  const data={first:8,source:`export const tokens = (text: string): string[] => {
    const xs = text.split('/')
    if (xs[0] === '') {
      xs.shift()
    }
    return xs
  }`,domain:['','a','a//b','/a/b','a/'].map(x=>[x]),
    controls:[[['/'],['literal',['']]],[['/a'],['literal',['a']]]]};
  const groups=check(data).groups;
  assert.equal(Object.keys(groups).length,5);
  assert.deepEqual(groups['tokens.repeat'][0].slice(4),[['a','','b'],['a','b']]);
  const findings=Object.entries(groups).map(([id,tuples])=>
    '**T5 Coverage Illusion — '+id+' (Warning)**\nSymptom: `'+JSON.stringify(tuples[0])+
    '`\nSource: book\nConsequence: missed regression\nRemedy: check it').join('\n\n');
  const markdown='**Mode:** Test Quality Review\n**Scope:** path tests\n**Health Score:** 75/100\n## Findings\n### 🟡 Warning\n'+findings+'\n## Summary\nDone';
  assert.equal(check({...data,markdown}).score,75);
  const replaceTier=heading=>check({...data,markdown:markdown.replace('### 🟡 Warning',heading)});
  assert.equal(replaceTier('### Warning').score,75);
  assert.throws(()=>replaceTier(''),/expected ### Warning before/);
  assert.throws(()=>replaceTier('### Suggestions'),/use ### Critical, ### Warning or ### Suggestion/);
  for (const bad of [markdown.replace('Scope','Missing'),markdown.replace('[9,','[8,'),markdown.replace('[9,','\u200b[9,'),
      markdown.replace('(Warning)','(Critical)'),markdown.replace('Remedy:','Fix:')]) {
    assert.throws(()=>check({...data,markdown:bad}));
  }
  assert.equal(check({...data,markdown:markdown.replace('75/','80/')}).score,undefined);
  assert.throws(()=>check({...data,markdown:markdown.replace(findings,findings+'\n'+findings)}),/duplicate rendered/);
});

test('compact counts distinguish repeated inputs, edits and replay groups',()=>{
  const one=ssh(2);
  const second={...one,tuple:[...one.tuple.slice(0,3),[32769,32768],32768,32769]};
  const another={...one,tuple:[143,...one.tuple.slice(1)]};
  const replay=check({rows:[one,second,another]});
  assert.deepEqual(replay.issues,[]);
  assert.deepEqual(replayCounts(replay.groups),{tuples:3,edits:2,groups:1});
  assert.deepEqual(replayCounts(check({rows:[ssh(1)]}).groups),{tuples:0,edits:0,groups:0});
  const failed=check({rows:[{...one,controls:[[[32768,1000],999]]}]});
  assert.deepEqual(failed.issues,[[0,'baseline mismatch']]);
  assert.equal(replayCounts(failed.groups).edits,0);
});
