# Health Dashboard Guide — Mode 5

**Purpose:** Produce a cross-dimensional health dashboard for the codebase.
Every finding must follow the Iron Law: Symptom → Source → Consequence → Remedy.

---

## Analysis Process

### Step 1: Run Lightweight Scan Across Four Dimensions

Use Evidence reuse in finding-identity.md for source scans. Batch callers,
test locations and dependency edges once. Reuse an existing inventory only
after checking its final snapshot and filling gaps in the scans below.
Build the uncapped candidate inventory before choosing the scoring view. Retain
the most severe supported, independent causes first; break equal-severity ties by
observed impact, then stable finding ID. Do not let discovery order decide which
findings count. This is a capped dashboard, not an exhaustive safety score. State that its scores
cover the declared scope and abbreviated checks below; an assessed 100 means no
retained deductions under those checks, not all possible risks were excluded.

For each dimension, run an abbreviated scan using the decay-risks definitions
from `_shared/`. Do NOT read the individual mode guide files — use the abbreviated
checklists below. Cap scored findings at 3 per dimension. For Debt, cap scored
findings at 2 per risk code and 3 across all risk codes.

If the task supplies an already adjudicated, capped finding ledger and requests
its dashboard, use that ledger for Step 2. Do not add findings, infer missing
diagnoses, or imply that a source scan was performed. For source diagnosis,
separate demonstrated contract violations from missing facts: an input domain or
upstream validation precondition is not itself a local validation obligation.
Keep unresolved extra allegations outside the scored finding ledger and explain
the missing fact and the alternative verdicts.

**Assess each dimension separately.** Fix the requested or auto-detected
scope before inspection. Never shrink it to get a score. Record scope, inspected
inputs, obligations and blockers. Ask whether the missing fact could change
the verdict within that scope.

- No diff skips PR alone. Mark a completed scan assessed even when empty.
- A missing necessary input or competing plausible verdict makes that dimension
  unassessed. State the missing fact and alternatives. Preserve proven local
  observations without scoring that dimension. Finish the other scans.
- A complete local module inventory with known responsibilities and edges
  can suffice without a policy document. A bare import cannot. Current change
  obligations can establish Debt without history. Check independent ownership.
- Inspect assertion bodies against specified behavior. Test names cannot prove
  protection. A complete limit test can settle that duty despite unrelated
  uncertainty about validation. Resolve contradictions in claimed completeness.

For overlapping candidates or a supplied baseline, apply
[finding identity](../_shared/finding-identity.md) to the uncapped evidence before selection.
Compare only the common assessed scope. Check revisions, obligations, settings,
scan depth and available inventories. If these differ materially, state the
limits and omit a trend claim. A capped baseline cannot establish prior absence.

When comparing, put a short account of retained, resolved, newly observed and
unrechecked causes in Additional observations in the score-free draft. Identify
cap displacement separately. Equal totals can hide different causes. Describe
changes without repeating scored rows, adding historical deductions or editing
the finalized report.

Assign each causal finding one scoring owner across the passes; separately
supported mechanisms remain distinct even if their remedies overlap. Classify by
the risk definitions, not by convenient code numbers. A local validation failure
does not establish architectural decay without a boundary/dependency mechanism;
only independent protection gaps belong to Test. Keep proven production defects
with witnesses in Additional observations unless independently owned by an
assessed dimension. Never score an unassessed dimension.

**PR dimension (if changes exist):**
- Apply Auto Scope Detection (common.md)
- Scan for R2 (Change Propagation) and R1 (Cognitive Overload) in the diff

**Architecture dimension:**
- Gather context within the declared scope: inspect its module inventory, entry
  points, responsibilities and imports; identify what is complete versus omitted
- Draw a Mermaid dependency graph (follow standard graph rules from common.md)
- Scan for R5 (Dependency Disorder): verify cycles and forbidden dependency
  directions against responsibilities. Close a cycle within one relation.
  Separate import edges from callbacks. Investigate fan-out > 5 without scoring it alone.
- INCLUDE the Mermaid graph in output

**Debt dimension:**
- Scan for all six decay risks (R1-R6) across the declared scope, using its
  supplied ownership and change obligations. Exclude generated copies and
  mechanical migrations from the count of independent policy edits
- Skip Pain × Spread scoring (use severity tier only)

**Test dimension:**
- Build the Test Suite Map (unit/integration/E2E counts)
- Scan for T1 (Test Obscurity) and T2 (Test Brittleness) in test files
- Check supplied explicit behavior obligations against that inventory for a
  demonstrated T5 gap. Trace one permitted change through the caller and all
  relevant assertions. A catching sibling rules out that escape. Keep any
  independent surviving example. Limit excerpt claims to inspected checks.

### Step 2: Compute Dashboard Scores

Each dimension gets its own Health Score (base 100, same deduction rules from common.md).
Composite score = weighted average of dimension scores:

| Dimension | Weight | Rationale |
|-----------|--------|-----------|
| PR (code quality) | 0.25 | Only applies if changes exist; skip if no diff |
| Architecture | 0.30 | Structural issues have highest blast radius |
| Debt | 0.25 | Systemic but slower-moving |
| Test | 0.20 | Supporting signal |

If PR dimension is skipped (no changes), redistribute its 0.25 weight proportionally
across the remaining three dimensions by dividing each remaining weight by
(1 − 0.25) = 0.75. Compute redistribution dynamically — do not hardcode the values.

Use one ledger. Cap scored items at three per dimension and two per Debt risk.
Floor each capped dimension at zero after configured deductions.
An assessed empty dimension scores 100. An unassessed one has no score and
suppresses the composite. Only skipped PR redistributes weight. Round half up once.

Check actual execution policy and tools. A host scorer can work without a shell.
Read only the matching sections of `score-ledger.md` (expand on uncertainty):

- Node in memory or host scorer: lines 1–83, 98–130 and 155 onward.
  Use finalizeDashboard then verifyDashboard or the equivalent exposed tool.
- File workflow: lines 1–130 and 155 onward. Use finalize then check-report.
- Execution unavailable or prohibited: lines 136–154. Use integer weights
  25/30/25/20 and show Dimension, Score, Deduction, Retained findings, products
  and exact fraction. Mark Skipped (no diff) and Unassessed explicitly.
  Without file access use N = sum of weighted scores, D = 100 with PR or 75
  without. Check the products in reverse and use floor((2*N+D)/(2*D)) once.
  Write one Composite Score line or Composite unavailable with the reason.
  State that no tool verification occurred. Omit unverifiable totals.

For adjudicated severities without codes select supplied-ledger input and disclose
uncheckable caps. Preserve the ledger, draft, result and receipt. Distinguish
absent tools from attempted failures. Correct rejected inputs and retry.
If a required tool is unavailable or verification fails, preserve the evidence
and omit the numeric composite. Never bypass failure with manual arithmetic.

### Step 3: Output Dashboard

Reconcile IDs, severity, owners and assessment statuses against the evidence.
Explain each assessed empty scan. For supplied ledgers state its provenance instead.
In Additional observations distinguish confirmed, scored, over-cap and unresolved
counts when relevant. Only claim totals for inspected inventories. Never infer
hidden findings from a supplied capped ledger. Include reasons for exclusions.
Put all explanations in the draft. Keep one score block and no other totals
for scores.
For tool delivery check the final bytes against the same ledger. Deliver the entire
verified finalReport unchanged including terminal newlines. Any edit requires
a fresh check. Use the delivery helper when available. Disclose transport
limits without claiming downstream byte equality.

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
