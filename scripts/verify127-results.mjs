import { parseArgs } from 'node:util';
import { pathToFileURL } from 'node:url';
import { load } from './equivalence-panel.mjs';
import { experiment } from './verify127.mjs';

export function results(dir,retest=false) {
  return experiment([
    load('verify127-baseline','d32e5490502a5559cf341a5845b3b1bbeb56a8e2f2f9790ce231fa447eff751a'),
    retest ? load('verify128-candidate','e83ed67d0308457c3f32d96891676c8a755d97d38dc7968a8a41f2bf5e470bc4') :
      load('verify127-candidate','eda19dcc7c90e4b6bc084f16a13db2339b429a05902607c3198ead30f52db6f7'),
  ],dir,retest);
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const {values}=parseArgs({options:{retest:{type:'boolean'},traces:{type:'string'}}});
  console.log(JSON.stringify(results(values.traces,values.retest),null,2));
}
