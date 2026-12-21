---
name: brooks-debt
description: >
  Tech debt assessment that identifies, classifies, and prioritizes maintainability
  problems — helping teams build a refactoring roadmap — drawing on fourteen classic
  engineering books.
  Triggers when: user asks about tech debt, refactoring priorities, what to clean up
  first, or asks "why is this so hard to change?", "what should we fix first?", or
  "how do I justify refactoring to management?".
  Do NOT trigger for: server health checks, HTTP /health endpoints, Kubernetes probes,
  database health, or application uptime — "health" in those contexts is infrastructure,
  not code quality. Also not for single-function refactoring questions.
metadata:
  opencode/slash: "true"
---

# Brooks-Lint — Tech Debt Assessment

## Setup

Batch the [checklist](../_shared/reading-plan.md), guide, available root
`.brooks-lint.yaml` and numbered target evidence in one read where possible.
From this skill directory use the equivalent of
`cat ../_shared/reading-plan.md debt-guide.md ../_shared/finding-identity.md`.
Use the checklist for discovery and standard reporting. Batch candidate
exceptions and sources next. Skip directory listings, heading searches and
rereads when paths and content are known. Retrieve any missing evidence.

For ties or ranges optionally call `debtEstimate({pain, spread, setup, saved, upkeep})`
from `../_shared/checks.mjs` in Node. Supply each factor as 1–3 or [low, high].
Use measured integer units for setup and per-repeat gross savings and upkeep.
Omit unknowns. Read priority as inclusive bounds and breakEven as whole repeats.
Null means unknown. Do not order overlapping ranges by payback.

## Process

**Scope:** if the user did not describe the codebase or point to specific areas, apply
Auto Scope Detection (`../_shared/common.md`) first.

1. Scan for all six decay risks (Step 1 of the guide); trace change burdens and merge duplicate causes before scoring
2. Apply the Pain × Spread priority formula and classify debt intent (Steps 2–3 of the guide)
3. Group by risk and order repayments by prerequisites and evidence (Step 4 of the guide)
4. Output using the Report Template from common.md, plus the Debt Summary Table

**Mode line in report:** `Tech Debt Assessment`
