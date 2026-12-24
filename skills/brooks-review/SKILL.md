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
if configured. Check admitted inputs. Leave uncertain reach unscored.
For changed policy cite a supported duty still violated. Prior acceptance,
old comments or missing aliases alone are insufficient.
Changed representation alone is a compatibility note. Require a broken duty.
Keep hypothetical plugin collisions conditional unless precedence is promised.

Reuse supplied instructions. Do not reopen them.
Group adjacent reads. Batch diffs with config once.
Read only unseen callers and state transitions. Reserve reads for gaps.
Capped correctness only. Use three batches including setup, max eight requests each.
Count each file request. Subtract used reads before dispatch. Discovery counts.
Split or drop excess. Third batch is final. Answer with gaps, no retries.
For removals compare full membership. Check argument binding and the
first error on each side.
Qualify unwritten policy. Restore behavior only in the mode that promises it.

Compare the same target input. Fail to pass means fixed.
Missing base means unknown. Separate residual failures by origin.
Show a neighboring valid case passing on each visible revision.
Name the guard to keep or add if absent.

**Read-only correctness.** Defaults, no score or wider scope, excluding
runtime-only requests. Start with the focused diff. Reuse unchanged context.
For inert edits make one local check with one unchanged call.
Stop unless metadata affects execution.
Else trace the target or every changed hunk through construction and ownership changes in call order.
Link public caller, forwarded state and receiving branch. Follow routing and storage across files.
Compare two distinct requests through wrapper equality for shared keys.
Trace the same failure across modules for a persistent backend.
Check implicit writes on ordinary fallback and explicit targets. Try absence and
a conflicting entry. Separate unreadable input from absence.
Name the writer, committed value and next read via a public caller after
reopen, or where rollback prevents it. Verify restored types.
Vary the owner and key independently through encoding and cleanup.
For reuse after mutation, mutate the original and retry its old value with fresh input.
After a hit check an independent failure mode in each changed branch.
For storage test both rejected writes and silent conversion on successful reads.
Report each as caller → writer → stored fields → reader or exact abort.
Prefer full chains over extra warnings.
Distinguish absent, empty and repeated values. Separate legal same-name
bindings from duplicate errors.
For traversal before a bypass check validity and termination.
Try a previously valid call through the last transformation on both sides.
Stop reading proven paths.
Follow exception handlers and wrappers to the public result.
Check compatibility shims before claiming a dependency fails.
If unseen, qualify the assumption. Match each title to the traced outcome.
Give a self-contained witness and dependency assumptions.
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
