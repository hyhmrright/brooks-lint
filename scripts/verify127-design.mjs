import { load } from './equivalence-panel.mjs';
export { request } from './gate115-design.mjs';
export const projects=load('verify127-projects','26b5a0a313c9ade762269992ef7fc4f4f2a82c021e5f82eefef36429987cad34');
export const labels={3:['bucket index']};
export const rules={3:[
  [140,0,'n--',['n++','n -= 2','n -= 0']],
  [141,0,'minBitSize',['5','7']],
  [143,0,'n > 0',['n > 1','n > 2']],
  [144,0,'1',['2']],
  [145,0,'idx++',['idx += 2','idx += 1 + idx/2','idx += 1 + idx/3']],
  [147,0,'>=',['>','==','!=']],
  [147,0,'steps',['steps - 1','steps + 1','steps - 2']],
  [148,0,'steps - 1',['steps','steps - 2','idx - 1','idx - 2','idx % steps']],
]};
export function domain(i) {
  if(i!==3) throw Error('Use the prior inventory');
  return [0,1,63,64,65,127,128,129,255,256,257,512,513,1024,1025,16777216,16777217,
    33554431,33554432,33554433,67108864,67108865,134217729].map(n=>[n]);
}
export function oracle(i,[n]) {
  let bucket=0;
  while(bucket<19 && 64*2**bucket<n) bucket++;
  return bucket;
}
