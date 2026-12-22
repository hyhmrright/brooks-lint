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

Batch the following reads with the project configuration and known
target files where possible. Apply configuration first. Reuse prior
reads and fetch only missing evidence.

Use this short workflow for one numeric decision with explicit inputs
or bounded integer axes and scalar controls. Eligible bodies are a
Boolean return, scalar fallback alone, nested min/max or consecutive single-return guards
with a fallback. Verify caller transformations and all scoped assertions.
For this route read [numeric.md](numeric.md) before discovery. Keep its
caller, evidence and joint replay requirements through delivery. Expand to
standard review when the decision or its callers exceed that scope.

For ordinary reviews load replay.md only for T5 replay or a required host gate.

Batch the [checklist](../_shared/reading-plan.md), guide, available root
`.brooks-lint.yaml` and numbered target evidence in one read where possible.
From this skill directory use the equivalent of
`cat ../_shared/reading-plan.md ../_shared/behavior-checks.md` plus the selected guide sections.
Use the checklist for discovery and standard reporting. Batch candidate
exceptions and sources next. Skip directory listings, heading searches and
rereads when paths and content are known. Retrieve any missing evidence.

For a standard scan batch the core of `test-guide.md` with applicable rows
below. Expand as soon as new behavior appears. Read the full guide when
uncertain. The core always includes the baseline, postconditions, T6 and scoring. Use
`sed -n '1,123p;163,176p;216,224p;239,257p;305,324p;334,355p;379,385p;404,$p' test-guide.md`.

| Add for | Lines |
| --- | --- |
| Numbers, schedules, signs, ranges, optional limits or indexed selections | 124–162, 225–238, 356–378, 386–403 |
| Accumulation or order | 177–182 |
| Strings, vocabularies, factories, repeated matches | 183–215 |
| Guards, alternative implementations or options | 225–238, 356–378 |
| Requested verification, execution, repeat reviews or reconciliation | 258–304 |
| Fixed inventory comparison | 325–333 |

## Process

**Scope:** if the user did not share test files or point to a test directory, apply Auto
Scope Detection (`../_shared/common.md`) first.

1. Build the test suite map (guide's "Before You Start" section). Within
   the allowed scope, inspect the supplied implementation and contract before
   declaring either missing.
2. Scan for each test decay risk in order (Steps 1–4 of the guide). For T5,
   trace each assertion through its caller. Use the guide's applicable
   probes for regression warnings, guards, state, order, text and ranges.
   Check the original baseline and each isolated change against every
   relevant assertion. Bind any second detector to the same edit. Distinguish
   another exposed input from a separately broken guarantee. Keep outcomes
   per decision before grouping. Remove caught examples before scoring.
3. **Before drafting any T5 finding**, use the numeric.md excerpts for eligible
   numeric decisions. For other calculator paths read the opening and Final
   Markdown of `witness.md` with the applicable source or row sections.
   Load Decision AST for supported returns and guards. When allowed,
   run `node <this-skill>/scripts/check-witness.mjs` with real, nonempty
   JSON on stdin. Use `--block` for source discovery. Start with the
   decision AST in witness.md for returns and guarded decisions
   (including chained comparisons and signed remainder).
   When using the calculator, read [replay.md](replay.md) for mode selection, controls, proposals
   and delivery before discovery. Keep every surviving tuple. Preserve
   mandated groups in strict replay. Distinguish them from independent
   obligations and minimal new assertions. Report overlap without changing
   the required score. For ordinary manual reviews count independent gaps.
   Apply the Iron Law (Step 5 of the guide). Cross-check proposed assertions
   against each change separately. Keep independent failures in separate
   findings.
   Record unverified proposals separately. A passing example alone cannot
   establish group completeness. Before scoring, rebuild the evidence from surviving examples
   only. Remove refuted examples and superseded edits from the report. If the
   only check for a required behavior demonstrably accepts a broken implementation,
   normally use `Warning`.
   Use `Suggestion` for limited supplemental protection. Reserve `Critical` for
   proven serious impact and exposure.
4. Apply any project severity override and use the Report Template (Step 5 of the guide).
   Include Mode and Scope in the header. Write the severity word in each finding title.
5. Register any host gate before drafting. For source or explicit replay
   apply replay.md Delivery. Keep the last --joint check for English source
   reports and --final for explicit rows. Send accepted Markdown unchanged.
   Disclose blocked verification. Keep the Test Suite Map before Findings.
   Joint replay includes the scorer. Otherwise use the bundled read-only scorer when available
   and permitted (Step 5 of the guide). Copy its score line unchanged.
   Otherwise calculate from the final active findings using `common.md`.

**Mode line in report:** `Test Quality Review`
