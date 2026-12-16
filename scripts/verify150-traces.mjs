// Optional local verification. Never commit raw traces or execute their commands.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isDeepStrictEqual as same } from 'node:util';
import { analyzeBlind } from './portable-panel.mjs';
import { request } from './verify134-design.mjs';
import { check } from '../skills/brooks-test/scripts/check-witness.mjs';

const load=name=>JSON.parse(readFileSync('evals/codex/verify'+name+'.json','utf8'));
const read=(dir,r)=>readFileSync(join(dir,r.index+'-'+r.round,'events.jsonl'),'utf8')
  .trim().split('\n').map(JSON.parse);

for(const n of [151,152,153]) {
  const known=n!==152;
  const fixtures=load(known?'150-native':'152-native');
  const data=load(n+'-candidate');
  const dir=join(process.argv[2],'verify'+n,'candidate','blind');
  analyzeBlind(load(known?'144-projects':'150-projects'),data,dir,request);
  for (const r of data.runs) {
    const fixture=fixtures[r.index];
    const result=check({...fixture.data,markdown:r.answer});
    const outcomes=read(dir,r).flatMap(({type,item})=>{
      if(type!=='item.completed' || item.type!=='command_execution' || item.exit_code!==0 ||
        !/check-witness\.mjs --block/.test(item.command))return [];
      let parsed;
      try { parsed=JSON.parse(item.aggregated_output); } catch { return []; }
      if(!same(parsed?.issues,[]) || !same(parsed.groups,fixture.verified))return [];
      if(!item.command.includes('---REPORT---'))return ['source'];
      return Number.isInteger(result.score) && parsed.score===result.score?['combined']:[];
    });
    console.log(n,r.index,r.round,'offline',result.score,'observed',outcomes.join(',')||'unconfirmed');
  }
}
