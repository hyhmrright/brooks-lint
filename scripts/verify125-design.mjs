import { load } from './equivalence-panel.mjs';
import { domain as sizes, oracle as size, request as baseline } from './verify124-design.mjs';
export { baseline };
export const projects=load('verify125-projects','26c9efb57b4649ae737fa992bf54ce4f2825fe5d2909454a558957211c46de1a');
export function request(p) {
  return baseline(p)+' In a private second pass, visit each decision in order. Try disabling the condition, dropping each disjunct, changing > to < or >=, replacing each return by 0 then 1 then a parameter, narrowing wide unsigned assignments through uint32, and perturbing division numerators by one. Trace later guards and all assertions before accepting any witness. Use the first distinguishing legal input in listed order. Group by independently fixable behavior, keeping every distinct witness inside its finding. For repeated lines use the exact line number, no surrounding lines. Never guess an output.';
}
export const labels=[['input limit','estimate','output limit'],['maximum'],['negative input','oversized subset','coefficient']];
export function domain(i) {
  if (!i) return sizes(0);
  if (i===1) return [0,1,2,4,1000].map(y=>[1,y]);
  return [-1,0,2,5].flatMap(n=>[-1,0,1,2,3,5,6].map(k=>[n,k]));
}
export function oracle(i,[n,k]) {
  if (!i) return size(0,[n]);
  if (i===1) return Math.max(n,k);
  if (k<0||k>n) return 'panic';
  const factorial=x=>x?x*factorial(x-1):1;
  return factorial(n)/(factorial(n-k)*factorial(k));
}
