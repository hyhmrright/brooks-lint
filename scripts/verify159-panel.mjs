import { load } from './equivalence-panel.mjs';

export const projects=load('verify159-projects','94eb6f700c37a278623f8e9cbd3096b59b2bafdd463ca1f70ce875af336cb215');

export function oracle(index,[x,a,b]) {
  if (index===0) return x>=a && x<=b;
  if (index===1) return Math.max(a,Math.min(x,b));
  return Math.max(x,Math.min(b,a));
}

// Explicit supplemental assertions, kept separate from upstream evidence.
export const protectedProjects=projects.map((p,i)=>{
  const controls=p.config.domain.map(args=>[args,oracle(i,args)]);
  const missing=controls.filter(([args])=>!p.config.controls.some(([row])=>String(row)===String(args)));
  const lines=missing.map(([args,out])=>{
    if (i===0) return '    if !IsClamped('+args.join(', ')+') { t.Error("expected in range") }';
    if (i===1) return '    assert clip('+args.join(', ')+') == '+out;
    return '    expect(clamp('+args.join(', ')+')).toBe('+out+')';
  });
  const path=['mgl64/extra_test.go','manim/utils/test_extra.py','packages/motion-utils/src/__tests__/extra.test.ts'][i];
  const prefix=['package mgl64\nimport "testing"\nfunc TestExtra(t *testing.T) {',
    'from manim.utils.simple_functions import clip\n\ndef test_extra():',
    'import { clamp } from "../clamp"\n\ntest("additional cases", () => {'][i];
  const content=[prefix,...lines,['}','', '})'][i]].join('\n')+'\n';
  return {...p,extraTest:{path,content},ranges:[...p.ranges,[[1,content.split('\n').length]]],
    scope:p.scope+' and all supplied supplemental assertions, in contract input order',
    config:{...p.config,controls}};
});
