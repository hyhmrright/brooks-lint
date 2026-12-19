import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { check,verifyProposal } from '../skills/brooks-test/scripts/check-witness.mjs';
import { freezeReplay } from '../skills/brooks-test/scripts/joint-gate.mjs';
import { instruction } from './verify165-panel.mjs';
import { request } from './verify134-design.mjs';

export const projects=JSON.parse(readFileSync(new URL('../evals/codex/verify173-projects.json',import.meta.url)));
export const arms=['exact172','short173'];

// Exercise missing or zero-valued fields independently of ordinary path edits.
export function inventory(config) {
  const {source,first,domain,ast}=config;
  const vectors=new Map();
  function add(t) {
    const result=verifyProposal(config,t,{fingerprint:true});
    assert.equal(result.status,'survives');
    if (!vectors.has(result.behavior)) vectors.set(result.behavior,t);
  }
  Object.values(check(config).groups).flat().forEach(add);
  const baseline=vectors.size;
  const all={...config,controls:domain.map(args=>[args,false])};
  const tail=source.trim().split(' && ').at(-1);
  for (const x of ast.params) for (const suffix of [' && '+x+' != 0',' || '+x+' == 0']) {
    const edit=[first,tail,tail+suffix];
    const trial=[...edit,domain[0],false,true];
    if (verifyProposal(config,trial).status==='caught') continue;
    const {checks}=verifyProposal(all,trial);
    const i=checks.findIndex(([[a],[b]])=>a!==b);
    if (i>=0) add([...edit,domain[i],...checks[i].map(([v])=>v)]);
  }
  return {baseline,vectors};
}

export function panel(arm,inputs=projects) {
  assert.ok(arms.includes(arm));
  return inputs.map(p=>{
    const {baseline,vectors}=inventory(p.config);
    assert.ok(vectors.size);
    const config={...p.config};
    if (!baseline || arm==='short173') {
      const extra=[...vectors.values()].slice(baseline,baseline+1);
      if (extra.length) {
        const {groups}=check({...config,history:{extra}});
        const id=Object.keys(groups).find(k=>groups[k].some(t=>JSON.stringify(t)===JSON.stringify(extra[0])));
        assert.ok(id);
        config.history={[id]:extra};
      }
    }
    freezeReplay(config);
    const {source,...header}=config;
    const format=p.format+' Verify controls and use this input for both calls. Input='+JSON.stringify(header)+'\n'+source;
    return {...p,format,config};
  });
}

export function prompt(p,arm) {
  const exact=instruction(request(p),'exact172');
  if (arm==='exact172') return exact;
  return exact+' In the draft shorten each before/after to the smallest unique literal edit producing the identical full line. Keep every tuple. Use numbered sed slices for the specified lines and enclosing callers. Batch --brief after Setup in the same first call, verify controls, then use the exact --joint pipeline alone.';
}
