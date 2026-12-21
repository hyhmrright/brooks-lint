# Tech Debt Assessment Guide — Mode 3

**Purpose:** Identify, classify, and prioritize technical debt across the entire codebase.
Every finding must follow the Iron Law: Symptom → Source → Consequence → Remedy.

---

## Evidence Gathering

First use available code and history. If a material gap remains and interaction
is possible, ask at most one question about the hardest recent change and why.
Proceed with available evidence and label omissions if the user declines.

## Analysis Process

Work through these four steps in order.

### Step 1: Full Decay Risk Scan

Scan for all six decay risks within the requested scope; label sampling and omitted
areas. List every finding before scoring
any of them. This prevents anchoring on early findings and missing systemic patterns.

For each candidate, trace one real or required change. Name its owner, the
extra work, and a counterexample that would make the design reasonable.

| Risk | Evidence to seek | Check before retaining |
| --- | --- | --- |
| R1 Cognitive Overload | Reconstruct a change that requires tracking hidden state or distant ordering assumptions. | Can the local contract already explain the order? Length alone proves little. |
| R2 Change Propagation | Follow one requirement through owners forced to coordinate, or independent changes through one overloaded owner. | Exclude necessary consumer updates and mechanical regeneration. |
| R3 Knowledge Duplication | Change one copy of a shared decision and trace the resulting disagreement. | Check for independent policies and delegation below. |
| R4 Accidental Complexity | Sketch removal of a layer and identify the maintenance step saved. | Preserve required isolation, compatibility and migration duties. |
| R5 Dependency Disorder | Trace a forbidden edge or cycle and the concrete substitution, build or test it obstructs. | Check allowed wiring at the composition root. |
| R6 Domain Model Distortion | Locate an invariant and a path where misplaced ownership forces callers to reconstruct or bypass it. | Check whether another designated owner already enforces it for every path. |

When linking repeated observations across owners or passes, apply
[finding identity](../_shared/finding-identity.md) before counting findings.
A shared deadline or intent label cannot establish a shared cause.

For R3 name the shared requirement and show a one-sided change, its observable
effect and a runnable comparison or precise check. Label predictions. Exclude
re-exports, delegates and independent policies. Merge observations resolved
by one repair to one decision. Retain independently reproducible burdens.

### Step 2: Score Each Finding with Pain × Spread

If relevant history is available, inspect the patches behind co-changes.
Exclude formatting, renames, generated output and bulk migrations as signals
of recurring coordination unless the underlying obligation is demonstrated.
Cite a representative revision and the decision tying the edits together.
Commit frequency alone cannot establish Pain. Missing history does not
invalidate a burden demonstrated in the current source.

After listing all findings, score each one using observed change history, supplied
maintenance evidence or a concrete traced change obligation. Cite the basis for
each factor; file count alone does not establish frequency, effort or team impact.
If Pain or Spread cannot be established, mark that factor and the product `unknown`;
do not assign 1, invent a precise rank, or discard supported findings elsewhere.
If a bounded factor range is justified, show its priority range and leave overlapping
ranks tied pending the fact that distinguishes them. Do not manufacture estimates.

**Pain score (1–3)** — 1 limited friction, 2 noticeably slower changes,
3 active avoidance or frequent bugs on change.
**Spread score (1–3)** — 1 one module or developer, 2 two to four modules
or part of the team, 3 five or more modules or all developers.
**Priority** = Pain × Spread.

| Priority | Classification | Action |
|----------|---------------|--------|
| 7–9 | Critical debt | Address in next sprint |
| 4–6 | Scheduled debt | Plan within quarter |
| 1–3 | Monitored debt | Log and watch |

These are debt-work priority classifications, not finding severity overrides.
Assign each finding's severity under `common.md` Severity Calibration; a high
Pain × Spread score alone does not establish Critical impact.

### Step 3: Classify Debt Intent

Cite a decision record or supplied history for a deliberate shortcut
`[intentional]` or unintended erosion `[accidental]`. Otherwise mark `[unknown]`.
Missing plans do not establish origin. Note missing repayment plans separately.
Rank by observed pain and spread, then deadlines, prerequisites and feasible
cost. Intent alone neither changes priority nor blocks ranking.

### Step 4: Group by Decay Risk

Report findings grouped by risk type, not by file or module.
Use risk grouping for navigation, not scheduling: an average across a risk category
can hide the highest-impact individual item. Order the actionable findings first;
keep unknown priorities visible with the one fact needed to compare them.
For the leading items, separate priority from execution order. Link any
prerequisite to the finding it unlocks and explain why it must go first.
Give the smallest independently verifiable repayment, the remaining owners
afterward and a repeat of the traced change that would prove the burden fell.
For tied options compare one real change before and after each remedy.
Count independent decisions still edited and checks still coordinated,
including migration, compatibility and ongoing synchronization. Moving the
same edits behind a helper saves nothing. Prefer a smaller reversible step
when it removes the same burden. Give a break-even count only for comparable
measured costs and positive net savings per recurrence (round setup cost
divided by net savings up). Otherwise leave payback unknown. Keep Pain × Spread unchanged.

---

## Output

Use the standard Report Template from `../_shared/common.md`. Mode: Tech Debt Assessment.

After Findings, append a Debt Summary Table. Compute Avg Priority only from fully
known factors and show the known/total count alongside it; use `unknown` if none
are known. Do not replace unknown factors with zero or hide them in an average.
Mixed intent and priority classifications remain explicit, not forced into one label.

```
## Debt Summary
| Risk | Findings | Avg Priority (known/total) | Classification | Intent |
|------|----------|-------------|----------------|--------|
| Cognitive Overload      | N | X.X | Monitored/Scheduled/Critical | intentional/accidental/unknown |
| Change Propagation      | N | X.X | ... | ... |
| Knowledge Duplication   | N | X.X | ... | ... |
| Accidental Complexity   | N | X.X | ... | ... |
| Dependency Disorder     | N | X.X | ... | ... |
| Domain Model Distortion | N | X.X | ... | ... |

**Recommended next action:** [finding ID, evidence-backed priority or unresolved tie,
 smallest repayment step, required dependency/authority, and a check that it reduces
 the demonstrated coordination/change burden without coupling independent policies]
```
