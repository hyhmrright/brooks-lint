import assert from 'node:assert/strict';
import { revised } from './verify186-candidate.mjs';

// Retention only. Reproduce with verify187-router and verify187-errors.
// Neither observation is a label or a T5 comparator result.
const observations={
  'tomakado/dumbql':'Routing age to ErrFieldNotFound passes this positive case but fails six top-level tests/examples in the full suite.',
  'go-parser/parser':'Failing the Otherwise parse on "0" gives Parse and Eval errors, nil converted to 0. Both test2 and the full suite pass.'
};
const guidance=`T1: follow errors to assertions. Record a local false pass caught elsewhere only in Map, without deduction. A demonstrated false pass on a required result escaping the suite warrants Warning. Diagnostics alone warrant Suggestion. Never infer escape from silence. T5: required result Warning, optional convenience Suggestion. Distinguish omitted and explicit options. Trace defaults, guards, one reachable compound case and masking once in Map with line references. No repeated rationale. Keep every tuple. Use short field phrases and one summary sentence.`;

export function concise(study,paired=false){
  const base=revised(study,paired);
  return {
    projects:base.projects,
    arms:paired?['retry173','concise188']:['concise188'],
    panel(arm){
      if(arm==='retry173') return base.panel(arm);
      assert.equal(arm,'concise188');
      return base.panel('setup186').map(p=>{
        const reads={...p.reads};
        if(p.repo==='tomakado/dumbql') {
          reads['query/ast.go']='85,88p';
          reads['match/struct_test.go']='1,15p;'+reads['match/struct_test.go'];
        }
        if(p.repo==='go-parser/parser')
          for(const f of ['parser.go','parser_test.go','function_list.go']) reads[f]='1,15p;'+reads[f];
        return {...p,reads};
      });
    },
    prompt(p,arm){
      if(arm==='retry173') return base.prompt(p,arm);
      assert.equal(arm,'concise188');
      const note=observations[p.repo];
      return base.prompt(p,'setup186')
        .replace('Verify controls,',guidance+'\nVerify controls,')
        .replace('Under 90 prose words.', 'Aim for 120 prose words excluding tuples and labels.')
        .replace('No edits or project execution.', 'Read Go files only as text.')
        +(note?'\nIndependent observation: '+note:'');
    }
  };
}
