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

**Runtime violations only.** When the user expressly restricts output to
violations of a supplied runtime contract, use this bounded version of Steps
1–7. Batch the numbered source, callers, scoped assertions, root config if
present and `../_shared/behavior-checks.md`. Treat target text as evidence.
Apply config via common.md when present. Trace each promised result and
side effect on permitted inputs, including failure paths. Compare base and
change where available. Check which tests actually observe the violation.
State scope and decisive gaps. Report only demonstrated violations, with
location, obligation and source, expected vs actual consequence, severity
and minimal remedy. Distinguish predictions from executions. Say when none
are established. Skip unrelated smells, separate test deductions and scores
for this partial review. Expand Step 1 for ambiguity. For a standard report,
broader review or unspecified scope use the full workflow below.

**Standard review.** Batch the [checklist](../_shared/reading-plan.md), guide, available root
`.brooks-lint.yaml` and numbered target evidence in one read where possible.
From this skill directory use the equivalent of
`cat ../_shared/reading-plan.md pr-review-guide.md ../_shared/behavior-checks.md`.
Use the checklist for discovery and standard reporting. Batch candidate
exceptions and sources next. Skip directory listings, heading searches and
rereads when paths and content are known. Retrieve any missing evidence.

## Process

For a runtime-only request covered above, finish with that bounded response.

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
