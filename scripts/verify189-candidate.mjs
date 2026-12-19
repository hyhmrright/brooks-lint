import assert from 'node:assert/strict';
import { concise } from './verify188-candidate.mjs';
import { retainInputs } from './retain-inputs.mjs';
import { verifyProposal,check } from '../skills/brooks-test/scripts/check-witness.mjs';
import { freezeReplay } from '../skills/brooks-test/scripts/joint-gate.mjs';
import { load } from './equivalence-panel.mjs';

function recover(p){
  if(p.repo!=='SPANDigital/cel2filter') return p;
  // Retention only. Both operators were refuted independently by verify188-extra.
  const archive=load('verify188','d7660c87c2e0139733286d1bb775a82457202e0a001bd4ab46aa7d065d718a8e');
  assert.equal(archive.blind.manifest[0][1].commit,p.commit);
  const body=archive.blind.records[5].answer.split('## Findings')[1];
  const removed=[...body.matchAll(/\x60(\[218,">=",[^\n\x60]+)\x60/g)]
    .map(m=>({tuple:JSON.parse(m[1]),status:'refuted'}));
  assert.deepEqual(removed.map(r=>r.tuple.slice(2,4)),[['==',[1,0]],['<=',[0,1]]]);
  const config=structuredClone(p.config);
  const history=Object.values(config.history).flat();
  const {tuples,pending}=retainInputs(removed,history,(t,args)=>{
    const candidate=[...t.slice(0,3),args,...t.slice(4)];
    if(verifyProposal(config,candidate).status==='survives') return candidate;
  });
  assert.deepEqual(pending,[[0,1]]);
  history.forEach((t,i)=>t[3]=tuples[i][3]);
  assert.deepEqual(Object.values(check(config).groups).flat(),tuples);
  freezeReplay(config);
  const {source,...header}=config;
  return {...p,config,format:p.format.split('Input=')[0]+'Input='+JSON.stringify(header)+'\n'+source};
}

export function replayed(study,paired=false){
  const base=concise(study,paired);
  return {
    projects:study.projects,arms:paired?['retry173','guard189']:['guard189'],
    panel(arm){
      if(arm==='retry173') return base.panel(arm);
      assert.equal(arm,'guard189');
      return base.panel('concise188').map(recover);
    },
    prompt(p,arm){
      if(arm==='retry173') return base.prompt(p,arm);
      assert.equal(arm,'guard189');
      return base.prompt(p,'concise188')
        .replace('Diagnostics alone warrant Suggestion.', 'Check every assertion. Missing failing-row identity on an independently failing assertion in a table warrants one diagnostic T1 Suggestion even when another assertion names the row. Otherwise require concrete diagnostic loss.')
        .replace('one reachable compound case and masking once','caller and masking once')
        .replace('No repeated rationale.', 'For the first T5 tuple give one inline Map claim Guard=[activeBefore,activeAfter,inactiveBefore,inactiveAfter] as JSON booleans for a consumer accepting iff enabled AND this comparison. Avoid unverified examples.')
        .replace('120 prose words','95 prose words');
    }
  };
}

// Postflight diagnostic only. Preserve the primary missed receipt.
export function isolated(study){
  const base=replayed(study);
  return {
    projects:[study.projects[1]],arms:['isolate189'],
    panel(arm){
      assert.equal(arm,'isolate189');
      const p=base.panel('guard189')[1];
      assert.equal(p.repo,'caraml-dev/protopath');
      p.reads['comparator.go']='3,19p;66,82p;84,104p';
      p.reads['visitor.go']='21,38p;250,340p;357,374p';
      return [p];
    },
    prompt:(p,arm)=>{
      assert.equal(arm,'isolate189');
      return base.prompt(p,'guard189');
    }
  };
}
