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

Distinguish preconditions from validation duties. Trace one legal change or
input to expected vs actual effects and a repair check. Label predictions.
Try the strongest counterexample. Drop refuted claims. Name decisive unknowns
without scoring them. Count one cause once across labels. Keep independent
failures that survive the other repair. Diagnose before fixes.

## Requested detail

Default to standard. Quick keeps one trace per cause. Deep adds the strongest
rejected explanation and discriminating check. Brevity preserves coverage and
authority. Label partial scans and omit scores. Honor schemas, verbatim artifacts
and scorer checks. Disclose conflicts.

## Report

Follow the mode template. Use common.md for full rules when needed (severity
59–97, config 98–174, runner and scope 175–201, template 219–297, remedy and
scoring 298–317, permitted history and interactive triage 318–357). Load applicable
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
