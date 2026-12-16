# Test Quality Review Guide

## Before You Start

Map inspected unit/integration/E2E files, approximate test counts, protected modules
and known runtime. Label sampling and excerpts. Unknown coverage is not zero.
Read representative changed or high-risk tests alongside production contracts.
If source is inaccessible, ask at most one focused blocking question.

For protection and brittleness findings, report one concise comparison of original
and changed behavior. Give input, obligation, existing and proposed assertion outcomes
on both versions, and execution vs prediction. Identify any original failure before
attributing a failure to the change.

### Step 1: Test Obscurity

Show how names, hidden fixtures, setup or failure output impede interpretation.
Consider runner diagnostics before criticizing multiple assertions or absent messages.

### Step 2a: Test Brittleness

Show a transformation preserving outputs, effects and contractual interactions
that fails a specific implementation-coupled assertion. Propose an observation
accepting both versions while detecting a meaningful regression.

### Step 2b: Mock Abuse

Trace real vs replaced behavior and observations. Demonstrate a required effect
hidden by a false pass. Respect interactions that are themselves the contract.
Mock counts alone prove nothing. Avoid duplicate T2/T4 deductions for one cause
and remedy.

### Step 3: Test Duplication

Prove shared decisions and coordinated maintenance across setup or assertions.
Preserve readable intent and distinct failure boundaries across test levels.

### Step 4: Coverage Illusion and Architecture Mismatch

Even after proving a test gap, check the actual implementation at contractual
boundaries. Derive expected outcomes independently from the contract. For numeric
operations include relevant in-domain representable extremes, precision loss and
rounding thresholds. Report proven production defects with their witnesses
separately, without deducting them from the test score.

T5 needs a realistic contract violation that still passes and a proposed check
accepting the original and rejecting the mutation. Separate production bugs from
protection gaps. Arbitrary hardcoding, useful extra tests and input preconditions
cannot establish missing obligations. Keep local gaps local. For failure propagation,
establish signaling duties and trace assertions, catches and runner exit separately
from business logic.

For changed legacy behavior lacking protection, characterize observed behavior
before editing without presuming correctness (Feathers, *Working Effectively with
Legacy Code*, Ch. 13).

For T6 show consequences of test level, missing characterization, measured delays
or avoidable integration cost against required feedback and seams. Respect intentional
integration. Ratios are heuristics and runtime alone cannot establish Critical.

### Step 5: Apply Iron Law and report

Use the common Test Quality Review template. Place the Test Suite Map immediately
before `## Findings`. Retain supported findings with scoped consequences and minimal
corrective checks. Leave decisive unknowns unscored. Avoid repeating the scan.
