import { pathToFileURL } from 'node:url';
import { load } from './equivalence-panel.mjs';
import { experiment } from './verify126.mjs';

export function results(dir) {
  return experiment([
    load('verify126-baseline','b7d0912ac35f20c071fd3b930f8c3e7e72f8672d2ae7d8a46535bef40fe06919'),
    load('verify126-candidate','bf882ba6da055a19a507a25b8e91070648cada4695f82597efb0dfbc54e883b5'),
  ],dir);
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(results(process.argv[2]),null,2));
