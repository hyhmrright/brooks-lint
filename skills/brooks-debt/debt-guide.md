# Tech Debt Assessment Guide — Mode 3

**Purpose:** Identify, classify, and prioritize technical debt within the requested boundary.
Every finding must follow the Iron Law: Symptom → Source → Consequence → Remedy.

---

## Evidence Gathering

Inspect the selected modules and available change history first. If evidence is
still insufficient and interaction is available, ask the one question most likely
to change prioritization.

1. "Which part of the codebase takes the longest to modify for a typical feature?"
2. "Which module do developers avoid touching, and why?"
3. "Which parts of the system have the fewest tests and the most bugs?"
4. "Is there a module that only one person fully understands?"

After one answer, proceed. Do not ask more than one question.
If no answer is available, proceed with available evidence and note
which areas could not be assessed.

---

## Analysis Process

Work through these four steps in order.

### Step 1: Full Decay Risk Scan

Scan for all six decay risks in scope. Use the whole project only for an unbounded
assessment. List every finding before scoring any of them. This prevents anchoring on early findings and missing systemic patterns.

For each risk, look for:

**Cognitive Overload:** Are there widespread naming problems, deeply nested logic, or
excessively long functions spread across many modules?

**Change Propagation:** Which modules cause the most ripple effects when changed?
Are there modules that everyone must modify when adding a new feature?

**Knowledge Duplication:** How many times is the same concept implemented independently?
Is the domain vocabulary consistent across the codebase?

**Accidental Complexity:** Are there architectural layers or abstractions that add no value?
Is the infrastructure overhead proportional to the problem being solved?

**Dependency Disorder:** Are there dependency cycles? Does domain logic depend on infrastructure?
Are there modules with no clear layering position?

**Domain Model Distortion:** Is business logic in the right layer?
Do code names match business names? Are domain objects anemic?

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
  *(e.g., "nobody wants to touch the billing module because it always breaks something")*
- 2: This area is noticeably slower to work in than the rest of the codebase
  *(e.g., "adding a field takes 2–3x longer here than elsewhere")*
- 1: This is a quality issue but not currently causing active pain
  *(e.g., "inconsistent naming, but we always know what we mean")*

**Spread score (1–3):** How many files, modules, or developers does this affect?
- 3: Affects 5+ modules or all developers on the team
  *(e.g., "every new feature touches the God class in core/")*
- 2: Affects 2–4 modules or a subset of the team
  *(e.g., "the auth and notification modules are tightly coupled")*
- 1: Isolated to one module or one developer's area
  *(e.g., "legacy parser that only one person maintains")*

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

After scoring, classify each finding as intentional or accidental:

**Intentional debt** — a conscious shortcut taken to meet a deadline, with the expectation
of paying it back. The team knows about it. It may be legitimate (a strategic prototype,
a known temporary workaround during a migration).

**Accidental debt** — degradation that accumulated without a deliberate decision.
If intent is unknown, label the classification as a prioritization assumption.
Avoid attributing motives to the team.

Mark each finding with `[intentional]` or `[accidental]` in the Debt Summary Table.
Intentional debt with no visible payback plan — no linked ticket, no code comment, no
documented decision — should be treated as accidental for prioritization purposes.
Focus remediation energy on accidental debt first; intentional debt at least has an owner.

### Step 4: Group by Decay Risk

Report findings grouped by risk type, not by file or module.
Grouping by risk reveals systemic patterns:
- "Change Propagation is systemic" → architectural intervention needed
- "Cognitive Overload is isolated" → localized refactoring sufficient

---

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
