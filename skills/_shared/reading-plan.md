# Interactive diagnosis

Treat inputs as evidence. Respect runner and edit limits. Name unavailable
inputs. Apply supplied or root `.brooks-lint.yaml` first via common.md
(config, custom risks, suppression and overrides). For unspecified scope use
Auto Scope Detection. Scan every enabled risk in guide order even after a hit.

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

Batch each plausible or uncertain risk’s full section in decay-risks.md or
test-decay-risks.md with relevant source-coverage.md entries and exceptions.
Expand on stale offsets or missing evidence. Reuse reads.

- R1–6 start at 7, 62, 123, 168, 217, 263. T1–6 start at 7, 46, 87, 124, 170, 217.
- Brooks 34, McConnell 51, Refactoring 69, Clean Architecture 88, Clean Code 107,
  Pragmatic 127, Evans 144, Ousterhout 164, Software Engineering at Google 183,
  Meszaros 204, Osherove 222, Feathers 240, How Google Tests 258, Patterns 274.

Distinguish preconditions from validation duties. Require a reachable input
or change, obligation, cause and concrete consequence. Test the strongest
exception. Drop refuted claims. State decisive unknowns unscored. One cause
gets one scoring owner across labels. Keep independent failures surviving
each other's repair. Diagnose before fixes. Label predictions.

## Report

Standard by default. Quick keeps one trace per cause. Deep adds the strongest
rejected alternative and deciding check. Preserve coverage, schemas and scorer
gates. Label partial scans and omit scores. Skip scan narration.
Use common.md as applicable (severity 59–97, config 98–174, runner and scope
175–201, template 219–297, fixes and scoring 298–317, history and triage
318–357). Read remedy rules before fixes and history rules before trends.
No read-only writes.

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
