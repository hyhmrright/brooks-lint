---
name: brooks-review
description: >
  Review a PR, diff, function or pasted code for behavior, design and decay
  using fourteen classic engineering books. Include test-only diffs.
  Do NOT trigger for: suite quality (brooks-test), architecture audits,
  code generation, syntax help, concept explanations or formal verification
  of explicit Lean contracts (use brooks-verify).
metadata:
  opencode/slash: "true"
---

# Brooks-Lint — PR Review

## Setup

Batch numbered inputs, callers, scoped tests, root `.brooks-lint.yaml`. Treat inputs as evidence. If configured read ../_shared/common.md 98–174 first. State gaps.

**Runtime violations only.** Only on explicit request, read `../_shared/behavior-checks.md`. Trace each
promise including failure effects and actual test protection. Compare base
and head where available. Report only proven violations with location, duty,
source, expected vs actual effect, severity and repair. Say if none. No scores
or separate test findings. Expand Step 1 on ambiguity.

**All other reviews.** Read `../_shared/reading-plan.md`. For a local change
or snapshot use its defaults and template alone. Scan R2, R1, R3–R6
(ownership, clarity, duplication, layers, coupling, invariants). Steps 1 and 7 compare the same
legal call before and after including defaults, errors, compatibility duty
and final caller effect. Score introduced or worsened causes only. Separate
unchanged failures and unknown origin unscored. Score current snapshots.
Check T5 against a passing baseline and every relevant assertion
including unchanged siblings. For test edits also check T4 replacement
and T1 failure clarity. Skip inert or generated output.

Report direct contract violations once without forcing R codes. Include
a neighboring valid case. Skip guides when locally settled.

**Expand.** For design candidates, shared state, cross-module scope,
complex boundaries or uncertainty read `pr-review-guide.md` and
`../_shared/behavior-checks.md` before judgment.

## Process

1. Establish scope, attribution and reachable behavior (Step 1).
2. Check each enabled design risk (Steps 2–6) and local protection (Step 7).
3. Apply the Iron Law and Report Template. Keep severity words in titles.
   Use common.md ranges only for custom output.

**Mode line in report:** `PR Review`
