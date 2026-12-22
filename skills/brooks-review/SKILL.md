---
name: brooks-review
description: >
  PR code review that surfaces decay risks, design smells, and maintainability
  issues with concrete Symptom → Source → Consequence → Remedy findings, drawing
  on fourteen classic engineering books.
  Triggers when: user asks to review code, check a PR, shares a diff or pastes
  code asking "does this look right?" / "any issues here?" / "ready to merge?",
  or asks for feedback on a function, class, or file.
  Review a test-only PR within its diff. Route whole-suite quality to brooks-test.
  Do NOT trigger for: concept explanations (SOLID, DDD, refactoring), code generation,
  syntax or tooling help, project architecture audits or standalone formal verification.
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

**Standard review.** Batch the checklist and guide below with root `.brooks-lint.yaml` and numbered
sources. Apply config first. Reuse reads and expand only for missing evidence.
From this skill directory use the equivalent of
`cat ../_shared/reading-plan.md pr-review-guide.md ../_shared/behavior-checks.md`.

For a bounded local review use the same checklist and Steps 1–7. Batch only
the relevant callers and assertions. Expand for uncertain reach or ownership.
For quick answers keep one trace per cause and omit scan narration.

## Process

For a runtime-only request covered above, finish with that bounded response.

**Scope:** if the user did not specify files or paste code, apply Auto Scope Detection
(`../_shared/common.md`) first.

1. Trace a reachable witness for disputed behavior, then scan for each decay risk in the order specified (Steps 1–6 of the guide)
2. Run the Quick Test Check (Step 7 of the guide) — include test-only diffs, skip inert documentation and generated output
3. Apply the Iron Law to every finding. Use `Warning` for a demonstrated, bounded
   correctness defect. Reserve `Critical` for proven serious impact and exposure.
   A supported local improvement with limited impact warrants `Suggestion`.
4. Apply any project severity override and use the Report Template from `common.md`.
   Write the literal severity word in each finding title, even when using a priority code.

**Mode line in report:** `PR Review`
