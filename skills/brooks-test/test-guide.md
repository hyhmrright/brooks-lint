# Test Quality Review Guide — Mode 4

**Purpose:** Diagnose six test-space decay risks. Every finding follows the Iron
Law: Symptom → Source → Consequence → Remedy. Use `common.md` for severity,
scoring and output, and `test-decay-risks.md` for definitions and sources.

## Before You Start: Build the Test Suite Map

Map observed unit/integration/E2E files, approximate test counts, protected modules
and known runtime. Label excerpts and sampled areas; unknown inventory is not zero
coverage. Ratios and counts describe the supplied scope, not an ideal every project
must match. Read test bodies and relevant production contracts together. If source
is inaccessible, ask at most one focused question about the blocking fact; report
what remains unknown rather than inventing a suite-wide diagnosis.

For protection/brittleness claims, make the test's discrimination explicit:

| Check | Original | Relevant changed implementation |
| --- | --- | --- |
| Governing behavior | Required outcome | Preserved or violated, with input |
| Existing test | Pass/fail and assertion | Pass/fail and assertion |
| Proposed protection | Expected outcome | Expected outcome |

Use the compact comparison only where it proves the finding. Match the changed
implementation to the allegation: a contract-breaking production mutation tests
protection, a behavior-preserving transformation tests brittleness, and an injected
assertion failure tests runner failure propagation. Equivalent failure injections
are acceptable for the last claim but do not prove a production coverage gap. Cite the affected
assertion and mark results as executed or statically predicted. Keep this witness
in the final report. A useful extra test is not itself evidence of an existing defect.

## Analysis Process

### Step 1: Scan for Test Obscurity

Sample representative changed/high-risk tests, recording scope. Look for unclear
scenario/outcome names, hidden fixture state, oversized setup and failures that
cannot be localized. Show the actual interpretability cost. Multiple assertions
or no message strings are not inherently obscure when failure output is precise.

For T1, check whether the failure location and local literals already
identify the scenario and expected result. A generic name alone in a
single self-explanatory assertion needs evidence of actual ambiguity
before scoring. Retain findings when setup or competing scenarios hide intent.

### Step 2a: Scan for Test Brittleness

Identify a concrete behavior-preserving transformation that fails an existing
test. The original and transformed versions must preserve public outputs, side
effects and contractual interactions. Compare both test outcomes and cite the
assertion coupled to the implementation. A private rename can prove brittleness;
a changed contractual interaction cannot. Recommend an observation that accepts
both equivalent implementations while still detecting a meaningful regression.
Use the T2 severity guide after establishing the consequence.

### Step 2b: Scan for Mock Abuse

Reuse the sampled test bodies. Trace what is real, what is replaced and what the
assertions observe. Mocking the subject can conceal a required effect; demonstrate
that effect and the false pass. An interaction assertion is appropriate when the
interaction is the contract. Large setup, many mocks and test-only accessors are
inspection cues, not automatic defects or Critical severity. Distinguish a T4 blind
spot from T2 brittleness; do not deduct twice for the same cause and remedy.

### Step 3: Scan for Test Duplication

Identify repeated setup or assertions that encode the same decision and create
coordinated maintenance. Distinct unit/integration/E2E checks may protect different
failure boundaries despite using the same scenario. Show why sharing a helper or
removing a duplicate preserves readable intent and required coverage. Apply the T3
severity guide only after establishing harmful duplication, not from counts alone.

### Step 4: Scan for Coverage Illusion and Architecture Mismatch

For **T5 Coverage Illusion**, use two passes over the same working inventory.

**Replay before drafting.** When Node and execution are allowed, follow
[witness.md](witness.md) to run the bundled calculator on supported paths.
Compare the translation against the source, especially caller constants,
casts and split delimiters. If unavailable or outside its vocabulary, do
the same checks manually and disclose the limit. Keep discovering other
behaviors even when one example fails verification.

**Establish the baseline first.** In the suite map show the original
expected and actual values for each distinct assertion path used as evidence.
Start at the test call. Substitute the helper result back into the complete
caller expression, retaining constants, parentheses, conversions and final
guards. For example, if a billed amount is `(usage + 4)/4 + fee` with integer
division, zero usage and zero fee still produce `(0 + 4)/4 + 0 = 1`.
**Before reporting a failing test**, show the fully reduced arithmetic
with numbers in place of calls. For integer division, check the result
backwards. For a nonnegative dividend and positive divisor require
`dividend = quotient × divisor + remainder` with `0 ≤ remainder < divisor`.
A dividend equal to the divisor gives one, even when the original input
was zero. Reconcile this result with the suite map. If the results disagree,
leave the baseline unresolved and unscored. A failing or unresolved baseline
cannot prove a surviving change.

1. **Discover in contract order.** For each obligation, visit decisions in
   source order. Give each guard, update and return its own row keyed by
   location and observable effect. Keep repeated conditions at different
   sites separate. Record which assertions protect each row. For a guard,
   try bypassing it and changing its selected outcome separately. For an
   update, try skipping it or changing one operand. Keep going after the
   first gap. Prefer plausible mistakes in existing operators, operands
   and returns. Avoid inventing special cases to evade individual inputs.
   Mark sampling limits in the map.
2. **Recheck in assertion order.** For each proposed change, start from the
   original source and apply that change alone. Recompute both sides of
   every relevant assertion, including shared helpers used to build the
   expected value. Record the first check that catches it. Revisit every
   row without a disposition before grouping findings in Step 5. Keep
   surviving examples from both passes. When earlier evidence is available,
   finish fresh discovery first, then recheck each unmatched witness against
   today's source and assertions. Record what caught or invalidated it, or
   retain it under its obligation. Silence in a later pass settles nothing.

**Before deducting for T5**, apply the caller and sibling checks in
[behavior checks](../_shared/behavior-checks.md) to the traces above. Keep
helper and caller duties separate. For retries or overlap check the Test oracle. A sibling veto
covers every spelling of that edited line at that site and revision. Recheck
remaining edits. Deduct once per gap with a supported escape, never per input.

**Numeric boundaries.** Work in the implementation's types. For each cutoff,
write down the nearest reachable value below, at and above it in the allowed
domain. Calculate the compared expression after conversions, truncation,
rounding and overflow. For a derived limit, work back to candidate inputs
and substitute them forward. Mark unreachable equality explicitly. Do not assume every
result is reachable. For example, consecutive nonnegative integers 5 and 6
give 8 and 10 for `2 + n + n/3` with integer division. Neither gives 9.

**Prove the branch outcome.** For each reported guard edit, show a short
trace in the evidence. Substitute the same input into both predicates,
evaluate the typed operands first, then show truth value, selected arm and
final result. For example, suppose a queue returns `x` if `x > k` and `k`
otherwise. Change the condition to `x > k - 1` with `k = 8`.

| x | Original | Changed |
| --- | --- | --- |
| 7 | 7 > 8 is false → k = 8 | 7 > 7 is false → k = 8 |
| 8 | 8 > 8 is false → k = 8 | 8 > 7 is true → x = 8 |

Discard both witnesses. In the integer domain without overflow only equality
can switch arms here, and the arms agree there. Try moving the threshold
the other way. At 9, `9 > 8` returns 9 but `9 > 9` returns 8. Recheck the
scope and tests before claiming a gap.

**Walk a schedule from its first input.** Include early returns, the first
ordinary band and the default. For each row in the suite map record:

- **Entry and exit.** Start with the last legal input on one side and
  the first on the other. Move the cutoff one step each way separately.
  For an isolated equality case, also try widening it to consume its
  nearest legal neighbor, even if deleting the case fails a test.
- **Value.** At the first reachable input in each band, hold the guards
  fixed and change the returned value by one in each legal direction.
  Check an interior input as well when one exists. Follow shared helpers
  on both sides of the assertion.

Record caught, equivalent, surviving or unresolved for each direction.
Keep both surviving witnesses even if they belong in the same finding.

Within each obligation, first check explicit regression warnings in source
comments and non-obvious guards. Recreate the precise shortcut they warn
against and derive a valid input that defeats it. If the shortcut still gives
the right answer, discard that input and isolate the condition it misses.
In the Test Suite Map, give each in-scope regression warning's distinguishing
input and the assertion that catches the shortcut or the surviving gap. Mark
unresolved warnings explicitly when the evidence falls short.

At API boundaries, check whether switching representations or call forms
could cause literal data to be interpreted as instructions. Choose a value
that distinguishes the forms.
Verify every clue against the contract and implementation before testing it
against the assertions below. A comment alone establishes no gap.

When the implementation accumulates a result across inputs, list the
updates that can change the final answer. Reverse two unequal inputs. Try
keeping the first value when a later one should replace it. Check for a
test where that update actually changes the expected result. Reaching a
comparison alone does not protect both directions.

For an exact set of accepted strings, compare the normalized inputs with
the words actually asserted. Try a missing word, a fragment, an accepted
word inside a longer string, an unlisted synonym and mixed case. Check both
edges and the exact result type. Follow each branch through normalization
and discard cases already covered or allowed by the contract. For example,
a parser that intentionally trims spaces need not reject a padded token.
Only report an independently supported gap with a concrete surviving change.

Challenge the rejection path independently for each accepted outcome.
For a closed vocabulary, try an unlisted synonym from another convention
for each side. Check whether a more permissive parser could silently
convert it instead of returning the required error or fallback. Compare
prefix, suffix and fragment acceptance separately. An example rejected
by both versions proves nothing. Group alternate spellings that need
the same fix. For a factory, trace the actual runtime input through the
returned action, including the value in a dataset or wrapper.

When a result depends on text length or position, identify the promised
unit. At an exact boundary, compare counting bytes, Unicode code points
and UTF-16 code units. Choose a character that separates each plausible
pair. A multibyte example can still occupy one UTF-16 unit. Check each
relevant counter separately. Preserve the original input except for the
distinguishing character and trace the visible result. Discard unsupported
unit assumptions and changes that leave the result identical.

For operations on every occurrence, trace one input with two matches of the
same kind and another with two different kinds. Compare processing only the
first match overall, the first of each kind and every match. A mixed input
can catch the first shortcut while missing the second. Check which matches
share a single operation and which use separate passes. Trace actual match
order, including any initial or anchored match. Verify both versions' outputs
on the witness and the strongest existing assertion.

Check each required postcondition independently. Seed fields and metadata
with nondefault values so that reset and retention differ. Compare the
returned result and the original object's state after the call. Trace what
comparisons actually observe, including fields they ignore.

Then probe predicates, defaults and parsing rules. Hold one condition fixed
while crossing another's boundary, including conditions exercised separately
but never together.

Build the first pass directly from the source. Enumerate accepted alternatives
one at a time, then try bypassing each rejection guard with an input that
passes every later check. Trace exactly which portion reaches each helper
before predicting an exception. For a numeric transformation that separates
magnitude from sign, pair positive and negative inputs at the same magnitude.
Cross each supported sign with each independent non-default option, keeping
the option visible in the result. Check exact thresholds separately.

When an option selects a different implementation, compare both paths on an
input where the option's own trigger is absent. Which other behavior must stay
the same? Keep that behavior active and remove neighboring conditions that
could independently produce the expected result. Check whether the alternate
path could wrongly require one of those conditions and still pass the suite.

**Final output check.** Replay the exact edit and input written in the
finding, including the selected source occurrence. Trace both versions to
the final observable return, error or state. Check the explanation against
the arithmetic too. For integer division, name the dividend, divisor and
quotient at the witness and at any test claimed to mask it. For example,
`7/8` yields zero while `8/8` yields one. Neither divides by zero.
A later guard can mask a branch difference. If the outputs agree, discard that witness and try the next
legal input. If the original already violates the contract, separate that
defect from a future regression. Discard changes caught by any direct or
indirect check in scope. For each surviving gap, show both outcomes and the
smallest assertion that passes the original and fails the change. A missing
combination or hardcoding to fit examples alone proves no gap.

For stateful transformations, trace the state entering each step and what
that step emits. Check equality at slice boundaries and distinguish the
original input from already transformed data. Preserve case, empty strings,
trailing separators and the result type. If the exact output is uncertain,
state the observable difference you can establish and mark the rest unresolved.

**Independent verification (only when requested).** Freeze scope and discovery
candidates. Make each independent failure understandable in any order with a
concrete witness input and the exact change when available. Withhold prior
judgments, grades and actual suite verdicts until reconciliation. Check the
contract, current behavior and scoped assertions afresh. Record evidence for
each candidate in the map and mark it already present, caught, unresolved or
proven to escape. Grade proven gaps using Step 5. Distinguish loss of a required
result or documented option meaning from limited characterization of an
unspecified convention or presentation detail. For disputed severity, cite
the governing contract and leave the grade unresolved and unscored if the
evidence cannot settle it.

When execution is requested and authorized, run trusted code only in fresh
temporary copies. Test each change in a grouped claim separately against
the same passing baseline. Record both outputs for one distinguishing input
and rerun the same scoped tests. Cite the failed assertion for a caught
change. For repeated runs, use the [measured obligation workflow](open-reviews.md#recheck-with-measured-obligations)
to bind the runtime and test snapshot, preserve caught controls and count
independent contracts once. A crash, timeout, missing test or indistinguishable output leaves
the check unresolved.

For requested repeated reviews, collect each discovery pass independently.
See [open reviews](open-reviews.md) for optional Python and Go AST maps,
the T1–T6 review ledger and evidence-based partial rechecks. For an explicit
source-inventory experiment, freeze the implementation questions first and
retain missing or disputed dispositions for follow-up. Use source
sites as navigation aids only. Preserve the raw score spread and compare
per-issue deductions even when every score hits zero. Report the actual
deduction and points beyond the floor. For independent reports without
labels, use the optional semantic grouping workflow in open reviews.
Keep uncertain groups unscored. Check which obligations appeared only
once before deciding whether discovery has stabilized.
Keep a union of the proposed changes, including those found only once.
Cross-check that same list in different orders without exposing vote counts.
Report open discovery and prompted verification separately. An agreement
about a supplied list cannot establish that the list is complete.

At reconciliation, prefer matching observations and scoped assertion evidence
over even unanimous predictions. Compare both outputs exactly for each
input, setup and change. If the predicted output was wrong but a real
difference survives, correct the example and reassess the obligation using
the measured values. Discard caught claims and regrade surviving
gaps against the contract. Record disagreements and new leads separately.
Count each supported gap once. Explain unresolved checks and omit the score
when verification is incomplete.
This step grants no permission to delegate or run code.

If only an excerpt is available, a proven local blind spot stays local; do not claim
whole-suite absence. Missing input/coverage obligations remain unresolved. An input
precondition is not a new validation duty. If failure propagation itself is under
review, trace assertions, catches and runner exit separately from parser/business
correctness; clarify whether that check is required to signal failure.

For changed legacy behavior with established missing protection, recommend
characterization before editing: capture current behavior and explicitly label it
as observed, not necessarily correct. Source: Feathers, *Working Effectively with
Legacy Code*, Ch. 13: Characterization Tests.

For **T6 Architecture Mismatch**, relate the test level and runtime to required
feedback and seam boundaries. The 70/20/10 pyramid is a heuristic, not a quota.
Measured slow feedback, absent required characterization or avoidable integration
cost needs a concrete consequence; distinguish intentional integration coverage.
Follow the T6 severity guide and `common.md`: runtime alone does not establish
Critical. Source: Meszaros, *xUnit Test Patterns*, Slow Tests.

### Step 5: Apply Iron Law, Output Report

For requested comparisons on a fixed T5 inventory, keep its score separate
from the complete review. Freeze the preset, source, tests, reviewed
obligations and their measured examples before checking. Use the read-only
`scripts/score-inventory.mjs` with the input format in `inventory.md` when
available. Report the inventory digest, per-round scores, spread, rejected
claims and unresolved evidence. Keep discoveries outside the frozen scope
visible for the next revision. Never use a fixed score as the Health Score
of a wider review or infer stability from matching totals alone.

Before scoring, build a working inventory from the reviewed paths. For each
independently changeable decision record the required behavior, setup, call,
original and changed result, and the assertion that would catch the change
(or why none does in scope). Include covered and unchanged controls. Reconcile
the inventory against the suite map so a second path cannot disappear when
examples are grouped.

**Check independence before counting.** For two suspected gaps,
first identify the contract decisions. Multiple inputs exposing the same
missing rule with the same fix are examples of one gap. For a schedule,
use one finding per unprotected transition with its adjacent input pair.
Attach both shifts to it. Keep a separately changeable band value under
its own rule when an interior check distinguishes it from the transition. For distinct
decisions, apply each change alone and check both assertions against it. When
each change fails its own assertion while the other still passes, write
two separate findings. For example, suppose a tariff is 3 below 10 units
and 5 otherwise. Extending the first rate through 10 breaks the check at
10 but preserves 9. Raising that rate to 4 breaks 9 but preserves 10.
Report the transition and the rate separately, even in one table-driven
test. In contrast, two spellings of the same cutoff error that break the
same checks for the same reason belong together.

**Key compound predicates by the required decision.** For supported
methods run the compound replay in witness.md before grouping. The
calculator derives the edge from the comparison and the pair decision
from the changed component or limit. Compare with the contract. Keep
every tuple of one supported decision in the same finding, even when
the edits have different distinguishing inputs. Before counting
mutations of a multidimensional range check, write one row for each
axis and side, plus the empty-range rule. For each lower edge substitute
another origin. For each upper edge change the origin and the extent
separately. Keep both surviving substitutions on that upper-edge row
when the contract specifies one endpoint. Equal fixture values can hide
errors on several edges. A shared fixture does not make them one rule.
Check zero extent independently on each axis, including the value returned
on early exit. A removed guard can be redundant even when the return is
underprotected. Do not charge a row without a surviving counterexample.

For optional limits applied to a pair, check each output component under
each limit, including limits beyond both components and limits that should
leave the pair unchanged. Probe replacing zero with a nonzero default as
well as skipping the operation. When zero and absence are equivalent for
all legal inputs, describe the observable failure of a wrong default.
Do not claim omission itself fails. Check crossed bounds separately.

Compare the required behavior, cause and corrective assertion when the
checks overlap. A shared line, equal output or equal severity alone cannot
decide grouping. Keep disputed splits unscored. Finally walk the inventory
in source order. Map every proven gap to one finding, keeping all distinct
supporting examples there. Check for dropped rows, edits outside the requested scope or format, and duplicate charges
before totaling.

**Check the entire rule before grouping.** For an indexed selection, probe
the starting position, stopping condition and stride independently, then
empty input. For a schedule, try the last legal input even when the last
band contains a tested point. For a numeric formula, check the starting
value, growth and rounding separately in every branch. Retain a witness
for each exposed term. If the contract only requires an exact result per
branch, group those witnesses under that branch's result. Split distinct
contract guarantees (such as a separately specified rate and fixed fee)
when independent checks distinguish them. Never derive the number of
findings from the number of literals.

For clipping, test each transition from outside and inside, then change
the in-range return with both guards intact. For periodic outputs test
reduction across multiple periods, wrap decisions on both sides of each
cutoff and the unchanged middle return. Preserve signed remainder rules.
Probe each axis with unequal origins and extents. For optional bounds
separate zero from absence and test conflicting bounds in both orders.

**Reconcile by behavior.** Keep a stable key for each independent contract
decision and observable result within this scope. Compare keys in both
directions across discovery passes, before looking at totals. If a key
vanishes, retry its earlier witness against all controls. Restore supported
gaps, record why any others were refuted, and leave unresolved losses visible.
For supported scalar predicates, use the typed decision AST in `witness.md`. Check
each comparison independently with the others permitting the path.
Include both signs for signed operations where legal. Trace the final
observable return after any threshold move. Check a second step when
equality masks the first. Compare prior exact tuples via `history`
even if the decision counts match. Finish source replay with `--joint`.
For supported functions, start with a fresh source replay over the full
finite domain. Keep the returned keys and exact tuples for comparison.
Check both directions at each cutoff, the value within each band, the
last legal input, comparison width and both return widths where applicable.
For tokenization, distinguish relative input, empty input, repeated and
trailing separators and truncation. Compare against the prior keys only
after this pass. An exclusion for one edit cannot close the entire behavior.
A new spelling or input for the same failure can replace a witness without
losing the behavior. Preserve distinct decisions even on one line. Run the
report check in `witness.md` on supported examples. Resolve every discrepancy
before copying the findings and single score line into the report.

**Publish only the final witness.** Reconstruct each finding from the checked
rows. Read each example in isolation, including any structured evidence.
If the trace disproves a proposed result, delete the entire example from
the finding. Replace it only with an independently checked edit and its own
trace. Never leave a stale example followed by a correction. If none survive,
drop the finding and recompute the total. Keep negative controls in the map
without formatting them as findings. Preserve requested machine-readable
syntax exactly, including the first character inside each code span.

When comparing reports, list added and lost obligations
even if the totals match.

Justify severity in the Consequence with the affected
behavior and evidence of its reach. For T5, explain which contract boundary a
regression can cross undetected (normally Warning), or what protection remains
and why the added check has limited impact (Suggestion). Apply the shared
Critical threshold and project overrides.

Grade by the impact of the violated obligation. A small example can expose
a missing guarantee. Loss of a required reset, retained field or unchanged
input normally warrants Warning when it escapes. Check whether the
contract guarantees the result's subtype. An unspecified subtype convention
needs a concrete, limited protection benefit for Suggestion.
Leave unsupported expectations unscored.

Use the standard Report Template with `**Mode:** Test Quality Review` and a
`**Scope:**` line naming the reviewed tests and obligations. Put the Test Suite
Map immediately before `## Findings`. For each retained finding, include its obligation,
original/changed comparison, scoped consequence and smallest corrective check.
State decisive missing facts without scoring invented duties. Keep novel supported
findings even if they differ from an expected example; do not claim execution
without records or equate passing finite checks with exhaustive correctness.

Omit the score for onboarding, skipped runs and incomplete reviews. For a
completed review, use the bundled read-only scorer when available and permitted:

```text
node <skills-root>/brooks-health/scripts/score-dashboard.mjs score <preset> [severity ...]
```

Resolve `<skills-root>` to the parent of this skill directory. Pass the configured
strictness (default `balanced`), then one lowercase title severity per active
finding in final report order. For a clean review, stop after the preset and
state that no findings remain. Copy the returned `**Health Score:** N/100`
line unchanged after Scope and the optional Config line. If execution is
unavailable or disallowed, subtract the same deductions in `common.md` from
100 with a floor of zero. Recompute whenever findings or severities change.
