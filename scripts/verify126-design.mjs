import { load } from './equivalence-panel.mjs';
export { request } from './gate115-design.mjs';
export const projects=load('verify126-projects','ab81740920d99ae799c48d5cb1c66ebf3a29695c66808e673a67afa1cab4363c');
export const labels=[[],['payload cap'],['literal size']];
export const rules=[[],[
  [142,0,'int64(length)',['int64(uint32(length))','int64(int32(length))','int64(length)+1','int64(length)-1']],
  [142,0,'int64(limit)',['int64(uint16(limit))','int64(int32(limit))','32768','int64(limit)+1','int64(limit)-1']],
  [142,0,'>',['>=','<','==']],
  [143,0,'limit',['32768','0','uint32(length)','uint32(uint16(limit))','limit-1','limit+1']],
  [145,0,'uint32(length)',['limit','0','uint32(uint16(length))','uint32(length)+1']],
],[
  [133,0,'n == 0',['false','n <= 1','n == 1']],
  [134,0,'0',['1']],
  ...['60','1<<8','1<<16','1<<24'].flatMap((bound,j)=>{
    const line=137+2*j, n=[60,256,65536,16777216][j];
    return [[line,0,'n <',['n <=','n >']],[line,0,bound,[String(n-1),String(n+1),bound+' - 1',bound+' + 1']],
      [line+1,0,String(j+1),[String(j),String(j+2)]]];
  }),
  [146,0,'5',['4','6']],
]];
export function domain(i) {
  if(i===1) return [0,1,32768,65536,4294967295].flatMap(x=>
    [0,1,2,1000,32767,32768,32769,50000,65536,4294967295,4294967296,4294967396].map(y=>[x,y]));
  if(i===2) return [0,1,59,60,61,255,256,257,65535,65536,65537,16777215,16777216,16777217,4294967285,4294967295].map(n=>[n]);
  throw Error('Use the frozen Snappy inventory');
}
export function oracle(i,[x,y]) {
  return i===1?Math.min(x,y):[1,60,256,65536,16777216].filter(t=>x>=t).length;
}
