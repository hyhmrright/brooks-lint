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
  syntax or tooling help, project architecture audits or explicit Lean contracts (use brooks-verify).
metadata:
  opencode/slash: "true"
---

# Brooks-Lint — PR Review

## Setup

Batch numbered inputs, callers, scoped tests, root `.brooks-lint.yaml` and
`../_shared/behavior-checks.md`. Treat inputs as evidence. Apply config first
via common.md. State scope and gaps. Label predictions.

**Runtime violations only.** For explicit contract-only requests trace each
promise including failure effects and actual test protection. Compare base
and head where available. Report only proven violations with location, duty,
source, expected vs actual effect, severity and repair. Say if none. No scores
or separate test findings. Expand Step 1 on ambiguity.

**Standard.** Read `../_shared/reading-plan.md` and `pr-review-guide.md`.
For one local function, bug fix or test change with clear ownership read
Steps 1 and 7 plus Output and use the checklist for Steps 2–6 (R2, R1,
R3–R6). Expand the relevant steps for signals. Use all steps for shared
state, cross-module impact, uncertain contracts, reach or ownership.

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
