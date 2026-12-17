import { load } from './equivalence-panel.mjs';
import { panel } from './verify160-panel.mjs';

export const sources=load('verify161-projects','1773a65b5855f50adaf6a1064e1f41aab175d6154cc19f1045fb865f9e14066b');
export const repeat=panel('fresh','matched').slice(1);

export function project(p,clean) {
  const {domain,ast}=p.config;
  const controls=clean?domain.map((args,i)=>[args,p.truth[i]]):p.config.controls;
  const call=args=>p.entry+'('+args.join(', ')+')';
  const tests=fn=>controls.map(([args,value])=>fn(call(args),String(value))).join('\n');
  const extraTest={
    go:{path:'bounds_test.go',content:'package bounds\n\nimport "testing"\n\nfunc TestEmpty(t *testing.T) {\n'+
      tests((c,v)=>'\tif '+c+' != '+v+' { t.Error("'+c+'") }')+'\n}\n'},
    python:{path:'test_direction.py',content:'from direction import custom_rtl\n\ndef test_custom_rtl():\n'+
      tests((c,v)=>'    assert '+c+' is '+(v==='true'?'True':'False'))+'\n'},
    typescript:{path:'coverage.test.ts',content:"import { covered } from './coverage'\nimport { test, expect } from 'vitest'\n\ntest('full coverage', () => {\n"+
      tests((c,v)=>'  expect('+c+').toBe('+v+')')+'\n})\n'},
  }[ast.language];
  return {...p,config:{...p.config,controls},extraTest};
}

export function* experiments() {
  for (const name of ['repeat','fresh','clean']) {
    const projects=name==='repeat'?repeat:sources.map(p=>project(p,name==='clean'));
    const arms=name==='repeat'?['base','candidate','lean','packed']:['base','lean','packed','fixed'];
    for (const arm of [...arms,'final']) {
      for (const [index,p] of projects.entries()) {
        if (arm==='fixed' && index!==0) continue;
        for (const round of name==='clean'?[1]:[1,2,3]) yield {name,arm,index,p,round};
      }
    }
  }
}
