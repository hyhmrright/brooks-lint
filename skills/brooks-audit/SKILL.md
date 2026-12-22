---
name: brooks-audit
description: >
  Audit architecture, module boundaries, layering and cycles using
  fourteen classic engineering books. Use onboarding mode for codebase tours.
  Do NOT trigger for: repayment ranking (use brooks-debt), PR review,
  overall quality dashboards or function-level refactoring.
metadata:
  opencode/slash: "true"
---

# Brooks-Lint — Architecture Audit

## Setup

For onboarding read only `onboarding-guide.md`. For diagnosis, defer Step 7
unless requesting or proposing a refactoring step.

Batch the checklist and guide below with root `.brooks-lint.yaml` and numbered
sources. Apply config first. Reuse reads and expand only for missing evidence.
From this skill directory use the equivalent of
`sed -n '1,60p;191,$p' architecture-guide.md` and `cat ../_shared/reading-plan.md`.
For Step 7 add lines 61–68 and 163–167. Add 69–136 for lifecycle,
binding or dispatch, 137–162 for failure or state, 168–190 for waits or patch
delivery. Read all of Step 7 for implementation or uncertainty.

For a disputed dependency A → B, optionally call `cycleThrough(edges, A, B)`
from `../_shared/checks.mjs` in Node. Supply directed module name pairs
from one active configuration and phase. Cite each edge in the returned
cycle. A null result excludes a return path only in that graph. Establish
the blocked change separately. Never combine incompatible build variants.

## Process

For onboarding follow only onboarding-guide.md. Skip the diagnosis steps,
scores and findings below.

**Scope:** if the user did not specify files or a directory, apply Auto Scope Detection
(`../_shared/common.md`) first.

1. Gather codebase context and draw the module dependency graph as Mermaid (Steps 0–1 of the guide)
2. Scan for each decay risk in the order specified (Steps 2–4 of the guide)
3. Run the Testability Seam Assessment (Step 5 of the guide)
4. Run the Conway's Law check (Step 6 of the guide)
5. Verify a proposed first refactoring step when one is in scope (Step 7 of the guide)
6. Assign node colors after all findings, then output using the Report Template from common.md — Mermaid graph FIRST, then Findings

**Mode line in report:** `Architecture Audit`
