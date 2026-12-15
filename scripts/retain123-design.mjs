import { load } from './equivalence-panel.mjs';
export { assisted as request } from './gate118-design.mjs';
export const projects = load('retain123-projects','bde1c72d4cadf9e05e487376ad9f81d55113b15ad04eb0ff8e2bceb6c8923b3d');
export const labels = [['empty','successor','wrap'],['width','prefix','encoding']];
export const rules = [
  [
    [67,0,'""',['key','"0"','"2"','"missing"','"none"','"empty"','"-1"']],
    [73,1,'>= hash',['> hash','>= hash + 1','>= hash - 1','>= hash+1','>= hash-1']],
    [77,2,'0',['1','len(m.keys)-1']],
  ],[
    [619,0,'<= 250',['< 250','<= 251','<= 252','<= 253','<= 254','<= 255','< 252','< 256','<= 0xff','<= 0xfb']],
    [622,0,'<= 0xffff',['< 0xffff']],
    [626,0,'<= 0xffffff',['< 0xffffff']],
    ...[620,623,627,629].map(line=>[line,1,'append(b,',['append(b[:0],','append([]byte(nil),','append([]byte{},']]),
    [624,1,'AppendUint16(b,',['AppendUint16(b[1:],']],
    [630,1,'AppendUint64(b,',['AppendUint64(b[1:],']],
    [624,2,'LittleEndian',['BigEndian']],
    [630,2,'LittleEndian',['BigEndian']],
  ],
];
export function domain(i) {
  if (!i) return ['','2','24','642','6428'].flatMap(s=>Array.from({length:31},(_,n)=>[s,n]));
  return [[],[42]].flatMap(b=>[0,250,251,252,253,254,255,256,65535,65536,16777215,16777216].map(n=>[b,n]));
}
export function oracle(i,[s,n]) {
  if (!i) {
    if (!s) return '';
    const ring = [0,10,20].flatMap(k=>[...s].map(c=>k+Number(c))).sort((a,b)=>a-b);
    return String((ring.find(x=>x>=n) ?? ring[0])%10);
  }
  if (n<=250) return [...s,n];
  const width = n<=65535 ? 2 : n<=16777215 ? 3 : 8;
  return [...s,({2:252,3:253,8:254})[width],...Array.from({length:width},(_,k)=>Math.floor(n/256**k)%256)];
}
