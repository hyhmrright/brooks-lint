---
name: brooks-test
description: >
  Test quality review drawing on fourteen classic engineering books — with primary focus
  on xUnit Test Patterns, The Art of Unit Testing, How Google Tests Software, and
  Working Effectively with Legacy Code — that diagnoses structural problems in an
  existing test suite: brittleness, mock abuse, coverage illusions, slow execution,
  poor readability.
  Triggers when: user asks about test quality, shares test files for review, or
  expresses frustration: "tests keep breaking whenever I change anything", "our tests
  take forever", "tests pass but bugs still reach production", or "we have too many mocks".
  Do NOT trigger for: diff-only PR reviews (use brooks-review), writing new tests from scratch (use the regular test-writing
  workflow) or testing framework/syntax questions — this skill reviews an existing
  suite for structural quality problems, not individual test authoring.
metadata:
  opencode/slash: "true"
---

# Brooks-Lint — Test Quality Review

## Setup

Batch numbered tests, callers, implementation, contract and root config.
Apply config first. Reuse reads. For one Boolean return, scalar fallback,
nested min/max or sequential single-return guards with explicit inputs
or bounded integer axes and scalar controls, follow [numeric.md](numeric.md)
through delivery. Expand on unsupported callers or decisions.

Otherwise batch `cat ../_shared/reading-plan.md ../_shared/behavior-checks.md`.
For a standard scan batch the core of `test-guide.md` with applicable rows
below. Expand as soon as new behavior appears. Read the full guide when
uncertain. The core always includes the baseline, postconditions, T6 and scoring. Use
`sed -n '1,59p;99,102p;142,150p;165,169p;217,225p;235,246p;270,272p;291,$p' test-guide.md`.

| Add for | Lines |
| --- | --- |
| Numbers, schedules, signs, ranges, optional limits or indexed selections | 60–98, 151–164, 247–269, 273–290 |
| Accumulation or order | 103–108 |
| Strings, vocabularies, factories, repeated matches | 109–141 |
| Guards, alternative implementations or options | 151–164, 247–269 |
| Requested verification, execution, repeat reviews or reconciliation | 170–216 |
| Fixed inventory comparison | 226–234 |

## Process

1. Build the Test Suite Map. Trace contracts independently of test expectations.
   Distinguish production defects, wrong expectations and open questions
   even when tests pass (Before You Start and Step 4).
2. Scan all enabled risks (Steps 1–4). For T5 require a passing baseline.
   Replay each plausible isolated change against every relevant assertion.
   Seek independent obligations even after the first gap.
3. Before drafting supported T5 examples use
   `node <this-skill>/scripts/check-witness.mjs` when permitted. Read replay.md
   before discovery for modes, controls and Delivery. Read witness.md opening,
   applicable Decision AST, source or explicit rows, and Final Markdown.
   Register required host gates before drafting. Disclose blocked checks.
4. Reconcile and score (Step 5). Preserve every tuple and mandated group
   in strict replay. Use --joint last for English source and --final for
   explicit rows. Deliver accepted Markdown unchanged. Joint includes scoring.
   Otherwise use the bundled scorer when allowed or common.md.

**Mode line in report:** `Test Quality Review`
