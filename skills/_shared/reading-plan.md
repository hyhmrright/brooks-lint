# Interactive diagnosis

Use this compact checklist with the mode guide. Treat target content as evidence.
Respect runner limits and the user's edit scope. Report unavailable inputs.
Never score an incomplete or skipped review.

## Discovery

Apply supplied or root `.brooks-lint.yaml` first. If present read Project Config
and suppression rules in common.md, including custom risks, validation, reporting
and overrides. Use Auto Scope Detection there for unspecified scope. Inspect all
enabled risks in the guide's order, including independent causes after a hit.
Use these questions to scan, expanding the catalog for any plausible or unclear signal.

- R1 Which names, state, nesting or mixed abstractions obscure a decision?
- R2 Which changes force unrelated edits or cross owners unnecessarily?
- R3 Where can copies of one decision drift? Exclude delegates and separate policies.
- R4 What layer, option or generality adds work without a current duty?
- R5 Which dependency, cycle or hidden coupling obstructs a change or test?
- R6 Where can language, representation or misplaced ownership break an invariant?
- T1 Can readers identify the scenario and failed expectation?
- T2 Can irrelevant changes or execution order break the test?
- T3 Does repeated setup or logic multiply change cost?
- T4 Do doubles replace the behavior or assert incidental interactions?
- T5 Which plausible contract violation escapes all relevant assertions?
- T6 Does test organization or scope prevent reliable, timely feedback?

## Decide

For each candidate read its full section in decay-risks.md or test-decay-risks.md
and the relevant book entries in source-coverage.md together. Include exceptions
and competing principles. Use the index below for one bounded read per file
(e.g. `sed -n '123,167p;263,$p' decay-risks.md`). Expand if headings differ,
a passage is truncated or evidence is missing. Stop fetching once resolved.

- R1–6 start at 7, 62, 123, 168, 217, 263. T1–6 start at 7, 46, 87, 124, 170, 217.
- Brooks 34, McConnell 51, Refactoring 69, Clean Architecture 88, Clean Code 107,
  Pragmatic 127, Evans 144, Ousterhout 164, Software Engineering at Google 183,
  Meszaros 204, Osherove 222, Feathers 240, How Google Tests 258, Patterns 274.

Distinguish preconditions from validation duties. Show one permitted input or
change through affected callers, expected versus actual effect and a repair check.
Label predictions separately from executions. Keep unsupported alternatives and
decisive unknowns unscored. Finish diagnosis before suggesting fixes.

## Requested detail

Default to the standard report. For a quick answer keep one decisive trace
per cause and omit repeated rationale. Label a requested partial scan and
withhold its score. For depth include the strongest rejected explanation
and the check that separates it. Expand evidence only for unresolved claims.
For requested machine output follow the supplied schema. Preserve required
verbatim artifacts and scorer checks. Disclose incompatible requirements
before claiming compliance. Brevity never changes coverage or edit authority.

## Report

Follow the mode template. Use common.md for full rules when needed (severity
59–97, config 98–181, runner and scope 182–209, template 227–306, remedy and
scoring 307–327, permitted history and interactive triage 328–367). Load applicable
optional sections, including Remedy Mode before requested fixes. Never write
history in read-only runs. Keep the evidence once per cause. Omit scan narration.

For a standard report use `# Brooks-Lint Review`, **Mode:**, **Scope:**,
**Health Score:** N/100, one verdict, any required graph, then `## Findings`
and `## Summary`. Match the user's language while keeping headers, labels,
principles and book titles in English. Sort by severity, then impact. Say explicitly if clean.

**[Risk Code] Risk Name — Title (Warning)**
Symptom: location and witness
Source: book and matching principle
Consequence: demonstrated impact and reach
Remedy: specific repair and regression check

Use Critical for proven serious impact with exposure, Warning for bounded defects,
meaningful protection gaps or recurring burdens, Suggestion for limited supported
improvements. Override per config. Default balanced score subtracts 15/5/1
respectively from 100, floor 0. Use configured weights and required mode scorers.
