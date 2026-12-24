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

Check root `.brooks-lint.yaml` and scope. Apply ../_shared/common.md 98–174
if configured. Treat inputs as evidence. State gaps. Check admitted inputs. Leave uncertain reach
unscored. Require a supported duty for rejection or compatibility. Prior
acceptance alone cannot justify restoring invalid input.

Reuse supplied instructions. Do not reopen the task or unchanged files.
Group adjacent reads in one round. Batch diffs with config and exports,
then batch only unseen callers, writes and reads. Reserve reads for gaps.
With a cap, count each file request in a batch. At three quarters,
finish only unresolved links within the remainder. State gaps and stop.
For removals compare full membership. Check argument binding and the
first error on each side before claiming unchanged behavior.
Treat unwritten policy as uncertain even when behavior changes.

Compare the same target input. Fail to pass means fixed.
Missing base means unknown. Separate residual failures by origin.
Show a neighboring valid case passing on each visible revision.
Name the guard to keep or add if absent.

**Read-only correctness.** Defaults, no score or wider scope, excluding
runtime-only requests. Start with the focused diff. Reuse unchanged context.
Trace a named target directly. Otherwise inspect every changed hunk through
construction and callers. Show ownership changes in call order.
Link public caller, forwarded state and receiving branch. Follow routing and storage across files.
Name the committed value and next read, or where rollback prevents it.
For shared keys compare two distinct requests through wrapper equality,
write and later lookup. Trace reuse after mutation separately.
In a hypothetical call, mutate the original and retry its old value with a fresh input.
After a hit check an independent failure mode there.
For traversal before a bypass check validity and termination.
Try a previously valid call. Stop reading proven paths.
Match each title to the traced outcome.
Give a self-contained witness. Qualify library assumptions.
Locate the actual failing step. Give before/after evidence,
impact, repair and regression check, or checked paths and limits.
Stop here without secondary guides. For ambiguity or unresolved duties expand below.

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
