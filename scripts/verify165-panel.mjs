// Two related scopes from one repository. Keep the controls host-side.
function rule(method,first,expression,range,controls) {
  return {
    repo:'fitnr/convertdate',commit:'507a6cca54687dc6a6ec5c569a5a68e39e4b5c0c',
    files:{
      'src/convertdate/french_republican.py':'c7e07c1bca3c55ce110f83eea331a845707897444af7a42a393cc9b24598f6ba',
      'tests/test_french_republican.py':'6c6a810e65b58901b98f0b5b2e1fa333fb97b09824a8c9a77f3410a7a660a35b'
    },
    entry:'the '+method+' return in src/convertdate/french_republican.py:'+first,
    scope:'all explicit '+method+' assertions in test_french_republican_leap in tests/test_french_republican.py',
    format:'[year] integer '+range.join(' through ')+' inclusive at the target return. Apply the documented '+method+' leap rule. Trace bypasses but mutate only line '+first+'.',
    config:{first,source:'        return '+expression,ast:{language:'python',params:['year'],probes:'paths'},range,controls}
  };
}

export const republican=[
  rule('romme',101,'(year % 4 == 0 and year % 100 != 0) or year % 400 == 0',
    [15,404],[[[15],false],[[20],true],[[23],false]]),
  rule('madler',104,'year % 4 == 0 and year % 128 != 0',
    [17,132],[[[20],true],[[23],false]])
];

// Keep the original request intact. Clarify the two outputs without
// revealing any expected groups, controls, scores or witnesses.
export function instruction(prompt,arm) {
  if (arm==='pair172') return instruction(prompt,'exact172').replace(
    'Use exactly three shell calls where possible. Batch all required reads first.',
    'Use two calls. Append the supplied input piped to --brief after the reads in call one. Independently verify controls before relying on the output. Call two is only the exact --joint pipeline.');
  if (arm==='exact172') return instruction(prompt,'guard172')+
    ' No trailing spaces on any line, including Markdown hard breaks. Use blank lines. Put **Health Score:** N/100 before ## Test Suite Map. Copy the exact successful --joint draft with no edits.';
  if (arm==='guard172') return instruction(prompt,'batch172').replace(
    'Use only generated groups in this report.',
    'Use generated paths and all supplied history. Keep each group and all tuples.');
  if (arm==='batch172') return instruction(prompt,'lean171').replace(
    'Verify the supplied edits and generated paths independently.',
    'Verify generated paths independently. Use only generated groups in this report.')+
    ` First call: check .brooks-lint.yaml, read numbered relevant source, callers and tests, and include this exact subshell for Setup (no full guide dump):
(cd .agents/skills/brooks-test && cat SKILL.md
sed -n '6,21p;59,72p;98,107p;227,255p;271,291p;302,306p;315,327p' ../_shared/common.md
sed -n '24,32p;204,221p;258,273p' ../_shared/source-coverage.md
sed -n '7,24p;38,45p;46,64p;79,102p;116,140p;162,186p;195,235p;250,$p' ../_shared/test-decay-risks.md
sed -n '7,31p;34,87p;118,129p;317,337p;398,412p;421,$p' test-guide.md
sed -n '1,35p;42,83p;97,105p;155,173p;285,294p' witness.md
)`;
  if (arm==='lean171') return instruction(prompt,'compact170')+
    ' Use exactly three shell calls where possible. Batch all required reads first. Omit tool narration. A separate host audits additional mutations after delivery.';
  if (arm==='compact170') return instruction(prompt,'block').split(' Use three calls')[0]+
    " Batch SKILL.md, config check and numbered relevant lines only (grep direct tests and callers). Use the numeric Setup excerpts once. Pipe both exact input lines using printf '%s' single quotes to node .agents/skills/brooks-test/scripts/check-witness.mjs --brief then repeat with newline ---REPORT--- newline full draft for --joint. Copy verbatim. Keep prose under 90 words. No repeated reads.";
  if (arm==='block') return instruction(prompt,'separate').replace(
    ' Discover your own minimal, type-correct single-line substitutions inside this function.',
    '\nEnd of input. Verify the supplied edits and generated paths independently.')+
    " Use three calls if possible. Batch required reads and relevant numbered lines. Pipe the two input lines exactly (JSON then literal source) via printf '%s' single-quoted to node .agents/skills/brooks-test/scripts/check-witness.mjs --brief. Repeat with two more parts on new lines: ---REPORT--- then full draft for --joint. Copy verbatim. Limit prose to 120 words plus tuples.";
  if (arm==='early') return instruction(prompt,'separate').replace(
    'Discover your own minimal, type-correct single-line substitutions inside this function.',
    'Independently check the supplied substitutions and generated paths.')+
    " Batch required reads with relevant numbered lines. Pipe single-quoted JSON via printf '%s' to node .agents/skills/brooks-test/scripts/check-witness.mjs --brief then --joint with markdown. Copy the verified draft verbatim. Limit prose to 120 words plus tuples.";
  if (arm==='brief') return instruction(prompt,'fixed')+
    " Batch required reads with only relevant numbered project lines. Avoid repeated file dumps. Pipe single-quoted JSON via printf '%s' directly to node .agents/skills/brooks-test/scripts/check-witness.mjs --brief then --joint. Copy the verified Markdown exactly, including whitespace. Use at most 120 prose words plus tuples.";
  if (arm==='lean') return instruction(prompt,'fixed')+
    " Use three shell calls if possible. First batch all required skill and scoped source reads. Then use printf '%s' with single-quoted JSON piped directly to node .agents/skills/brooks-test/scripts/check-witness.mjs --brief and likewise --joint with markdown. No heredocs. Limit prose to 150 words plus tuples. A host will regenerate the T5 section. Keep T1–T4 and T6 in a separate suite map paragraph.";
  if (arm==='fixed') return instruction(prompt,'separate')+
    ' In this controlled arm use only the calculator-generated paths --brief substitutions for the report. A separate host explores extra edits after delivery. Batch the reads, run one discovery, then verify the exact draft. Keep output short.';
  if (arm==='host') return instruction(prompt,'separate')+
    ' Use a single batched read and a single paths --brief discovery pass. A separate host will independently explore additional substitutions after delivery. Keep every discovered example. Minimize repeated tool output.';
  if (arm==='boundary') return instruction(prompt,'separate')+
    ' For compound predicates also try removing each conjunct or disjunct in turn and moving each remainder comparison past its first reachable positive residue. Batch supplemental edits with history before drafting. Retain every surviving edit.';
  return arm==='separate' ? prompt+' For source replay, report exactly one T5 per calculator group key with all its tuples, even when multiple keys share a remedy. Give the standard score as provisional. Reconcile shared assertions separately in the suite map. Never merge or split calculator groups or switch to explicit rows. Be concise. Batch reads, use --brief for paths and finish with the exact joint Markdown check.' : prompt;
}
