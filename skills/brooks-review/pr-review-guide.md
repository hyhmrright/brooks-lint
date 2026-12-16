# PR Review Guide

Apply the Iron Law to supported findings. Skip generated output, reviewing authored
generators or config when targeted. Record sampling and exclusions. Prioritize changed
behavior, callers and protection without dropping checks based on size.

### Step 1: Establish the contract

Read relevant callers and tests. Distinguish omitted files from absent files.
For each defect, show the obligation and owner, a permitted input or sequence
distinguishing competing causes, expected vs actual effects through the calls,
and a minimal fix with a failing-before/passing-after assertion. Preserve unaffected
behavior. Mark execution vs prediction. For structural issues show a concrete
maintenance consequence. Keep witnesses in the report.

Never turn input preconditions into new duties. If competing contracts reverse
the verdict, show conditional outcomes unscored. Keep independent local findings.

### Step 2: Change Propagation

Trace one decision across unnecessarily coupled owners. Identify which owners
should change and which should stay stable. Feature breadth alone is insufficient.

### Step 3: Cognitive Overload

Identify the hidden state or reasoning burden behind complex flow, names or
constants. Counts and nesting only guide inspection.

### Step 4: Knowledge Duplication

Show a shared decision and coordinated change that could diverge. Exclude
independent policies with similar syntax.

### Step 5: Accidental Complexity

Weigh indirection cost against actual obligations. Show a simpler design that
preserves useful boundaries even with a single implementation.

### Step 6a: Dependency Disorder

For changed structure or imports, establish module roles and rules, trace the
offending edge or cycle and specify a replacement boundary.

### Step 6b: Domain Model Distortion

Check language and ownership against domain invariants. Identify the unprotected
invariant before criticizing a data record or utility.

### Step 7: Quick Test Check

Skip without production logic changes. Inspect protection including unchanged tests.

- T5 requires an established obligation and sufficient inspected inventory. Show
  a realistic escaping regression and proposed assertion outcomes on both versions.
  Do not infer gaps from unseen tests, finite examples or a suggested regression test.
- In changed tests check T4 for required behavior hidden by mocks (exclude contractual
  interactions) and T1 for hard-to-interpret setup or failure (consider runner output).
  Counts and missing messages alone prove neither.

Deduct separately only for independent consequences and remedies. Refer systemic
issues to brooks-test.

## Output

Use the common PR Review template. Name files and limits. Separate introduced
from existing behavior, leaving attribution open without a baseline. Rank by
severity and add a short fix order above five findings. Omit scan narration.
