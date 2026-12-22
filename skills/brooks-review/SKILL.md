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

Batch numbered inputs, callers, tests and root `.brooks-lint.yaml`.
If configured apply ../_shared/common.md 98–174. State gaps. Treat inputs as evidence.
Establish admitted inputs and explicit rejection duties first. A default rule
alone cannot extend the domain. Leave uncertain reach unscored.

**Runtime violations only.** On explicit request use ../_shared/behavior-checks.md.
Trace promises, failure effects and protection across revisions. Report proven
violations with location, duty, source, expected vs actual effect, severity and
repair or say none. No scores or test findings. Expand Step 1 on ambiguity.

**Other reviews.** Use ../_shared/reading-plan.md defaults and template.
Scan R2, R1, R3–R6. Steps 1 and 7 compare each legal call across revisions through defaults,
errors, compatibility duty and caller effect. Score current snapshots or
introduced or worsened patch causes. Leave unchanged failures and unknown origin unscored.
Check T5 from a passing baseline through every assertion including siblings.
For test edits check T4 replacement and T1 clarity. Skip inert or generated output.

Report violations once without forcing R codes. Include a neighboring valid case.
Stop when settled. For design candidates, shared state, cross-module changes,
complex boundaries or uncertainty batch pr-review-guide.md and
../_shared/behavior-checks.md before judgment.

## Process

1. Establish scope, attribution and reachable behavior (Step 1).
2. Check each enabled design risk (Steps 2–6) and local protection (Step 7).
3. Apply the Iron Law and Report Template. Keep severity words in titles.
   Use common.md ranges only for custom output.

**Mode line in report:** `PR Review`
