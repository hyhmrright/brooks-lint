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

Reuse supplied instructions and evidence. Do not reopen files already
in the prompt. Group adjacent reads. Revisit only gaps or contradictions.

For patch attribution lead with one verdict for the same target input.
Fail to pass means fixed. Separate residual failures and their origin.
Missing base means unknown. For focused attribution show a neighboring
valid case passing on each visible revision. Retain fixes. Name the guard to keep or add if absent.

**Read-only correctness.** Under defaults with no score or wider scope
(excluding runtime-only requests), start with the focused diff. Reuse unchanged context.
Trace a focused target directly. For open review inspect
every changed hunk. Trace changed assumptions through callers and construction.
For shared state show where
ownership changes, who writes and who observes it across files in call order.
After a hit, check an independent failure mode at the same step.
For new traversal before a bypass, check termination as well as validity.
Try a previously valid call and a nearby control. Stop reading a path once proven.
Separate inherited failures. Match each title to the traced outcome.
Give locations, before/after evidence, impact, repair and a regression check,
or checked paths and limits. Stop here without secondary guides.
For ambiguity about scope or an unresolved duty continue below.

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
For other reviews only, stop when settled. For design candidates, shared state, cross-module edits,
complex boundaries or doubt batch pr-review-guide.md and
../_shared/behavior-checks.md before judgment.

## Process

1. Trace scope, origin and behavior (Step 1).
2. Check enabled risks (Steps 2–6) and local protection (Step 7).
3. Apply the Iron Law and Report Template. Keep severity words in titles.
   Custom output uses common.md.

**Mode line in report:** `PR Review`
