import assert from 'node:assert/strict';
import { replayed,isolated } from './verify189-candidate.mjs';
import { verifyProposal,check } from '../skills/brooks-test/scripts/check-witness.mjs';

// A second input for the same edit is a supplemental observation. It must
// never add another calculator key, deduction or named behavior.
export function supplements(p){
  const tuples=Object.values(check(p.config).groups).flat();
  return p.pending.flatMap(args=>{
    const t=tuples.find(t=>verifyProposal(p.config,[...t.slice(0,3),args,...t.slice(4)]).status==='survives');
    return t?[[...t.slice(0,3),args,...t.slice(4)]]:[];
  });
}

export function separate(study,paired=false){
  const base=replayed(study,paired);
  return {
    projects:study.projects,arms:paired?['retry173','separate190']:['separate190'],
    panel(arm){
      if(arm==='retry173') return base.panel(arm);
      assert.equal(arm,'separate190');
      return base.panel('guard189').map(p=>p.repo==='caraml-dev/protopath'?
        isolated(study).panel('isolate189')[0]:p);
    },
    prompt(p,arm){
      if(arm==='retry173') return base.prompt(p,arm);
      assert.equal(arm,'separate190');
      const extras=supplements(p);
      const note=extras.length?' For each additional detector append plain Also=[a,b,before,after] after its matching tuple on the same Symptom line, JSON booleans, no extra backticks or deduction. Verify '+JSON.stringify(extras.map(t=>t[3]))+'.':'';
      return base.prompt(p,'guard189')
        .replace(' Only fetch decisive missing evidence. Aim for two commands.', ' Any needed follow-up reads must finish in a separate command BEFORE verification.')
        .replace('Second call alone adds','Run each --joint alone, starting with printf, no other commands or output. It adds')
        .replace('Avoid unverified examples.', 'State one sufficient setup. Do not infer necessity or exclusivity from it.')
        .replace('271,306p','271,283p;298,306p')
        .replace('42,62p;97','42,50p;97')
        .replace(' Check additional inputs in Remedy only '+JSON.stringify(p.pending),note);
    }
  };
}

// Postflight only. Use the two Verify189 retention projects to challenge
// the cost of omitting shared report guidance and adjacent caller lines.
export function adjacent(study){
  const base=separate(study);
  return {
    projects:study.projects,arms:['adjacent190'],
    panel(arm){
      assert.equal(arm,'adjacent190');
      const panel=base.panel('separate190');
      assert.deepEqual(panel.map(p=>p.repo),['sdghchj/sql-rules-engine','le5le-com/rule-flow']);
      panel[0].reads['parser/parser.go']='1,129p';
      panel[1].reads['condition.go']='1,77p;106,137p;163,204p';
      return panel;
    },
    prompt(p,arm){
      assert.equal(arm,'adjacent190');
      return base.prompt(p,'separate190')
        .replace('271,283p;298,306p','271,306p')
        .replace('42,50p;97','42,62p;97')
        .replace('Include balanced and provisional','Include lowercase balanced and provisional');
    }
  };
}
