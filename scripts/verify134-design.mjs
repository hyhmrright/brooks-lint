import { load } from './equivalence-panel.mjs';
import { request as staticPrompt } from './gate115-design.mjs';

export const projects=load('verify134-projects','84474765cc863c06e57febf12276b0c7a47591f6bf6ca480648e0f85157b818e');
export const request=p=>staticPrompt(p).replace('Static analysis only, no execution or edits.',
  'No edits or project execution. Only read-only bundled skill calculators may run with JSON data.');
const sizes=['xsmall','small','medium','large','xlarge'];
export const labels=[['start','stop','stride'],sizes];
export const rules=[
  [
    [360,'0',['1','n % 2','n // 3','int(n == 1)']],
    [360,'None',['4','5','6','n + 3','2 * n + 1']],
    [360,', n)',[', 1)',', 2)',', n + 1)',', max(n, 2))',', min(n, 2))',', n or 1)']],
  ],
  [
    [73,'Math.floor(1.1 * minLength) + 1',['minLength + 1','Math.ceil(1.1 * minLength) + 1','Math.floor(1.1 * minLength)','Math.floor(1.1 * minLength) + 2','100']],
    ...[2,11,101,1001].map((m,i)=>{
      const b=10**(i+1);
      return [75+i*2,m+' * minLength + '+b,[m+' * minLength',...[-1,1].flatMap(k=>
        [(m+k)+' * minLength + '+b,m+' * minLength + '+(b+k)])]];
    }),
  ],
];
export const domain=i=>i?sizes.flatMap(s=>[0,1,2,9,10].map(n=>[n,s])):
  [1,2,3,4].flatMap(n=>['','AB','ABCDE','ABCDEFG'].map(s=>[n,s]));
export function oracle(i,[n,s]) {
  if(!i) return [...s].filter((_,k)=>k%n===0);
  const k=sizes.indexOf(s);
  return k ? (10**(k-1)+1)*n+10**k : Math.floor(11*n/10)+1;
}
