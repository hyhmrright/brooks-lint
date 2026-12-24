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

Apply config first. Do not reopen a complete task or entry guide. Batch missing
numbered tests, callers, contract and implementation around the diff.

Choose the route before tracing. Different obligations such as type and
value even in one excerpt are mixed. A nearby control for the same duty alone is not mixed.
For uncertainty, mixed suites or verification continue below.
Only for missing data, leave those rows unscored. Request the original fixture explicitly from the user,
including inputs and expected results, before proposing substitutes. Ask directly in the opening verdict. Never infer hidden outcomes.
Keep independent visible results.
Missing data, mixed duties, uncertainty and verification require the
standard scan even for a cutoff. Skip numeric shortcuts in these cases.

When execution is forbidden and only excerpt detection is requested
with defaults and complete inputs for one duty, trace every assertion
with identical inputs on both versions. Identify a wrong assertion against the contract first.
Require a passing current baseline and a failure for the stated reason
to credit detection. Label predictions. Show a distinguishing assertion and a
nearby control passing on both. Limit claims to visible tests. Stop here for this route.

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

For inspection-only excerpt detection after the standard scan, skip
replay guides when execution and verification are out of scope. Report
each assertion separately with predicted outcomes, a distinguishing
assertion and a nearby control. Stop before replay or scoring only when
execution is forbidden and no verification or broader review is requested.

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
