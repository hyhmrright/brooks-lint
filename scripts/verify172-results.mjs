import { pathToFileURL } from 'node:url';
import { load } from './equivalence-panel.mjs';
import { collect } from './verify162-results.mjs';
import { compare } from './verify171-results.mjs';
import { panel171 } from './verify171-panel.mjs';
import { boundaries } from './verify172-edges.mjs';

const experiments=['batch172','guard172','exact172','pair172'];

export const archive=()=>load('verify172','ad3174bfcb6e298ec93f78b4ec478a473a38f9b0c52b704670bc410dc6ac8dcd');

export function replay(data={}) {
  const prior=load('verify171','cf56be4c734133d2b9029b45e20d9ec7d052ff021ce4e75c3a2bde263b9bf40d');
  const arms=['separate','lean171'];
  if (data.batch172) arms.push(...experiments);
  return compare({...data,...prior},false,boundaries,arms);
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const root=process.argv[2];
  if (root) {
    const data=Object.fromEntries(experiments.map(arm=>[arm,
      collect(root+'/'+arm,[arm],panel171(arm),{keepRejected:true,httpsFallback:true})]));
    replay(data);
    console.log(JSON.stringify(data,null,2));
  } else console.table(replay(archive()));
}
