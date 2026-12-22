import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { check } from '../skills/brooks-test/scripts/check-witness.mjs';

import { deliveryGate } from '../skills/brooks-test/scripts/deliver.mjs';
import { strictDelivery } from '../skills/brooks-test/scripts/confirm-delivery.mjs';
import { freezeReplay,prepareDelivery } from '../skills/brooks-test/scripts/joint-gate.mjs';

const [go,py,ts]=[
  {"ast":{"language":"go","params":["n"]},"first":12,"range":[-20,20],"controls":[[[-1],1],[[-255],255],[[0],0],[[5],5],[[-5],5],[[-98368972],98368972]],"source":"\tif n < 0 {\n\t\treturn -n\n\t}\n\treturn n"},
  {"ast":{"language":"python","params":["row","col","rows","cols"]},"first":30,"product":[[[]],{"range":[-1,5]},{"range":[-1,5]},{"range":[1,5]},{"range":[1,5]}],"controls":[[[0,0,5,5],true],[[-1,-1,5,5],false]],"source":"    return 0 <= row < rows and 0 <= col < cols"},
  {"ast":{"language":"typescript","params":["num1","num2"]},"first":15,"product":[[[]],{"range":[-10,10]},[-4,-3,-2,-1,1,2,3,4]],"controls":[[[1,1],true],[[6,3],true],[[101,1],true],[[5555,5],true],[[143,13],true],[[535,107],true],[[855144,999],true],[[100000,10],true],[[1,2],false],[[61,3],false],[[120,11],false],[[5556,5],false],[[10,9],false],[[75623,3],false],[[45213,11],false],[[784,24],false]],"source":"  return num1 % num2 === 0"}
];
test('integer AST preserves chain order, short circuits and signed remainders',()=>{
  assert.deepEqual(Object.keys(check(py).groups),['result.0.connector.0',...Array.from({length:4},(_,i)=>'result.0.comparison.'+i)]);
  assert.equal(check(ts).groups['result.0.comparison.0'][0][5],true);
  const data={...ts,source:'return num2 !== 0 && (num1 % num2 === 0)',controls:[[[7,0],false],[[6,2],true]]};
  // Relaxing the guard can expose an unsupported division. Refuse an invalid replay.
  assert.throws(()=>check(data));
  const renamed={...py,ast:{...py.ast,params:['i','j','n','m']},source:'return (0 <= i < n) and (0 <= j < m)'};
  assert.deepEqual(Object.keys(check(renamed).groups),Object.keys(check(py).groups));
  for(const source of ['return f(row)','return row < col < rows # tail','return col < cols or 1',
    'return col < cols\nraise ValueError','return row++ < col','return row >= 0 && col >= 0']) {
    assert.throws(()=>check({...py,source}),/unsupported/);
  }
  assert.throws(()=>check({...ts,source:'return num1 < num2 < 5'}));
  assert.throws(()=>check({...go,range:[1,3],controls:[[[1.5],1]]}));
});

test('prior tuple replay catches drift within a retained key and clears newly caught edits',()=>{
  const history=check(py).groups;
  const data={...py,history};
  assert.ok(check(data).retention.every(r=>r.status==='survives'));
  const extra=[...py.controls,[[-1,0,2,2],false]];
  assert.ok(check({...data,controls:extra}).retention.some(r=>r.status==='caught'));
  const first=Object.values(history)[0][0];
  first[5]=false;
  assert.equal(check(data).retention[0].status,'wrong output');
  first[2]='return False';
  assert.equal(check(data).retention[0].status,'unknown edit');
  assert.ok(check(data).issues.length);
  first[2]=check(py).groups[Object.keys(history)[0]][0][2];
  first[3]=[-99,0,2,2];
  assert.equal(check(data).retention[0].status,'outside domain');
});

test('joint mode binds literal Markdown to the same replay and refuses discovery alone',()=>{
  const {source,...config}=go;
  const input=JSON.stringify(config)+'\n'+source+'\n';
  const cli=suffix=>spawnSync(process.execPath,['skills/brooks-test/scripts/check-witness.mjs','--joint'],
    {input:input+suffix,encoding:'utf8'});
  assert.equal(cli('').status,2);
  const groups=Object.values(check(go).groups);
  const report='**Mode:** Test Quality Review\n**Scope:** absolute\n**Health Score:** '+
    (100-5*groups.length)+'/100\n## Findings\n### Warning\n'+groups.map(ts=>
    '**T5 Coverage Illusion — boundary (Warning)**\nSymptom: '+ts.map(t=>'\x60'+JSON.stringify(t)+'\x60').join(' ')+
    '\nSource: book\nConsequence: drift\nRemedy: test').join('\n')+'\n## Summary\nDone';
  const result=cli('---REPORT---\n'+report+'\n');
  assert.equal(result.status,0,result.stderr);
  const zh=report.replaceAll('boundary','边界').replaceAll('drift','结果偏移').replace('Done','已复核');
  assert.equal(cli('---REPORT---\n'+zh).status,0);
  assert.notEqual(cli('---REPORT---\n'+zh.replace('Symptom:', '症状：')).status,0);
  assert.notEqual(cli('---REPORT---\n'+zh.replace(/## Findings[\s\S]*## Summary/,'## Findings\n未发现问题。\n## Summary')).status,0);
  assert.equal(JSON.parse(result.stdout).sha256,createHash('sha256').update(report).digest('hex'));
  assert.equal(cli('---REPORT---\n'+report.replace(/\d+\/100/,'0/100')).status,1);
});

test('strict delivery retries only changed text with matching source groups and score',()=>{
  const config={first:981,source:'\treturn cmp == 1 || cmp == 0',
    ast:{language:'go',params:['cmp'],probes:'cases'},
    domain:[[-1],[0],[1]],controls:[[[0],true],[[1],true],[[-1],false]]};
  const lock=freezeReplay(config);
  const gate=strictDelivery(config,lock);
  const text=['**Mode:** Test Quality Review','**Scope:** decimal','**Health Score:** 100/100',
    '## Findings','No findings.','## Summary','All three results asserted.'].join('\n');
  const {sha256,score,groups}=prepareDelivery(config,lock)(text);
  const check={sha256,score,groups,issues:[]};
  assert.equal(gate(text,[check]).interactive,true);
  for (const marker of ['未发现问题。','未發現問題。']) {
    const zh=text.replace('No findings.',marker).replace('decimal','十进制');
    const verified=prepareDelivery(config,lock)(zh);
    assert.equal(verified.score,score);
    assert.notEqual(verified.sha256,sha256);
    assert.equal(gate(zh,[check]).interactive,false);
    assert.equal(verified.accepted,true);
    assert.equal(prepareDelivery(config,lock)(zh.replace(marker,marker+'?')).accepted,false);
  }
  const changed=text.replace('## Findings','\n## Findings');
  const result=gate(changed,[check]);
  assert.equal(result.markdown,changed);
  assert.equal(result.interactive,false);
  assert.equal(result.recovered,true);
  for (const checks of [[],[{...check,groups:{extra:[]}}],[{...check,score:95}],
    [{...check,issues:['bad']}],[{...check,sha256:'missing'}]]) {
    const rejected=gate(text,checks);
    assert.equal(rejected.accepted,false);
    assert.equal(rejected.markdown,undefined);
  }
  assert.equal(gate(text.replace('100/100','95/100'),[check]).markdown,undefined);
});

test('a second pass can distinguish a lost partition from a renamed group',()=>{
  const history=check(ts).groups;
  const prior='result.0.dividend.zero';
  const controls=[...ts.controls,[[0,1],true]];
  const replay=check({...ts,controls,history});
  assert.equal(replay.retention.find(r=>r.prior===prior).status,'caught');
  assert.ok(!Object.hasOwn(replay.groups,prior));
  const moved=check({...ts,history:{renamed:history[prior]}});
  assert.equal(moved.retention[0].status,'review grouping');
  assert.ok(moved.issues.length);
});

test('reject unsafe arithmetic beyond the first witness and preserve shared chain operands',()=>{
  const data={...ts,product:undefined,domain:[[1,2],[2,0]],controls:[[[4,2],true]]};
  assert.throws(()=>check(data),/zero/);
  const chain={...py,source:'return row < 2 < rows',controls:[[[1,0,3,1],true]]};
  const result=check(chain);
  assert.equal(result.excluded.length+Object.values(result.groups).flat().length,2);
});

test('block mode counts blank lines before the chosen body and rejects a shifted anchor',()=>{
  const {source,first,...config}=go;
  const prefix='// start\n'+'\n'.repeat(9)+'func Abs(n int) int {\n---BODY---\n';
  const run=data=>spawnSync(process.execPath,['skills/brooks-test/scripts/check-witness.mjs','--block'],
    {input:JSON.stringify(data)+'\n'+prefix+source,encoding:'utf8'});
  assert.deepEqual(JSON.parse(run(config).stdout).groups,check(go).groups);
  assert.equal(run({...config,first:first+1}).status,2);
});


test('TypeScript number fallback probes accept integer literals and ignore other axes',()=>{
  const c={first:1,ast:{params:['x','y'],language:'typescript',probes:'interval'},
    source:'if (0 > x) return 0;\nif (y > 10) return 1;\nreturn x;',
    domain:[[0,1],[1,1],[1,11]],controls:[[[1,1],1]]};
  assert.deepEqual(check(c).groups['paths:FF'],[[3,'return x;','return Math.max(x, 0 + 0.5);',[0,1],0,0.5]]);
});

test('delivery gate snapshots the independent inputs and never emits rejected Markdown',()=>{
  const values=[-2,-1.5,-1,-0.5,0.5,1,1.5,2,2.5,3];
  const go={
    first:185,source:'\t\treturn value > threshold',
    ast:{language:'go',params:['threshold','value'],types:['float','float']},
    domain:values.flatMap(x=>values.map(y=>[x,y])),
    controls:[[[2,2],false]]
  };
  const config=structuredClone(go);
  const filter=deliveryGate(config);
  const [example]=Object.values(check(config).groups)[0];
  const report='**Mode:** Test Quality Review\n**Scope:** scalar\n**Health Score:** 95/100\n'+
    '## Findings\n### Warning\n**T5 Coverage Illusion (Warning)**\nSymptom: `'+JSON.stringify(example)+
    '`\nSource: book\nConsequence: drift\nRemedy: test\n## Summary\nDone\n';
  config.controls=[];
  assert.equal(filter(report).markdown,report);
  assert.notEqual(filter(report).sha256,filter(report.trim()).sha256);
  for (const bad of [report.replace('95','90'),report.replace('185','186'),report.replace('Warning','Critical')]) {
    assert.equal(filter(bad).accepted,false);
    assert.equal(filter(bad).markdown,undefined);
  }
  const cli=draft=>spawnSync(process.execPath,['skills/brooks-test/scripts/deliver.mjs'],
    {input:JSON.stringify(go)+'\n'+draft,encoding:'utf8'});
  assert.equal(cli(report).stdout,report);
  assert.equal(cli('incomplete').stdout,'');
  assert.equal(cli('incomplete').status,1);
  assert.throws(()=>deliveryGate({...go,markdown:report}));
});

test('compact replay binds the requested map opening and every source to the checked draft',()=>{
  const opener='Only the listed controls were checked.';
  const config={...py,compact:{mapOpener:opener}};
  const groups=Object.values(check(py).groups);
  const citation='xUnit Test Patterns — Assertion Roulette';
  const text=['**Mode:** Test Quality Review','**Scope:** grid',
    '**Health Score:** '+(100-5*groups.length)+'/100','## Test Suite Map',opener,
    '## Findings','### Warning',...groups.flatMap(tuples=>[
      '**T5 Coverage Illusion — bounds (Warning)**','Symptom: '+tuples.map(t=>'\x60'+JSON.stringify(t)+'\x60').join(' '),
      'Source: '+citation,'Consequence: drift','Remedy: assert bounds']),
    '## Summary','Done'].join('\n');
  const lock=freezeReplay(config);
  const gate=prepareDelivery(config,lock);
  assert.equal(gate(text).markdown,text);
  const defect='**Production defect (unscored)** ceil.js:3, signed ceiling division. '+
    'At 2147483647 wrapping addition yields -1073741824 instead of 1073741824. '+
    'The count becomes negative. Assert the maximum after widening.';
  const annotated=text.replace(opener,opener+'\n'+defect);
  assert.equal(gate(annotated).markdown,annotated);
  assert.equal(gate(annotated.replace(/Score:\*\* (\d+)/,(_,n)=>'Score:** '+(n-5))).accepted,false);
  assert.throws(()=>prepareDelivery(py,lock),/configuration/);
  for (const bad of [text.replace(opener,'Other'),text+'\n'+opener,
    text.replace(citation,'Unknown — Bounds'),text.replace(citation,'Clean Code — ...'),
    text.replace('## Test Suite Map','## Other'),text.replace('## Findings','## Findings\nSource: '+citation)]) {
    const result=gate(bad);
    assert.equal(result.accepted,false);
    assert.equal(result.markdown,undefined);
  }
  assert.equal(check({...py,compact:{},markdown:text}).score,100-5*groups.length);
  assert.throws(()=>freezeReplay({...py,compact:{mapOpener:'a\nb'}}),/one nonblank/);
});

test('reviewed suite evidence blocks caught, conflicting and untested paths before delivery',()=>{
  const config={first:8,source:'return n > 0',ast:{language:'go',params:['n'],probes:'paths'},
    range:[-2,2],controls:[[[0],false]]};
  const site={repo:'a/b',revision:'abc',file:'compare.go',line:8,source:config.source};
  const initial=Object.values(check(config).groups).flat();
  const pass={...site,edited:'return n > 1',baselinePassed:true,suite:'passed'};
  const fail={...site,edited:'return n > 2',baselinePassed:true,suite:'assertion-failed',assertion:'TestTwo'};
  const suite={site,initial,evidence:[pass,fail]};
  assert.throws(()=>freezeReplay({...config,suite}),/suite screen/);
  const fixed={...config,controls:[...config.controls,[[2],true]],suite};
  const lock=freezeReplay(fixed);
  const gate=prepareDelivery(fixed,lock);
  const markdown=['**Mode:** Test Quality Review','**Scope:** compare','**Health Score:** 95/100',
    '## Findings','### Warning','**T5 Coverage Illusion — boundary (Warning)**',
    'Symptom: \x60[8,"> 0","> 1",[1],true,false]\x60','Source: How Google Tests Software — Change coverage',
    'Consequence: drift','Remedy: assert the first positive value','## Summary','Done'].join('\n');
  assert.equal(gate(markdown).markdown,markdown);
  for (const evidence of [[pass],[fail],[pass,fail,{...pass,suite:'timeout'}],
    [fail,{...pass,revision:'other'}],[pass,{...fail,assertion:''}]])
    assert.throws(()=>freezeReplay({...fixed,suite:{...suite,evidence}}),/suite screen/);
  assert.throws(()=>freezeReplay({...fixed,first:9}),/suite site/);
  assert.throws(()=>freezeReplay({...fixed,suite:{...suite,initial:[]}}),/initial/);
});
