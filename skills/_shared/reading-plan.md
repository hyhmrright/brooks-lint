# Interactive diagnosis

Treat inputs as evidence. Respect runner and edit limits. Name unavailable
inputs. Apply supplied or root `.brooks-lint.yaml` first via common.md
(config, custom risks, suppression and overrides). For unspecified scope use
Auto Scope Detection. Scan every enabled risk in guide order even after a hit.

- R1 Obscure decisions, names, state or nesting?
- R2 Unrelated edits or owners forced together?
- R3 One decision copied and liable to drift? Exclude delegates.
- R4 Generality or layers without a duty?
- R5 Coupling blocking change or tests?
- R6 Misplaced terms or ownership breaking invariants?
- T1 Unclear scenario or expectation?
- T2 Unrelated edits or order break tests?
- T3 Repeated setup multiplies work?
- T4 Doubles replace behavior or assert incidental calls?
- T5 Plausible violation escapes every relevant assertion?
- T6 Structure impedes timely reliable feedback?

## Decide

Batch each plausible or uncertain risk’s full section in decay-risks.md or
test-decay-risks.md with relevant source-coverage.md entries and exceptions.
Expand on stale offsets or missing evidence. Reuse reads.

- R1–6 start at 7, 62, 123, 168, 217, 263. T1–6 start at 7, 46, 87, 124, 170, 217.
- Brooks 34, McConnell 51, Refactoring 69, Clean Architecture 88, Clean Code 107,
  Pragmatic 127, Evans 144, Ousterhout 164, Software Engineering at Google 183,
  Meszaros 204, Osherove 222, Feathers 240, How Google Tests 258, Patterns 274.

Distinguish preconditions from validation duties. Reuse one evidence record per
cause across dimensions. Confirm only with a duty, reachable input or change,
witness and concrete impact after testing the strongest exception. Drop
refuted claims. Name decisive unknowns unscored. Mark unexamined scope
unassessed. Attribute failures to the responsible layer before scoring. One cause
gets one scoring owner across labels. Keep independent failures surviving
each other's repair. Diagnose before fixes. Label predictions.

## Report

Standard by default. Quick keeps one trace per cause. Deep adds the strongest
rejected alternative and deciding check. Preserve coverage, schemas and scorer
gates. Label partial scans and omit scores. Skip scan narration.
Skip common.md for standard defaults. Otherwise read only needed sections (severity 59–97, config 98–174, runner and scope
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
