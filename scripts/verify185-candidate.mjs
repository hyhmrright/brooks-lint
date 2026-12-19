import assert from 'node:assert/strict';
import * as prior from './verify184-panel.mjs';
import { check,verifyProposal } from '../skills/brooks-test/scripts/check-witness.mjs';
import { freezeReplay } from '../skills/brooks-test/scripts/joint-gate.mjs';
import { retainInputs } from './retain-inputs.mjs';

export function prepare(study,i,limit=2){
  const {project,decision}=prior.prepare(study,i,study.siblings?.[i],limit);
  const {config}=project;
  const history=Object.values(config.history??{}).flat();
  const groups=c=>Object.values(check(c).groups).flat();
  const {tuples,pending}=retainInputs(decision.removed,groups(config),(t,args)=>{
    if(!history.some(h=>JSON.stringify(h)===JSON.stringify(t))) return;
    const candidate=[...t.slice(0,3),args,...t.slice(4)];
    if(verifyProposal(config,candidate).status==='survives') return candidate;
  });
  if(pending.length && limit===2){
    const extended=prepare(study,i,3);
    if(extended.pending.length<pending.length) return extended;
  }
  for(const list of Object.values(config.history??{})){
    for(const [j,t] of list.entries())
      list[j]=tuples.find(u=>u.slice(0,3).every((v,k)=>v===t[k]));
  }
  assert.deepEqual(groups(config),tuples);
  freezeReplay(config);
  const {source,...header}=config;
  const format=study.projects[i].format+' Verify controls and use this input for both calls. Input='+JSON.stringify(header)+'\n'+source;
  return {...project,config,format,pending};
}

export function prompt(p,arm){
  if(arm==='retry173') return prior.prompt(p,arm);
  assert.equal(arm,'compact185');
  const extra=p.pending.length?' Check these displaced inputs against surviving edits. Include any additional detectors explicitly in Remedy only: '+JSON.stringify(p.pending)+'.':'';
  return prior.prompt(p,'paths184')
    .replace('6,21p;59,72p;98,107p;227,255p;271,291p;302,306p;315,327p','6,21p;59,85p;98,107p;271,283p;315,327p')
    .replace('24,32p;204,221p;258,273p','24,32p;258,266p')
    .replace('7,24p;38,45p;46,64p;79,102p;116,140p;162,186p;195,235p;250,$p','7,12p;38,51p;79,92p;116,129p;162,175p;195,222p;250,$p')
    .replace('7,31p;34,87p;118,129p;317,337p;398,412p;421,$p','7,17p;34,87p;317,337p;421,$p')
    .replace('1,35p;42,83p;97,105p;155,173p;285,294p','10,24p;97,105p;285,294p')
    .replace('Contract:', 'Use these reduced Setup ranges for this bounded experiment. Fetch omitted sections only if needed. Compare consequences before scoring. Apply the same severity to equal evidence: an only check accepting broken required behavior normally warrants Warning, including meaningful zero boundaries. Reserve Suggestion for supplemental protection with limited exposure. Explain differences.'+extra+' Contract:');
}

export const repeat={projects:prior.projects,arms:['compact185'],prompt,
  panel:()=>prior.projects.map((_,i)=>prepare(prior,i))};
