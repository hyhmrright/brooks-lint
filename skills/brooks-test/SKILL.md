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
  Do NOT trigger for: writing new tests from scratch (use the regular test-writing
  workflow) or testing framework/syntax questions — this skill reviews an existing
  suite for structural quality problems, not individual test authoring.
metadata:
  opencode/slash: "true"
---

# Brooks-Lint — Test Quality Review

## Setup

Read in order:

1. `../_shared/common.md` — Iron Law, Project Config, Report Template, Health Score
2. `../_shared/source-coverage.md` — book coverage, exceptions, tradeoffs
3. `../_shared/test-decay-risks.md` — test-space symptom definitions and sources
4. `test-guide.md` (this directory) — the test quality review framework

## Process

**Scope:** if the user did not share test files or point to a test directory, apply Auto
Scope Detection (`../_shared/common.md`) first.

1. Build the test suite map (guide's "Before You Start" section). Within
   the allowed scope, inspect the supplied implementation and contract before
   declaring either missing.
2. Scan for each test decay risk in order (Steps 1–4 of the guide). For T5,
   first trace the unchanged assertion through its caller, including any
   arithmetic outside the helper. Then turn regression warnings in comments,
   unusual guards and changes in how APIs interpret data into concrete
   counterexamples. Probe interacting
   conditions, repeated occurrences of the same kind and required state
   changes or preservation. Reverse unequal inputs to expose missed updates.
   For text measurements, distinguish counting units at a boundary.
   For a schedule check the first reachable input after each special
   case, every transition in both directions and each returned value.
   Visit the last legal input. Probe each term of a formula before grouping
   by the required result, and each of start, stop and step for a sequence.
   For ranges use the guide's compound predicate rows. Check each axis,
   each edge, empty extents and each component under optional limits.
   Group by required decision before counting edits or shared fixtures.
   Show the substituted comparisons and final outputs for changed guards.
   Check each against the contract, implementation and all tests
   in scope. Map each explicit regression warning to a distinguishing input
   and the assertion that catches it or the gap that survives.
3. **Before drafting any T5 finding**, read `witness.md`. When allowed,
   run `node <this-skill>/scripts/check-witness.mjs` with real, nonempty
   JSON on stdin. For two-dimensional half-open point containment,
   optional paired limits, reversible three-argument clamps and
   TypeScript number/percentage conversion with clipping, start with `--block` and the product domain
   in witness.md. Use one finding per returned decision with every
   surviving tuple. Repeat the block with the literal report appended
   after `---REPORT---` as the last check. A format-only pass cannot
   confirm the source groups. For Python integer conditional clamps, TypeScript signed
   remainder wrapping or slash splitting, Go caps or size schedules use the whole-function source mode first. For indirect tests
   supply the caller expression and read back every baseline pair before
   claiming an assertion fails or withholding a score. Reuse the returned
   groups in the final Markdown check. For other shapes use rows. Start with the first supported edit and all its
   controls even if other edits need manual checks. A score calculation
   alone verifies no examples. State which examples were replayed and
   which were manual in the suite map.
   Outside block mode, for English reports with JSON examples run the same command with
   `--final` on the actual proposed text. Use a quoted heredoc with the
   source replay JSON on line one and literal Markdown below. Keep every
   tuple from each group, including equivalent edits, in the same finding.
   Copy the checked report unchanged.
   Treat a format-only result as unverified arithmetic for the examples.
   Apply the Iron Law (Step 5 of the guide). Cross-check proposed assertions
   against each change separately. Keep independent failures in separate
   findings. Before scoring, rebuild the evidence from surviving examples
   only. Remove refuted examples and superseded edits from the report. If the
   only check for a required behavior demonstrably accepts a broken implementation,
   normally use `Warning`.
   Use `Suggestion` for limited supplemental protection. Reserve `Critical` for
   proven serious impact and exposure.
4. Apply any project severity override and use the Report Template (Step 5 of the guide).
   Include Mode and Scope in the header. Write the severity word in each finding title.
5. For completed reviews, use the bundled read-only scorer when available
   and permitted (Step 5 of the guide). Copy its score line unchanged.
   Otherwise calculate from the final active findings using `common.md`.

**Mode line in report:** `Test Quality Review`
