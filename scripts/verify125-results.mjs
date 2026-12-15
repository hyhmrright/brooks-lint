import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { load } from './equivalence-panel.mjs';
import { experiment,inventory,evaluate } from './verify125.mjs';
import { explain } from './verify125-effects.mjs';

export function results(dir) {
  const data=[
    load('verify125-baseline','b808d4a0c7cd2b2d8c5c4a23f21041e60427cf6044176336800a53748ee28777'),
    load('verify125-candidate','80c5662c6adfce7527bb568676549b5bae163061fcd8c2a9d6f5c6663a282250'),
  ];
  const neighbors=load('verify125-neighbors','929ee127febf0973570d7541cc62850f1c834baca50ee0136524f112ca058b02');
  const blind=experiment(data,dir && ['baseline','candidate'].map(a=>join(dir,a,'blind')));
  return blind.map((r,i)=>{
    if (!r.baseline) return r;
    const plan=inventory(i);
    const effects=[r.baseline,r.candidate].map(arm=>explain(i,plan,arm));
    const extra=evaluate(data,i,inventory(i,neighbors[i].rows));
    return {...r,effects,extra};
  });
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(results(process.argv[2]),null,2));
