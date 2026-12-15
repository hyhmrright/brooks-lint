import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { load } from './equivalence-panel.mjs';
import { experiment,assess,canonical,inventory } from './verify124.mjs';
import { parseReport } from './report-parse.mjs';
import { replay,bind } from './verify124-replay.mjs';
import { supplement,adapt } from './verify124-supplement.mjs';

export function results(dir) {
  const data=[
    load('verify124-baseline','246f33e08724b0604d47fc9d6a6362a4df9410d1c1190bd718878c50672094af'),
    load('verify124-candidate','cb16cf9c8625a3b644953ec5236a36f070062aae4549adc8a000243806058a5b'),
  ];
  const blind=experiment(data,dir && ['baseline','candidate'].map(a=>join(dir,a,'blind')));
  const observations=load('verify124-supplement','aa42fce338de47847970148274573032599509904a2281be390420f3b5dff413');
  const retrospective=blind.map((r,i)=>{
    if (!r.baseline) return null;
    const plan=inventory(i,{supplement,observations});
    return data.map(a=>assess(plan,a.runs.filter(run=>run.index===i)
      .map(run=>parseReport(run.answer,{mode:'test'}).findings.map(f=>bind(plan,adapt(i,canonical(f)))))));
  });
  return {blind,retrospective,history:replay()};
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(results(process.argv[2]),null,2));
