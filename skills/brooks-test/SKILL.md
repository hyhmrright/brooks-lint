---
name: brooks-test
description: >
  Review existing tests and suites for obscurity, brittleness, duplication,
  mock abuse, escaped defects and slow feedback using fourteen classic engineering books.
  Include production failures exposed during test review.
  Do NOT trigger for: diff-only PR reviews (use brooks-review), writing tests
  from scratch or framework help.
metadata:
  opencode/slash: "true"
---

# Brooks-Lint — Test Quality Review

## Setup

Apply root `.brooks-lint.yaml` first. Reuse supplied task and guide.

Count duties exercised by assertions. Different obligations are mixed. Separate untested promises.
For ambient settings assume stated defaults, isolate and qualify. Never request them.
Only for missing data blocking a prediction (such as an omitted operand),
name the gap in the opening verdict. Ask the user for the original fixture explicitly
(inputs and expected results) before substitutes.
Separate a literal standalone error from missing fixture behavior.
Never infer hidden outcomes. Keep independent visible results.
Complete setup needs no request even for a wrong assertion. For library fallback predict the
unmocked result first under stated assumptions. Separate mocked probes.

**Inspection.** When execution is forbidden and only excerpt detection
is requested with defaults, no score and no verification, batch relevant diffs
with the asserted entry points and config. Read unchanged code once.
Skip seen branches and inactive options.
Under a cap include setup in three batches of at most eight reads each.
Subtract each request from the remaining budget before dispatch. Discovery counts.
Mark each dispatch 1/3, 2/3 or 3/3 internally. A listing alone spends 1/3.
Third batch is final. Answer with gaps, no retries.
Honor tighter host limits. Skip absent files.
Trace shared setup once for fresh predictions.
Respect the excerpt boundary and first uncaught error.

1. For complete inputs and one duty compare directly.
   Mixed or incomplete excerpts require a standard scan even for a cutoff.
   Use this inline scan only. Compare state across calls. Check fixture
   ambiguity, brittle expectations, misleading mocks, duplicated decisions,
   coverage gaps, wrong oracles and delayed or lost feedback.
   Skip all secondary guides for both inspection paths.
   For uncertainty, wider scope or verification use the full scan below.
2. Trace every assertion separately through final transformation.
   Reset setup and remove sibling assertions with their effects.
   Distinguish sequential results. On each side apply each guard in order.
   At limits check remaining space before consuming even empty items.
   Test exact fit and one step across. Reject a witness with equal outcomes.
   Verify the earliest failure and message across passes.
   Resolve deferred links. Check identity and value separately.
   Derive the verdict and table from final predictions. Remove contradictions.
   Correct wrong expectations first. Require a passing current baseline and
   failure for the stated reason. Keep a distinguishing assertion and a nearby
   control passing on both. Allow any conforming alternative.
   Stop after comparison, including after the standard scan.

**Full scan outside inspection.** Missing data, mixed duties, uncertainty or verification
bypass numeric shortcuts and require the standard guide below.

For one JS integer cutoff arrow with Boolean assertions
use [cutoff.md](cutoff.md) through delivery. For other Boolean returns, scalar fallback,
nested min/max or sequential single-return guards with explicit inputs
or bounded integer axes and scalar controls, follow [numeric.md](numeric.md)
through delivery. Expand on unsupported callers or decisions.

Otherwise read `../_shared/reading-plan.md`. Add behavior-checks.md for disputed behavior or T5.
For a standard scan batch the core of `test-guide.md` with applicable rows
below. Expand as soon as new behavior appears. Read the full guide when
uncertain. The core always includes the baseline, postconditions, T6 and scoring. Use
`sed -n '1,62p;84,87p;127,135p;150,154p;202,210p;220,231p;255,257p;276,$p' test-guide.md`.

| Add for | Lines |
| --- | --- |
| Numbers, schedules, signs, ranges, optional limits or indexed selections | 63–83, 136–149, 232–254, 258–275 |
| Accumulation or order | 88–93 |
| Strings, vocabularies, factories, repeated matches | 94–126 |
| Guards, alternative implementations or options | 136–149, 232–254 |
| Requested verification, execution, repeat reviews or reconciliation | 155–201 |
| Fixed inventory comparison | 211–219 |

## Process

1. Build the Test Suite Map. Trace contracts independently of test expectations.
   Distinguish production defects, wrong expectations and open questions
   even when tests pass (Before You Start and Step 4).
2. Scan all enabled risks (Steps 1–4). For T5 require a passing baseline.
   Replay each plausible isolated change against every relevant assertion.
   Seek independent obligations even after the first gap.
3. Before drafting supported T5 examples use
   `node <this-skill>/scripts/check-witness.mjs` when permitted. Outside cutoff.md read replay.md
   before discovery for modes, controls and Delivery. Use its witness.md ranges
   for source, or read explicit rows and Final Markdown for row replay.
   Register required host gates before drafting. Disclose blocked checks.
4. Reconcile and score (Step 5). Preserve every tuple and mandated group
   in strict replay. Use --joint last for source and --final for
   explicit rows or cutoff.md. Both check scoring. Under ## Findings start each tier with
   exactly `### Critical`, `### Warning` or `### Suggestion`, then e.g.
   `**[T5] Coverage Illusion — Title (Suggestion)**` for the last tier.
   Deliver accepted Markdown unchanged.
   Otherwise use the bundled scorer when allowed or common.md.

**Mode line in report:** `Test Quality Review`
