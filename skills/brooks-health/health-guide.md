# Health Dashboard Guide — Mode 5

Apply the Iron Law. Use only the abbreviated checks below and shared risk
definitions. Cap each dimension at three findings, Debt also at two per code.

### Step 1: Run Lightweight Scan Across Four Dimensions

For a dashboard of an adjudicated, capped ledger proceed to Step 2 using only
that ledger. Disclose its provenance without suggesting a source scan.

**Dimension admission gate — scope before status:** fix the assessment boundary
from the user's request before scanning. A supplied snapshot or named directory
bounds all four scans; use the whole project only when that is the requested or
auto-detected scope. Do not expand a bounded request to project-wide assurance,
or shrink an incomplete project scan after the fact to obtain a score.

Build one compact evidence map per dimension:
`declared scope → inspected inputs → governing obligation → remaining blocker`.
Then complete the applicable scan below and choose its status:

| Evidence in the declared scope | Status and reporting |
| --- | --- |
| Relevant source/inventory and obligations permit the dimension's scan; no material question remains | `assessed`, with retained findings or an empty list after a clean scan. Explicitly limit the conclusion to that scope. |
| A named missing fact can change that dimension's verdict or prevent its scan | `unassessed`, with that fact and the competing outcomes it leaves open. Preserve supported observations in prose, without a numeric dimension score. |
| No PR diff | PR alone is `skipped`; this is not a status for other dimensions. |

Check inventory contents and resolve contradictions. Complete local dependencies,
responsibilities and boundaries can support Architecture without a policy document.
Present maintenance burden or demonstrated independent ownership can support Debt
even without historical intent. An import alone or correct output establishes neither.
Test requires relevant assertions and sufficient inventory for the stated obligations.
Unrelated validation policy cannot block an otherwise complete scan. Assess dimensions
independently and explain even clean results. If a necessary ownership rule is actually missing,
keep that dimension unassessed and identify the missing rule.

Score each cause once in its supported dimension. Distinct mechanisms can share
a remedy. Validation failures alone cannot establish boundary disorder. Coverage
gaps belong to Test. Keep defects without an assessed owner unscored.

**PR dimension (if changes exist):**
- Apply Auto Scope Detection (common.md)
- Scan for R2 (Change Propagation) and R1 (Cognitive Overload) in the diff

**Architecture dimension:**
- Gather context within the declared scope: inspect its module inventory, entry
  points, responsibilities and imports; identify what is complete versus omitted
- Draw a Mermaid graph TD from dependents to dependencies, labeling edge types and unknowns
- Scan for R5 (Dependency Disorder): circular deps, upward flows, fan-out > 5
- INCLUDE the Mermaid graph in output

**Debt dimension:**
- Scan for all six decay risks (R1-R6) across the declared scope, using its
  supplied ownership and change obligations
- Skip Pain × Spread scoring (use severity tier only)

**Test dimension:**
- Build the Test Suite Map (unit/integration/E2E counts)
- Scan for T1 (Test Obscurity) and T2 (Test Brittleness) in test files
- Check supplied explicit behavior obligations against that inventory for a
  demonstrated T5 protection gap; distinguish a complete inventory from an excerpt

### Step 2: Compute Dashboard Scores

Each dimension gets its own Health Score (base 100, same deduction rules from common.md).
Composite score = weighted average of dimension scores:

| Dimension | Weight | Rationale |
|-----------|--------|-----------|
| PR (code quality) | 0.25 | Only applies if changes exist; skip if no diff |
| Architecture | 0.30 | Structural issues have highest blast radius |
| Debt | 0.25 | Systemic but slower-moving |
| Test | 0.20 | Supporting signal |

Use one ledger and the configured strictness. Deduct only capped findings.
Assessed scores floor at zero before weighting and start at 100 even for clean
scans. Only PR without a diff drops its weight. Missing assessments suppress
the composite and their own scores without redistributing weights.

Inspect exposed capabilities and policy. Check direct host tools independently
of shell availability. Attempt any required scorer using its actual schema.
Record the result or precise failure. If absent, say so without claiming an attempt.

- When permitted and available use `score-ledger.md` (input, reconciliation,
  finalization and delivery). Use the supplied-ledger form for adjudicated capped
  severities lacking codes. Disclose unverifiable per-risk caps. Finalize the
  entire score-free draft below via the bundled helper or equivalent host scorer,
  then verify the exact report against the same ledger. Keep inputs, output and
  receipt. Correct validation errors from evidence and rerun. If execution fails,
  the ledger cannot be established or required tooling is unavailable, return
  evidence and ledger with incomplete status and no numeric composite.
- Text-only fallback only when execution is unavailable or prohibited and tools
  are optional. Before drafting compute deductions and scores, then multiply by
  integer weights 25/30/25/20. Sum products N over retained weight D (100 with PR,
  75 without). Check products and sum in reverse, round once half-up via
  `floor((2*N+D)/(2*D))` and verify the result lies within retained scores.
  Replace the placeholder with one `Composite Score:` line, a Dimension / Score /
  Deduction / Retained findings (IDs) table and exact products and fraction N/D.
  Label `Skipped (no diff)` and `Unassessed`. If assessment or arithmetic is
  incomplete use `Composite unavailable` with reason and omit the weighted
  calculation. Disclose that no tool verification occurred.

### Step 3: Output Dashboard

Reconcile evidence, statuses and scored IDs in both directions before finalizing.
Each scored finding has one owner and matching severity. Label unscored observations.
Check all prose for repeated totals. Use the template below in place of common.md's
standard report. Deliver the checked text block in place for text-only work.

On the tool path select the verified `finalReport` and return that entire string
unchanged including terminal
newlines, with no added prose. Re-finalize and verify any changed input. Use the
delivery helper in `score-ledger.md` when available to compare exact outgoing bytes
or assemble a structured field. Report transport limits in the draft. A receipt
cannot substitute for the report or prove downstream equality.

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

## Top Findings (max 5 across all dimensions)
[Standard Iron Law format, with Critical / Warning / Suggestion explicitly in each finding title, sorted by severity]

## Recommendation
[One paragraph: what to fix first, which dimension needs the most attention,
 suggest running the full individual skill for the worst dimension]
````
