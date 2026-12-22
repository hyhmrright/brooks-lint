# Health Dashboard Guide — Mode 5

## Analysis Process

### Step 1: Run Lightweight Scan Across Four Dimensions

Use Evidence reuse in finding-identity.md per snapshot. Share duty, caller,
witness and strongest exception. Reuse verdicts only under identical scope
and assumptions. Recheck changed edges. Report limits of these checks.

Decide each dimension separately. Keep a completed scan assessed even if
empty. Ignore unrelated unknowns. Exclude speculative candidates without
inventing duties. If a missing fact can change a required in-scope verdict,
mark that dimension unassessed, explain both outcomes and preserve proven
local observations unscored. Complete the others. Never narrow scope to score.

- PR skips only on confirmed no diff. Unavailable changed content blocks
  assessment. Check R2 and R1. Trace explicit promises through legal callers
  to results, writes and failures. Compare base and head under their contracts
  including compatibility. Charge only introduced or worsened causes with
  a demonstrated delta. Keep old defects and unknown origin unscored here.
- Architecture needs scope inventory, roles, entries and edges. Draw Mermaid.
  For R5 close cycles within one active configuration, phase and relation.
  Separate imports from callbacks. Check dependency direction against roles.
  Fan-out alone proves nothing. A complete local graph can suffice without
  policy documents.
- Debt checks R1–R6 against independent maintenance duties. Current required
  edits can suffice without history. Exclude generated copies and mechanical
  migrations. Use severity alone.
- Test maps levels and counts. Confirmed zero tests means assessed [],
  an unscored protection limit. Never infer T5 or assurance from absence.
  Unknown inventory blocking judgment means unassessed. Inspect bodies for T1 and T2 including shared
  fixtures, order, cleanup and lifecycle. For T4 trace a replaced subject
  to a missed effect. Allow contractual interaction checks. Mock counts and
  test names alone prove nothing. For explicit duties check T5 from a passing
  baseline through the caller and every relevant assertion. A catching sibling
  vetoes that edit alone. Missing assertion bodies block protection claims.
  A known limit can be assessed despite unrelated validation uncertainty.

Test each repair alone. If one repair removes both symptoms, assign
one scoring owner to the responsible dimension and cross-reference elsewhere.
Keep independent surviving causes. For instance, fixing a caller default
may leave a separate missing assertion. Require its own passing baseline
and surviving edit. Keep wrong expectations distinct from production errors.
Never move overflow to another owner. Recheck production claims even without a diff. For confirmed current
failures set ledger openProductionDefect and lead with witness and impact.
Never call this clean, even at rounded maximum. Keep production violations in
Additional observations unless independently attributable to an assessed
risk. A local bug alone establishes neither R5 nor T5. Compare uncapped
inventories before selection using common.md history conditions. Report
retained, resolved, newly observed, unrechecked and displaced causes briefly.
A capped baseline cannot prove absence. Rank by severity, impact then stable ID.

### Step 2: Compute Dashboard Scores

For supplied capped input preserve decisions. Disclose missing codes,
uncheckable caps and absence of source review. After overrides keep three
per dimension at most and two per Debt risk. Floor each score at zero.
Assessed empty scores 100. An unassessed one has no score and blocks the composite.
Only skipped PR redistributes weight.

| Dimension | Weight |
| --- | --- |
| PR (code quality) | 0.25 |
| Architecture | 0.30 |
| Debt | 0.25 |
| Test | 0.20 |

Use score-ledger.md Input and Delivery. Prefer Node or host. For unavailable
or prohibited optional tools read Text-only fallback. Include dimension
status, reason, retained IDs, deductions and scores. Disclose missing checks.
Never bypass failed or required tools. Correct and retry or omit composite
and name blocker. For manual scoring show integer products, sum N and
weight D (100 or 75), exact N/D and floor((2*N+D)/(2*D)) once. Reverse-check.

### Step 3: Output Dashboard

Match scored IDs, owners, severity and status both ways. Explain each assessed
empty scan or supplied provenance. Separate scored, over-cap and unresolved
counts. Never infer uncapped totals. Include all explanations before finalizing.
Use one score block. Deliver verified finalReport unchanged with terminal newline.

## Dashboard Report Template

Finalize the placeholder or insert the checked text-only calculation.

````markdown
# Brooks-Lint Health Dashboard

**Mode:** Health Dashboard
**Scope:** [project name or directory]
<!-- BROOKS_HEALTH_SCORE -->

## Module Dependency Graph
[Mermaid graph from architecture scan]

## Findings used in scoring
[Every retained scoring ID, once under its owning dimension, with Iron Law evidence
 and literal severity. Highlight up to five priorities without duplicating findings.]

## Additional observations
[Supported findings beyond the scoring caps, unscored uncertainties and limitations;
 explicitly excluded from deductions, with the reason]

## Recommendation
[Prioritize one repair and suggest the weakest dimension’s full skill.]
````
