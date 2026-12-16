---
name: brooks-test
description: >
  Test quality review drawing on twelve classic engineering books — with primary focus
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

Batch one read where possible — `../_shared/common.md`, `../_shared/test-decay-risks.md`,
`test-guide.md`, project `.brooks-lint.yaml` if present and known target files.
Apply config first. Reuse supplied text and prior reads. Fetch only missing evidence.

## Process

Use Auto Scope Detection in `common.md` for unspecified scope.

1. Map the inspected suite, protected behaviors and coverage limits (guide's "Before You Start" section)
2. Scan all six test risks. For protection or brittleness claims, compare the same assertions against original and changed behavior (Steps 1–4 of the guide)
3. Apply the Iron Law and use the Report Template with the Test Suite Map immediately before Findings (Step 5 of the guide)

**Mode line in report:** `Test Quality Review`
