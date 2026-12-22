# Tech Debt Assessment Guide — Mode 3

## Analysis Process

### Step 1: Full Decay Risk Scan

Scan R1–R6 before ranking. State sampling. For each burden trace owner,
extra work and strongest exception. Label observed changes with evidence,
required changes with their governing duty and hypotheticals as unscored.
Current obligations suffice without history. Inspect decisive patches only
for material uncertainty. Ask at most one blocking question if needed.

- R1 reconstruct hidden state or order beyond the local contract.
- R2 trace needless coordination or unrelated changes through one owner.
- R3 change one shared decision unilaterally. Show divergence and a precise
  comparison. Exclude re-exports, delegates and independent policies.
- R4 remove a layer while preserving isolation, migration and compatibility.
- R5 show a blocked substitution beyond allowed composition wiring.
- R6 trace caller work to enforce an invariant lacking an effective owner.

Apply the opening [finding identity](../_shared/finding-identity.md) rule before counting.

### Step 2: Score Each Finding with Pain × Spread

Cite factors independently. For co-change name revision and shared decision.
Exclude renames, formatting, generation and bulk migrations. Churn alone
cannot price work. Leave unsupported factors and products unknown. Tie
overlapping ranges. Vary uncertain leaders one factor by one supported step.
Report any tie or reversal and deciding evidence.

**Pain score (1–3)** — 1 limited friction, 2 noticeably slower changes,
3 active avoidance or frequent bugs on change.
**Spread score (1–3)** — 1 one module or developer, 2 two to four modules
or part of the team, 3 five or more modules or all developers.
**Priority** = Pain × Spread. Count independent manual changes, excluding
generated copies. For uncertainty enumerate supported pairs only. Bounds
may include impossible products. Never assign 5, 7 or 8.

| Priority | Classification | Action |
|----------|---------------|--------|
| 9 | Critical debt | Address in next sprint |
| 4 or 6 | Scheduled debt | Plan within quarter |
| 1–3 | Monitored debt | Log and watch |

Keep priority independent of severity and Health Score.

### Step 3: Classify Debt Intent

Use [intentional] or [accidental] only with a decision record or supplied
history. Otherwise use [unknown]. Note missing plans separately. Intent
alone cannot change priority.

### Step 4: Group by Decay Risk

Group by risk. Schedule individual findings by priority, deadlines, blocking
prerequisites and cost. Explain departures from rank. Count a shared migration
once. After each step replay the same change and price only remaining edits,
owners, checks, compatibility and upkeep. Drop redundant follow-ups. Moving
coordination into a helper alone saves nothing. For equal benefit prefer
smaller reversible steps. Break-even requires comparable measured units and
positive net savings. Compare remaining repetitions before retirement with
break-even. Defer when avoidable work cannot recover setup absent a binding
deadline. Reprice shared setup only once. Round setup divided by net savings up, else mark unknown.

## Output

Use the standard Iron Law template. Keep unknowns visible. Never schedule
by average. If requested average exact products only with known/total counts.
Report mixed intent and ties.

```
## Debt Summary
| Risk | Findings | Highest known (IDs) | Ranges | Unknown count | Classes | Intent |
|------|----------|---------------------|--------|---------------|---------|--------|
| R3   | 3        | 9 (D1)              | D2 2–4 | 1             | Critical debt, unresolved | mixed |

**Recommended next action:** [ID or tie, priority, prerequisite or authority,
smallest step and verification of lower coordination cost]
```
