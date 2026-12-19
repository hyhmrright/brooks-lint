import assert from 'node:assert/strict';
import { revised } from './verify186-candidate.mjs';

// Keep the two numbered evidence and verification calls. Never recover
// an undelivered answer from the draft sent to the calculator.
const guidance=`State the concrete required result at risk. T1: trace ignored errors through assertions. If an error can satisfy the only check of a required result, use Warning. If another independent assertion ensures it and only diagnostics suffer, use Suggestion. Do not infer a false pass from an unchecked error alone. T5: apply the same required vs supplemental distinction. Separate explicit nonzero settings from omitted fields. Trace zero values through constructors and guards. Give a reachable multi-condition example and its masking case. Keep explanations concise.`;

export function focused(study,paired=false){
  const base=revised(study,paired);
  return {
    projects:base.projects,
    arms:paired?['retry173','focused187']:['focused187'],
    panel(arm){
      if(arm==='retry173') return base.panel(arm);
      assert.equal(arm,'focused187');
      return base.panel('setup186');
    },
    prompt(p,arm){
      if(arm==='retry173') return base.prompt(p,arm);
      assert.equal(arm,'focused187');
      return base.prompt(p,'setup186')
        .replace('Verify controls,',guidance+'\nVerify controls,')
        .replace('Under 90 prose words.', 'Prefer short prose.')
        .replace('No edits or project execution.', 'Read source and tests as text only.');
    }
  };
}
