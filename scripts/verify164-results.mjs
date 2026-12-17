import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { collect,compare,summarize } from './verify162-results.mjs';
import { expanded } from './verify163-panel.mjs';
import { fresh,ranges,remaining } from './verify164-panel.mjs';
import { auditRange } from '../skills/brooks-test/scripts/range-plan.mjs';
import { prepareDelivery } from '../skills/brooks-test/scripts/joint-gate.mjs';

const read=name=>JSON.parse(readFileSync(new URL('../evals/codex/'+name+'.json',import.meta.url)));
const arms=['scope','plan'];

function report(data,arm,panel) {
  return summarize(data,[arm],panel).map((row,n)=>{
    const {repo,config}=panel[row.i];
    const {answer}=data.records[n];
    if (!config.range || !row.strict) return {...row,repo};
    const {groups}=prepareDelivery(config,data.locks[row.i])(answer);
    return {...row,repo,...auditRange(config,groups)};
  });
}

export function results({repeat,transfer,first,planned,rest}) {
  const previous=read('verify162');
  assert.deepEqual(previous.locks,repeat.locks);
  assert.deepEqual(read('verify163').extended.locks,transfer.locks);
  assert.deepEqual(planned.locks,[transfer.locks[0],...first.locks]);
  assert.deepEqual(rest.locks,transfer.locks.slice(1));
  const records=[...previous.records.filter(r=>r.arm==='base'),...repeat.records];
  const all=[...records,...[transfer,first,planned,rest].flatMap(x=>x.records)];
  assert.equal(new Set(all.map(r=>r.trace)).size,all.length);
  const paired=compare(summarize({locks:repeat.locks,records},['base',...arms]),arms);
  const other=[...report(transfer,'scope',expanded),...report(first,'first',fresh),
    ...report(planned,'plan',ranges),...report(rest,'plan',remaining)];
  return {paired,other};
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const [, ,mode,dev,second,root]=process.argv;
  if (mode==='collect') {
    const data={repeat:collect(dev,arms),transfer:collect(second,['scope'],expanded),
      first:collect(root,['first'],fresh),planned:collect(join(root,'repeat'),['plan'],ranges),
      rest:collect(join(root,'remaining'),['plan'],remaining)};
    results(data);
    console.log(JSON.stringify(data,null,2));
  } else {
    const {paired,other}=results(read('verify164'));
    console.table(paired);
    console.table(other.map(({arm,repo,round,strict,score,examples,invalid,tokens,uncached,issues,groups,independent,cover})=>
      ({arm,repo,round,strict,score,examples,invalid,tokens,uncached,issues,groups,independent,cover})));
  }
}
