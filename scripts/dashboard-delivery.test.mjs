import test from 'node:test';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {finalizeDashboard,verifyDashboard} from '../skills/brooks-health/scripts/score-dashboard.mjs';
import {verifyDelivery,assembleDelivery} from '../skills/brooks-health/scripts/deliver-dashboard.mjs';
const ledger=()=>({strictness:'balanced',hasDiff:true,dimensions:Object.fromEntries(['pr','architecture','debt','test'].map(k=>[k,{status:'assessed',findings:[]}]))});
function fixture(){const l=ledger(),r=finalizeDashboard(l,'<!-- BROOKS_HEALTH_SCORE -->\n# Report\n\n中文 "quoted" \\ path\nNo findings in supplied scope.\n');return {l,r,c:verifyDashboard(l,r)};}
test('delivery accepts exact artifact and rejects lost terminal LF, added prose and stale content',()=>{const {l,r,c}=fixture();assert.equal(verifyDelivery(l,r,c,r).valid,true);for(const d of [r.trimEnd(),r+'extra',r.replace('中文','different')]) assert.throws(()=>verifyDelivery(l,r,c,d));});
test('receipt binds valid ledger and report, not only a valid-looking score',()=>{const {l,r,c}=fixture();for(const bad of [null,{...c,valid:false},{...c,ledgerSha256:'0'.repeat(64)},{...c,reportSha256:'0'.repeat(64)}])assert.throws(()=>verifyDelivery(l,r,bad,r));const l2={...l,strictness:'strict'},r2=finalizeDashboard(l2,'<!-- BROOKS_HEALTH_SCORE -->\nOther valid report');assert.throws(()=>verifyDelivery(l2,r2,c,r2));const r3=finalizeDashboard(l,'<!-- BROOKS_HEALTH_SCORE -->\nA revised valid report');assert.throws(()=>verifyDelivery(l,r3,c,r3));});
test('assembly round-trips Unicode, escapes and newline without overriding the report',()=>{const {l,r,c}=fixture();const x=JSON.parse(assembleDelivery(l,r,c,{status:'protected',replacements:{}}));assert.equal(x.report,r);assert.deepEqual(x.replacements,{});for(const fields of [null,[],{report:'override'}])assert.throws(()=>assembleDelivery(l,r,c,fields));});
test('CLI assembles fresh file, checks actual bytes and never overwrites an existing artifact',t=>{const dir=mkdtempSync(join(tmpdir(),'delivery-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));const {l,r,c}=fixture();for(const [n,v] of [['ledger',JSON.stringify(l)],['report',r],['receipt',JSON.stringify(c)],['fields','{"status":"protected"}']])writeFileSync(join(dir,n),v);const tool='skills/brooks-health/scripts/deliver-dashboard.mjs';const run=(...args)=>spawnSync(process.execPath,[tool,...args],{encoding:'utf8'});const args=['assemble',...['ledger','report','receipt','fields','output'].map(n=>join(dir,n))];assert.equal(run(...args).status,0);const original=readFileSync(join(dir,'output'),'utf8');assert.equal(JSON.parse(original).report,r);assert.equal(run(...args).status,1);assert.equal(readFileSync(join(dir,'output'),'utf8'),original);writeFileSync(join(dir,'delivered'),r);assert.equal(run('check',...['ledger','report','receipt','delivered'].map(n=>join(dir,n))).status,0);writeFileSync(join(dir,'delivered'),r.trimEnd());assert.equal(run('check',...['ledger','report','receipt','delivered'].map(n=>join(dir,n))).status,1);});

test('all eight retained strict failures differ only by terminal LF; checked assembly preserves it',t=>{
 const dir=mkdtempSync(join(tmpdir(),'delivery-history-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const records=JSON.parse(readFileSync('scripts/fixtures/health-regressions/delivery-records.json','utf8'));
 for(const {ordinal,answer,call} of records){assert.equal(call.result.finalReport,answer+'\n',String(ordinal));const l=call.arguments.dashboards[0].ledger,r=call.result.reports[0].report,c=call.result.reports[0].receipt;assert.equal(r,call.result.finalReport);
   const hash = text => createHash('sha256').update(text).digest('hex');
   assert.equal(c.ledgerSha256, hash(JSON.stringify(l)));
   assert.equal(c.reportSha256, hash(r));
   const finding = l.dimensions.test.findings?.find(f => f.risk === 'T5');
   if (finding) {
     assert.throws(() => verifyDashboard(l,r), /passingTest/);
     // Replay the archived score with the evidence now required for fresh ledgers.
     finding.passingTest = 'existing.test.mjs checks the exported name';
     finding.survivingEdit = ordinal === 296 ? 'omit secret' : 'include secret';
   }
   const receipt = finding ? verifyDashboard(l,r) : c;
   assert.throws(()=>verifyDelivery(l,r,receipt,answer));
   assert.equal(JSON.parse(assembleDelivery(l,r,receipt,{})).report,r);
 }
});

test('inline dashboard preserves bytes and rejects a second score', () => {
  const l = {...ledger(),openProductionDefect:true};
  const draft = '# Report\n<!-- BROOKS_HEALTH_SCORE -->\n范围\n';
  const run = input => spawnSync(process.execPath,
    ['skills/brooks-health/scripts/deliver-dashboard.mjs','inline'],
    {encoding:'utf8',input:JSON.stringify(l)+'\n'+input});
  const result = run(draft);
  assert.equal(result.status,0,result.stderr);
  const {report,receipt} = JSON.parse(result.stdout);
  assert.equal(report,finalizeDashboard(l,draft));
  assert.equal(verifyDelivery(l,report,receipt,report).valid,true);
  assert.match(report,/Open production defect/);
  for (const invalid of [draft+'**Composite Score:** 1/100','missing placeholder']) {
    const rejected = run(invalid);
    assert.equal(rejected.status,1);
    assert.equal(rejected.stdout,'');
  }
});
