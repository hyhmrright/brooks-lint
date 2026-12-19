import assert from 'node:assert/strict';
import { reads } from './verify184-reads.mjs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readFileSync } from 'node:fs';
import { load } from './equivalence-panel.mjs';
import { archive,pairs } from './verify182-results.mjs';
import { measure } from './verify183-results.mjs';
import { results as previous } from './verify184-results.mjs';
import * as prior from './verify184-reference.mjs';
import { repeat as repeated } from './verify185-candidate.mjs';
import * as study from './verify185-panel.mjs';
import { reference,preflight } from './verify185-reference.mjs';

const blind=[study,'compact.json','717708d4358f241437fb26c5d0c54611c748b16edbefcb77b60a49e8e006b661'];
const repeat=[repeated,'repeat185.json','55e281385e7cdeddcc03f7ba0de677de07e8abc35e57f96f70f2a61d681515f2'];

function capture(root,definition){
  const data=archive(root,definition);
  for(const r of data.records) r.reads=reads(root,definition[0].panel(r.arm)[r.i],r);
  return data;
}

export function results({compact,retention}){
  const old=load('verify184','18d0189a3a4a612f150725727bff4428fd66e7176ac8d9a7d5ac1d29e39f9b01');
  const all=[...old.paths.records,...old.retention.records,...compact.records,...retention.records];
  assert.equal(new Set(all.map(r=>r.trace)).size,all.length);
  const rows=measure(compact,blind,reference);
  const controls=previous(old).rows;
  const repeats=measure(retention,repeat,prior.reference);
  return {rows,comparisons:pairs(rows,0,1,study.arms),repeats,
    historical:pairs([...controls.slice(6),...repeats],0,1,['paths184','compact185']),
    frozen:pairs([...controls.slice(0,6),...repeats],0,1,study.arms)};
}

if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url){
  const [, ,root,old]=process.argv;
  if(root){
    preflight(root);
    preflight(join(root,'..','confirm'),true);
    prior.preflight(old);
    prior.preflight(join(old,'..','confirm'),true);
  }
  const data=root?{compact:capture(root,blind),retention:capture(old,repeat)}:
    JSON.parse(readFileSync(new URL('../evals/codex/verify185.json',import.meta.url)));
  const report=results(data);
  console.log(JSON.stringify(root?data:report,null,2));
}
