import { load } from './equivalence-panel.mjs';
import { projects } from './verify159-panel.mjs';

export const fresh=load('verify160-projects','39cffdf741f8207b13bbb938775e4156935ee00fc267fab8399b3ab90037f926');

export function panel(name,arm) {
  if (name==='fresh') {
    const copy=structuredClone(fresh);
    if (['refined','matched'].includes(arm)) for (const p of copy.slice(1)) p.config.ast.probes='cases';
    return copy;
  }
  if (name!=='repeat') throw Error('unknown panel');
  const copy=structuredClone(projects.slice(1));
  if (arm!=='base') for (const p of copy) p.config.ast.probes='interval';
  return copy;
}

export function expected(i,[x,a,b]) {
  if (i===0) return Math.min(b,Math.max(a,x));
  if (i===1) return new Date(Date.UTC(x,1,29)).getUTCMonth()===1;
  return Number.isInteger(x) && x>=0 && x<=a-1;
}

export function* experiments() {
  for (const name of ['repeat','fresh']) {
    for (const arm of ['base','candidate','full','lean','refined','matched']) {
      if (['refined','matched'].includes(arm) && name!=='fresh') continue;
      for (const [index,p] of panel(name,arm).entries()) {
        if (['refined','matched'].includes(arm) && index===0) continue;
        if (['full','lean'].includes(arm) && p.config.ast.language!=='typescript') continue;
        yield {name,arm,index,p,rounds:arm==='matched'?[1]:[1,2,3]};
      }
    }
  }
}
