---
name: brooks-review
description: >
  PR code review that surfaces decay risks, design smells, and maintainability
  issues with concrete Symptom → Source → Consequence → Remedy findings, drawing
  on fourteen classic engineering books.
  Triggers when: user asks to review code, check a PR, shares a diff or pastes
  code asking "does this look right?" / "any issues here?" / "ready to merge?",
  or asks for feedback on a function, class, or file.
  Also triggers when user mentions: code smells / refactoring / clean architecture /
  DDD / SOLID principles / Hyrum's Law / deep modules / tactical programming /
  conceptual integrity / Brooks's Law / Mythical Man-Month / second system effect.
  Do NOT trigger for: questions about how to write code from scratch, language syntax
  questions, framework/tool questions where no existing code is shared, or a
  standalone request to formally verify a function against a stated contract.
metadata:
  opencode/slash: "true"
---

# Brooks-Lint — PR Review

## Setup

Use the [shared reading plan](../_shared/reading-plan.md) for the references
below. Batch the guide, project configuration and known inputs where possible.

1. `../_shared/common.md` — Iron Law, Project Config, Report Template, Health Score
2. `../_shared/source-coverage.md` — book coverage, exceptions, tradeoffs
3. `../_shared/decay-risks.md` — symptom definitions and source attributions
4. `../_shared/test-decay-risks.md` — only for Step 7 when applicable (T5, T4, T1)
5. `pr-review-guide.md` (this directory) — the analysis process

## Process

**Scope:** if the user did not specify files or paste code, apply Auto Scope Detection
(`../_shared/common.md`) first.

1. Trace a reachable witness for disputed behavior, then scan for each decay risk in the order specified (Steps 1–6 of the guide)
2. Run the Quick Test Check (Step 7 of the guide) — skip for docs-only or non-production changes
3. Apply the Iron Law to every finding. Use `Warning` for a demonstrated, bounded
   correctness defect. Reserve `Critical` for proven serious impact and exposure.
   A supported local improvement with limited impact warrants `Suggestion`.
4. Apply any project severity override and use the Report Template from `common.md`.
   Write the literal severity word in each finding title, even when using a priority code.

**Mode line in report:** `PR Review`
