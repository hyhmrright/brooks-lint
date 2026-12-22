# PR Review Guide — Mode 1

**Purpose:** Diagnose decay in a diff or supplied files. Every finding follows the
Iron Law: Symptom → Source → Consequence → Remedy. Use `common.md` for severity,
scoring and report format; use the risk definitions for source attribution.

## Before You Start

Inspect authored inputs behind generated changes. Record sampling and exclusions.
For large diffs prioritize changed behavior, callers and protection. Size alone
neither establishes a problem nor excuses skipping a risk.

## Analysis Process

### Step 1: Establish the contract and a discriminating witness

Trace a legal input from the public caller to its final effect. Cite the owner's
obligation. Distinguish preconditions from validation duties. Use behavior-checks.md
for guards, state, defaults, concurrency and failures. Follow newly admitted values
through indexing and dispatch. Distinguish rejection, fallback, exception and success.

Replay the same witness on base and head under each applicable contract.
Hold external events fixed and compare allowed internal orders. Classify by evidence:

- Introduced if only head violates the obligation. Worsened requires added reach
  or impact. Show that delta before attributing a blocker to the patch.
- Unchanged failures belong separately as pre-existing. With no comparable base
  retain proven current defects with unknown origin. A new failing test alone
  cannot date the defect.
- Try the strongest caller constraint. Drop blocked witnesses and check other
  paths. If an unknown contract changes the verdict, state both outcomes unscored.

Show expected and actual effects, a competing explanation ruled out by the trace,
and the smallest repair with a before/after regression check. Label predicted vs
executed results. For structural risks show the concrete maintenance consequence.

### Step 2: Scan for Change Propagation

Compare affected entry points under the same requirement. Name who owns the
decision and trace each path to that owner. A delegate to one implementation
adds no second policy owner. Independent contracts can legitimately differ.

Trace which responsibilities must change together and why. Unrelated edits,
multiple business reasons and feature envy are cues. Retain R2 only when a
specific decision crosses boundaries unnecessarily; feature breadth or a large
file count alone does not establish coupling. State which owners would change
under the remedy and which should remain stable.

### Step 3: Scan for Cognitive Overload

Inspect long/nested routines, many parameters, unexplained constants and unclear
names. Identify the actual reasoning burden or hidden state needed to understand
the changed behavior. Count thresholds are cues; fluent chains, cohesive routines
and domain-required complexity are not defects merely for exceeding a number.

### Step 4: Scan for Knowledge Duplication

Look for the same decision encoded in multiple places, competing names for one
concept or parallel hierarchies. Establish shared ownership and a coordinated
change that would diverge. Similar syntax with independent policies is not enough.

### Step 5: Scan for Accidental Complexity

Inspect speculative abstractions, delegation-only layers and unused extension
points. Explain the indirection cost and the requirement a simpler design still
satisfies. One implementation alone does not disprove a useful boundary.

### Step 6a: Scan for Dependency Disorder

When imports or structure change, trace new cycles, domain-to-infrastructure
coupling and interfaces that expose unrelated obligations. Establish module roles
and dependency rules before scoring; a filename or import arrow alone is not a
violation. Show the affected edge and a scoped replacement boundary.

### Step 6b: Scan for Domain Model Distortion

Check introduced names, invariants and behavior ownership against the supplied
domain vocabulary. Data-only records or utility functions are not inherently
wrong; identify the invariant that the present owner fails to protect.

### Step 7: Quick Test Check

Check T5 for changed production behavior, including executable configuration.
For changed tests also inspect T4, T1 and T5 even without a production diff.
Compare removed assertions with remaining protection. Skip inert documentation,
metadata and generated output. Keep this check local to the change.

- **Coverage Illusion (T5):** inspect protection for changed behavior, including
  unchanged tests. Retain a gap only when an established obligation and inspected
  inventory support a meaningful escaping regression. Apply the caller and
  sibling [behavior checks](../_shared/behavior-checks.md) before retaining
  each escape. Show that regression and
  the proposed assertion's before/after outcome. Unknown other tests do not justify
  a separate missing-test deduction. A test suggestion for a code defect is not
  automatically another finding. Arbitrary hardcoding that fits finite examples
  is not sufficient evidence of an actionable gap. Source: Feathers, *Working
  Effectively with Legacy Code*, Ch. 1.
- **Mock Abuse (T4):** in changed tests, trace whether setup or mock interactions
  replace verification of the required behavior. Call assertions can be correct
  when the interaction itself is the contract; mock counts alone prove nothing.
  Source: Osherove, *The Art of Unit Testing*, mock usage guidelines.
- **Test Obscurity (T1):** show what failure or setup is hard to interpret. Multiple
  assertions or missing message strings alone are not enough when the runner
  identifies the failed expectation. Source: Meszaros, *xUnit Test Patterns*,
  Assertion Roulette.

Emit no test findings when protection is adequate. For systemic issues, recommend
`/brooks-lint:brooks-test`. Do not double-count one cause across production and test
findings unless each has an independently supported consequence and remedy.

## Output

Use the Report Template from `../_shared/common.md`, Mode: PR Review. Scope names
the reviewed files and limitations. Rank retained findings by evidenced severity;
if more than five remain, give a short fix order. Prefer a few complete causal
findings over a checklist of unproved smells.
