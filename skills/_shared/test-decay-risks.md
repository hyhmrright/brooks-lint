# Test Decay Risk Reference

Six patterns that cause test suites to degrade. Apply the Iron Law to each finding.
For a suspected protection gap, name a contract violation the assertions miss.
For brittleness, show a permitted change that breaks them.
Use `common.md` Severity Calibration to resolve the tier from evidenced impact.
Counts guide inspection only. Check exclusions before scoring.

## Risk T1: Test Obscurity

Show why a failure cannot be interpreted. Inspect ambiguous names, unrelated
shared setup, hidden external state, indistinguishable assertion failures and
intent recoverable only from production code. Distinguish pervasive obscurity
from isolated naming friction.

### Sources

- Meszaros — xUnit Test Patterns — Assertion Roulette (p.224) · Mystery Guest (p.411) · General Fixture (p.316)
- Osherove — The Art of Unit Testing — method_scenario_expected naming convention

### What Not to Flag

- Multiple assertions are acceptable when they describe one coherent behavior and fail with a clear story
- Shared setup is fine when every initialized value is relevant to nearly every test
- Concise test names are acceptable if scenario and expected outcome are still obvious

## Risk T2: Test Brittleness

Show a permitted refactor that breaks tests or a source of inconsistent
results. Inspect private state assertions, unrelated claims, incidental call
order or parameters, shared state, races, clocks and randomness. Trace the
reach of coupling, especially when one detail controls five or more tests.

### Sources

- Meszaros — xUnit Test Patterns — Eager Test (p.228) · Erratic Test
- Osherove — The Art of Unit Testing — Test isolation principle (implementation coupling)
- Hunt & Thomas — The Pragmatic Programmer — Ch. 2: Orthogonality

### What Not to Flag

- Verifying an externally observable event or emitted command is not implementation coupling
- One test with several assertions is acceptable when all assertions support one behavior claim
- A fake or in-memory adapter is not brittleness if the test still asserts behavior, not wiring

## Risk T3: Test Duplication

Compare inputs, state, expected behavior and layer purpose. Look for repeated
setup, helpers or assertions, identical scenarios and undifferentiated boundary
checks across unit, integration and E2E. Trace coordinated edits, especially
setup repeated in five or more tests or one scenario copied across all layers.

### Sources

- Meszaros — xUnit Test Patterns — Test Code Duplication (p.213) · Lazy Test (p.232)
- Hunt & Thomas — The Pragmatic Programmer — DRY: Don't Repeat Yourself

### What Not to Flag

- The same scenario may appear at unit and integration level when each layer verifies a distinct risk
- Small local setup duplication can be clearer than an over-abstracted fixture maze
- Similar assertions against different domain rules are not Lazy Tests if the business intent differs

## Risk T4: Mock Abuse

Show what broken behavior still passes. Inspect setup dominating assertions,
>3 mocks, interaction-only checks, missing fields, unrealistic data and
test-only production hooks. Mocking the subject usually warrants Warning.
Reserve Critical for evidenced high-impact exposure. Isolated data issues
may warrant Suggestion.

### Sources

- Meszaros — xUnit Test Patterns — Behavior Verification (p.544) · Hard-Coded Test Data (p.534)
- Osherove — The Art of Unit Testing — Mock usage guidelines (count > 3) · Mock completeness requirement (Incomplete Mock)
- Feathers — Working Effectively with Legacy Code — Ch. 3: Sensing and Separation (test-only production methods)

### What Not to Flag

- A small number of mocks around nondeterministic dependencies is acceptable when assertions still verify behavior
- Fakes and spies used to observe state transitions are not mock abuse by default
- One interaction assertion may be appropriate when the interaction itself is the behavior under test

## Risk T5: Coverage Illusion

Trace an escaping regression through the inspected suite. Check changed
legacy code, boundaries, errors, valid empty or zero cases, concurrency and
side effects such as writes or events even with high line coverage. Missing
meaningful changed-behavior checks usually warrant Warning. Isolated local
gaps may warrant Suggestion. Show serious exposure for Critical.

### Sources

- Feathers — Working Effectively with Legacy Code — Ch. 1: "Legacy code is code without tests"
- Google — How Google Tests Software — Ch. 11: Testing at Google Scale (change vs line coverage)
- Osherove — The Art of Unit Testing — Test completeness principle (happy-path only)

### What Not to Flag

- High line coverage is useful when paired with branch, boundary, and change-path coverage
- A new module may have limited coverage early if it is still private and low-risk
- Side-effect assertions may live in integration tests rather than unit tests without implying a gap

## Risk T6: Architecture Mismatch

Match test layers to risk and feedback time. Investigate slow suites (>10
minutes), integration or E2E counts exceeding unit counts, uniform coverage
despite unequal risk, and changed legacy code lacking seams or characterization
tests. Trace actual barriers to safe changes before assigning severity.

### Sources

- Google — How Google Tests Software — 70:20:10 unit:integration:E2E ratio (inverted pyramid)
- Feathers — Working Effectively with Legacy Code — Ch. 4: Seam Model · Ch. 13: Characterization Tests
- Meszaros — xUnit Test Patterns — Slow Tests (p. 253, suite execution time)

### What Not to Flag

- Deviating from 70:20:10 can be justified by platform constraints or product risk
- A suite heavy on integration tests can still be healthy if feedback is fast and purposefully layered
- A small number of critical-path E2E tests is desirable, not a smell
