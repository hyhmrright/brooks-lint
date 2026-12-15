import { pathToFileURL } from 'node:url';
import { load } from './equivalence-panel.mjs';
import { experiment } from './verify130.mjs';

export function repeats(dir) {
  return experiment([
    load('verify128-candidate','e83ed67d0308457c3f32d96891676c8a755d97d38dc7968a8a41f2bf5e470bc4'),
    load('verify129-candidate','6a0638a4c2f543cf6ce536c02c46447ffe33c355327e0e4a6a316d087bf55fb0'),
  ],dir,true);
}

export function holdouts(dir) {
  return experiment([
    load('verify130-baseline','e1a701bd8d4cd157dfa7bca951ba112a8694e8a8f7e5ad5ad956613a42e89e7b'),
    load('verify130-candidate','71f20ffbe0695d9ea31adff0230cc7a28e40c08955eea92646b84cc80a62f100'),
  ],dir,false);
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify([...repeats(process.argv[2]),...holdouts(process.argv[3])],null,2));
}
