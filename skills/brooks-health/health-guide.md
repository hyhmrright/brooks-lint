# Health Dashboard Guide — Mode 5

**Purpose:** Produce a cross-dimensional health dashboard for the codebase.
Every finding must follow the Iron Law: Symptom → Source → Consequence → Remedy.

---

## Analysis Process

### Step 1: Run Lightweight Scan Across Four Dimensions

Fix scope first. Use Evidence reuse in finding-identity.md. Inspect the
following abbreviated checks without loading other modes. State coverage
limits. A clean scan excludes only supported deductions within these checks.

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
- Test maps levels and counts. Inspect bodies for T1 and T2 including shared
  fixtures, order, cleanup and lifecycle. For T4 trace a replaced subject
  to a missed effect. Allow contractual interaction checks. Mock counts and
  test names alone prove nothing. For explicit duties check T5 from a passing
  baseline through the caller and every relevant assertion. A catching sibling
  vetoes that edit alone. Missing assertion bodies block protection claims.
  A known limit can be assessed despite unrelated validation uncertainty.

Give each independent cause one scoring owner. Keep production violations in
Additional observations unless independently attributable to an assessed
risk. A local bug alone establishes neither R5 nor T5. Compare uncapped
inventories before selection using common.md history conditions. Report
retained, resolved, newly observed, unrechecked and displaced causes briefly.
A capped baseline cannot prove absence. Rank by severity, impact then stable ID.

### Step 2: Compute Dashboard Scores

Each dimension gets its own Health Score (base 100, same deduction rules from common.md).
Composite score = weighted average of dimension scores:

| Dimension | Weight | Rationale |
|-----------|--------|-----------|
| PR (code quality) | 0.25 | Only applies if changes exist; skip if no diff |
| Architecture | 0.30 | Structural issues have highest blast radius |
| Debt | 0.25 | Systemic but slower-moving |
| Test | 0.20 | Supporting signal |

For adjudicated capped input preserve supplied decisions and disclose missing
risk codes or unverifiable caps. Never claim source inspection.
Use one ledger after overrides. Cap at three findings per dimension and two
per Debt risk. Subtract from 100 with floor zero. An assessed empty dimension
scores 100. An unassessed one has no score and suppresses the composite.
Only skipped PR redistributes weights proportionally.

Read score-ledger.md Input and Delivery plus the matching workflow by heading.
Use Node or the exposed host scorer when permitted. If execution is prohibited
or unavailable and optional, use Text-only fallback. Without file access show
Dimension, Score, Deduction and Retained findings including statuses and
reasons. For complete assessments show one Composite Score with exact N/D,
integer products (25/30/25/20), sum N and weight sum D (100 or 75 without PR).
Round once with floor((2*N+D)/(2*D)). Reverse-check before reporting.
Otherwise state Composite unavailable. Disclose lack of tool verification.
Never bypass a failed or required tool. Preserve evidence, correct and retry
or disclose the blocker and omit the composite.

### Step 3: Output Dashboard

Match scored IDs, owners, severity and status both ways. Explain each assessed
empty scan or supplied provenance. Separate scored, over-cap and unresolved
counts. Never infer uncapped totals. Include all explanations before finalizing.
Use one score block. Deliver verified finalReport unchanged with terminal newline.

## Dashboard Report Template

This is the score-free draft template. The finalizer replaces its placeholder
with the canonical score block. In the explicitly text-only fallback, replace
the same placeholder with the verified calculation block before delivery.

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
[One paragraph: what to fix first, which dimension needs the most attention,
 suggest running the full individual skill for the worst dimension]
````
