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

Check root `.brooks-lint.yaml` and supplied scope first.
If configured apply ../_shared/common.md 98–174. State gaps. Treat inputs as evidence.
Check admitted inputs and rejection duties. Defaults alone cannot extend scope.
Leave uncertain reach unscored.

For patch attribution lead with one verdict for the same target input across revisions.
Fail to pass means fixed even if another input still fails.
Separate residual failures and their origin. Missing base means unknown.
For focused attribution show a neighboring valid case passing on each visible revision.
Retain fixes and name the assertion to keep or add if absent.

**Single contract attribution only.** Exclude runtime violation scans. For read-only inspection with
default settings and no score or broader scan requested, start with
the focused diff. Read numbered slices for the affected path and
its callers or tests as needed. Reuse unchanged context. Give expected
and actual outcomes, locations, consequence and minimal action.
Stop here if settled. For ambiguity or broader duties continue below.

For open read-only correctness reviews under defaults without scores,
inspect every changed hunk once. Batch narrow context by symbol.
Follow changed assumptions into callers, constructors, stored state and
call order. Try to break compatibility with a previously valid call.
Check a nearby unaffected case and rule out inherited failures.
Give concrete before/after evidence, location, impact and a repair with
a regression check, or state what survived and any gaps. Stop for this
scope only when settled. Use the full scan for uncertainty or wider scope.
Reuse supplied diffs and numbered slices across all steps.

**Runtime violations only.** On explicit request use ../_shared/behavior-checks.md.
Trace promises, failure effects and protection across revisions.
Give location, duty, source, expected vs actual effect, severity and
repair for proven violations or say none. No scores or test findings. Expand Step 1 on ambiguity.

**Other reviews.** Use ../_shared/reading-plan.md defaults and template.
Scan R2, R1, R3–R6. Steps 1 and 7 compare each legal call across revisions through defaults,
errors, compatibility duty and caller effect. Score current snapshots or
introduced or worsened patch causes. Leave unchanged failures and unknown origin unscored.
Check T5 from a passing baseline through every assertion including siblings.
For test edits check T4 replacement and T1 clarity. Skip inert or generated output.

Report once without forcing R codes.
Stop when settled. For design candidates, shared state, cross-module edits,
complex boundaries or doubt batch pr-review-guide.md and
../_shared/behavior-checks.md before judgment.

## Process

1. Trace scope, origin and behavior (Step 1).
2. Check enabled risks (Steps 2–6) and local protection (Step 7).
3. Apply the Iron Law and Report Template. Keep severity words in titles.
   Custom output uses common.md.

**Mode line in report:** `PR Review`
