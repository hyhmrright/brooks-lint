import { load } from './equivalence-panel.mjs';
import { assisted } from './gate118-design.mjs';
export { assisted as baseline };
export const projects = load('verify124-projects','58c4276b8a666692fde783b09d3b065e2f10705e461bb18267bb456851d60f88');
export function request(p) {
  return assisted(p)+' Build a source-order checklist of input partitions for each observable component. '+
    'For every guard try moving its cutoff past an untested partition and changing its return separately. '+
    'For each arithmetic update check zero, interior, carry and wrap independently, including preservation of other components. '+
    'Revisit each uncovered partition once using a different edit. Put every additional witness in its own complete six-field tuple. '+
    'Use no other bracketed code spans in Symptom.';
}
export const labels = [['input limit','estimate','output limit'],['timestamp','payload','carry']];
export const rules = [
  [
    ...[80,104].map((line,i)=>[line,2*i,'> 0xffffffff',[
      '>= 0xffffffff','> 0xfffffffe','> 0xffff','> 0x7fffffff','> 0x100000000','> 0','< 0','== 0xffffffff']]),
    ...[81,105].map((line,i)=>[line,2*i,'-1',['0','1','-2','int(n)','srcLen']]),
    [103,1,'n/6',['n/5','n/7','(n+1)/6','(n-1)/6','(n+5)/6','(n + 1)/6','(n - 1)/6']],
    [103,1,'32',['31','33']],
  ],[
    [358,0,'id.Timestamp()', ['uint32(0)','id.Timestamp() & 1','id.Timestamp() & 0xfffffffe','id.Timestamp() + 1']],
    [360,1,'makeUint128(0, 1)', ['makeUint128(1, 0)','makeUint128(0, 0)','makeUint128(0, 2)']],
    [362,2,'v == zero',['v != zero','v == zero || t == 1','v == zero && t != 0',
      'v == zero && t == 0xffffffff','v == zero && t > 0','v == zero || v[0] == 0',
      'v == zero || u[0] == 0xffffffffffffffff','v == zero || u[1] != 0']],
    [362,2,'v == zero',['v[0] == zero[0]','v[1] == zero[1]']],
    [363,2,'t++',['t--','t = 0','t += 2','t = t + 1','t += 0']],
    [366,0,'t)', ['0)','t & 1)','t % 2)','t + 1)']],
  ],
];
export function domain(i) {
  if (!i) return [0,1,5,6,7,65535,65536,65537,3681400511,3681400512,4294967295,4294967296].map(n=>[n]);
  return [0,1,2,4294967295].flatMap(t=>[0n,1n,2n,2n**64n-1n,2n**128n-2n,2n**128n-1n].map(p=>[t,String(p)]));
}
export function oracle(i,[n,p]) {
  if (!i) {
    const size = 32+Math.floor(7*n/6);
    return size>0xffffffff ? -1 : size;
  }
  const value = (BigInt(n)<<128n)+BigInt(p)+1n;
  return [Number(BigInt.asUintN(32,value>>128n)),String(BigInt.asUintN(128,value))];
}
