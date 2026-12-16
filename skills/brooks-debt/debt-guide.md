# Tech Debt Assessment Guide — Mode 3

Apply the Iron Law. Inspect modules and available change history first. If
priority remains unclear and interaction is possible, ask at most one question
about the biggest source of change friction. Proceed with available evidence
and identify unassessed areas.

### Step 1: Full Decay Risk Scan

Scan R1–R6 across the selected scope, using the entire project only for unbounded
assessment. Inventory supported findings before scoring. Track repeated patterns,
affected ownership and concrete changes across modules.

For Knowledge Duplication, distinguish multiple owners of the same decision from
similar mechanics governed by independent policies. A re-export or delegate to one
authoritative implementation is not another owner. State the shared requirement
and a concrete one-sided change: what changes in one place, what remains unchanged,
and which observable result or required coordination demonstrates the burden.
Include a runnable comparison or precise checks when feasible, labeling predicted
outcomes honestly. Repeated syntax and the possibility of hypothetical future
divergence alone do not establish debt; keep optional consolidation unscored when
its maintenance obligation or benefit is not established. Do not couple unrelated
policies merely to remove visually similar code.

### Step 2: Score Each Finding with Pain × Spread

For each finding, cite the evidence for each factor. Distinguish observed
coordination costs from estimates. When history or team context is missing,
state the assumption behind the estimate and what would change it.

**Pain score (1–3):** How much does this slow down development today?
- 3: Developers actively avoid touching this area; it causes bugs on most changes
- 2: This area is noticeably slower to work in than the rest of the codebase
- 1: This is a quality issue but not currently causing active pain

**Spread score (1–3):** How many files, modules, or developers does this affect?
- 3: Affects 5+ modules or all developers on the team
- 2: Affects 2–4 modules or a subset of the team
- 1: Isolated to one module or one developer's area

**Priority = Pain × Spread** (max 9)

| Priority | Classification | Action |
|----------|---------------|--------|
| 7–9 | Critical debt | Address in next sprint |
| 4–6 | Scheduled debt | Plan within quarter |
| 1–3 | Monitored debt | Log and watch |

These are debt-work priority classifications, not finding severity overrides.
Assign each finding's severity under `common.md` Severity Calibration; a high
Pain × Spread score alone does not establish Critical impact.

### Step 3: Classify Debt Intent

Mark conscious shortcuts with a visible payback plan `[intentional]`. Prioritize
accumulated degradation and shortcuts without a documented plan as `[accidental]`.
Label unknown intent as a prioritization assumption. Address accidental debt first.

### Step 4: Group by Decay Risk

Group by risk across files and distinguish systemic from local burden.

## Output

Use the standard Report Template from `../_shared/common.md`. Mode: Tech Debt Assessment.

After Findings, append a Debt Summary Table. Compute each average from the
individual priorities in that group. For zero findings, use a dash for the
average, classification and intent. List both labels for mixed intent and
omit a repair recommendation when there are no supported findings.

```
## Debt Summary
| Risk | Findings | Avg Priority | Classification | Intent |
|------|----------|-------------|----------------|--------|
| Cognitive Overload      | N | X.X | Monitored/Scheduled/Critical | intentional/accidental |
| Change Propagation      | N | X.X | ... | ... |
| Knowledge Duplication   | N | X.X | ... | ... |
| Accidental Complexity   | N | X.X | ... | ... |
| Dependency Disorder     | N | X.X | ... | ... |
| Domain Model Distortion | N | X.X | ... | ... |

**Recommended focus:** [risks with highest average priority]
```
