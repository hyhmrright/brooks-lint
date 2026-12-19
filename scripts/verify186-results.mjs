import assert from 'node:assert/strict';
import { reads } from './verify184-reads.mjs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readFileSync } from 'node:fs';
import { load } from './equivalence-panel.mjs';
import { archive,pairs } from './verify182-results.mjs';
import { measure } from './verify183-results.mjs';
import { results as previous } from './verify185-results.mjs';
import * as prior from './verify185-reference.mjs';
import * as spec from './verify184-reference.mjs';
import { repeat,control,revised } from './verify186-candidate.mjs';
import * as study from './verify186-panel.mjs';
import * as fresh from './verify186-reference.mjs';

const definitions={
  pilot:[repeat,'repeat186.json','684bdfb51d26567af3b5f909b4c5ef7ebdf8f360c538a567f606921536cab846'],
  calibration:[control,'control186.json','4106406256631221a3e5d3ad7672f513c5e6440c4f7912ef939fcca9d1d20242'],
  blind:[revised(study,true),'setup.json','38913139d8be6f57aab9164607285400a09dd6bb0ef544cca74f8c083d016a7a'],
  retention:[revised(repeat),'retain186.json','15a54415bdd5c725d14708877d03a2e188ace14357291e42fcae1d86d3c0c93c'],
  preview:[revised(control),'preview186.json','c0db6820a92b7210bb64ac75304895455279359e0f06889d94e2e96c53a9cecd']
};
const sources={pilot:prior,calibration:spec,blind:fresh,retention:prior,preview:spec};

export function capture(root,name){
  const definition=definitions[name];
  const {preflight}=sources[name];
  preflight(root);
  preflight(join(root,'..','confirm'),true);
  const data=archive(root,definition);
  for(const r of data.records){
    r.reads=reads(root,definition[0].panel(r.arm)[r.i],r);
    if(r.failure){
      const events=readFileSync(join(root,r.arm,r.i+'-'+r.round,'events.jsonl'),'utf8').trim().split('\n').map(JSON.parse);
      r.attempts=events.filter(e=>e.type==='item.completed' && e.item.type==='command_execution'
        && e.item.command.includes('--joint')).length;
    }
  }
  return data;
}

export function rows(data,name){
  return measure(data,definitions[name],sources[name].reference);
}

export function results(data){
  const old=load('verify185','7f5559dcdaf4375b3bf3eb5d481a05af09331dde47d0118b030095f9f625ad9a');
  const all=[old.compact,old.retention,...Object.values(data)].flatMap(d=>d.records);
  assert.equal(new Set(all.map(r=>r.trace)).size,all.length);
  const measured=Object.fromEntries(Object.keys(definitions).map(name=>[name,rows(data[name],name)]));
  const {blind,retention}=measured;
  const archived=previous(old).rows;
  const arms=definitions.blind[0].arms;
  return {...measured,comparisons:pairs(blind,0,1,arms),
    historical:pairs([...archived.slice(6),...retention],0,1,['compact185','setup186']),
    frozen:pairs([...archived.slice(0,6),...retention],0,1,arms)};
}

if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url){
  const [, ,root,old,earlier]=process.argv;
  const data=root?{
    pilot:capture(old,'pilot'),calibration:capture(earlier,'calibration'),
    blind:capture(root,'blind'),retention:capture(old,'retention'),preview:capture(earlier,'preview')
  }:JSON.parse(readFileSync(new URL('../evals/codex/verify186.json',import.meta.url)));
  const report=results(data);
  console.log(JSON.stringify(root?data:report,null,2));
}
