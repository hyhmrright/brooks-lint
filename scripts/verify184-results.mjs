import assert from 'node:assert/strict';
import { reads } from './verify184-reads.mjs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readFileSync } from 'node:fs';
import { load } from './equivalence-panel.mjs';
import { archive,pairs } from './verify182-results.mjs';
import { measure,results as previous } from './verify183-results.mjs';
import * as prior from './verify183-reference.mjs';
import * as study from './verify184-panel.mjs';
import { reference,preflight } from './verify184-reference.mjs';

const blind=[study,'paths.json','314f82786ee6cc12fc9010d2e8c84ad84e165423ed6b393a66292c6c5a4999c9'];
const repeat=[study.retention,'retention.json','4f3627486a94c9ae7320d7d289e29d26e19df0d2294b6f68cb879fe2957e64f8'];

function capture(root,definition){
  const data=archive(root,definition);
  for(const r of data.records) r.reads=reads(root,definition[0].panel(r.arm)[r.i],r);
  return data;
}

export function results({paths,retention}){
  const old=load('verify183','c82ee92c447598f17f18295df16587d79b1c4cac5a4c86689ec73c76ec840ef1');
  const all=[...old.records,...paths.records,...retention.records];
  assert.equal(new Set(all.map(r=>r.trace)).size,all.length);
  const rows=measure(paths,blind,reference);
  const controls=previous(old).rows.slice(6);
  const repeats=measure(retention,repeat,prior.reference);
  return {rows,comparisons:pairs(rows,0,1,study.arms),repeats,
    historical:pairs([...controls,...repeats],0,1,['screen183','paths184'])};
}

if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url){
  const [, ,root,old]=process.argv;
  if(root){
    preflight(root);
    preflight(join(root,'..','confirm'),true);
    prior.preflight(old);
    prior.preflight(join(old,'..','confirm'),true);
  }
  const data=root?{paths:capture(root,blind),retention:capture(old,repeat)}:
    JSON.parse(readFileSync(new URL('../evals/codex/verify184.json',import.meta.url)));
  const report=results(data);
  console.log(JSON.stringify(root?data:report,null,2));
}
