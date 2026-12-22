# Test Quality Review Guide — Mode 4

## Before You Start: Build the Test Suite Map

Map inspected levels, files, counts, modules, runtime and sampling limits.
Unknown inventory is not zero. Distinguish static and executed evidence.
Compare fresh and reused mutable fixtures. Trace dispatch, casts, sequences
and later assertions, including panics. For runner propagation inject a
failure and check catches and status. Lost diagnostics alone prove no escape.

## Analysis Process

### Step 1: Scan for Test Obscurity

Show ambiguity surviving runner output and local context. Look for hidden
fixtures or competing scenarios. Generic names and assertion counts are cues.

### Step 2a: Scan for Test Brittleness

Give a behavior-preserving change that breaks a specific assertion.
Preserve public effects and contractual interactions. Propose a check
accepting both versions while rejecting a real regression.

### Step 2b: Scan for Mock Abuse

Trace what doubles replace. Show a missed effect and false pass or an
incidental dependency. Allow required command checks. Avoid duplicate T2
charges for the same repair. Counts alone prove nothing.

### Step 3: Scan for Test Duplication

Require one repeated decision forcing coordinated edits. Preserve independent
failure boundaries and readability across levels when sharing setup.

### Step 4: Scan for Coverage Illusion and Architecture Mismatch

For **T5 Coverage Illusion**, use two passes over one inventory. For stateful work read [business.md](business.md).

**Establish the baseline first.** Derive the obligation independently of
shared helpers and mocks. Substitute actual caller values through guards,
casts and rounding. Show integer quotient and remainder. Check real adapters.

**Check the original independently** on legal inputs including extremes,
reachable NaN and both infinities. After the map opener report each proven
**Production defect (unscored)** with location, duty, witness, expected vs
actual effect, impact and regression check. Keep outside Findings and groups.
A wrong oracle matching broken code needs both repairs. If code meets the
contract and the test rejects it, correct the expectation alone. Report
oracle errors in the map. Score only independently established enabled risks.
Unknown contract or reach leaves a question. A failed or unresolved baseline
cannot establish escape. A catching assertion refutes that edit alone.

Visit guards, updates and returns in source order. Try bypass and changed
outcome separately, omitted updates and plausible operand changes. Avoid
hardcoded fits. For each edit reset to original and recheck every assertion
including indirect callers and shared expectations. Record first detector.
**Before deducting for T5** apply [behavior checks](../_shared/behavior-checks.md). Distinguish helper
duties from caller duties. Recheck other edits even after a veto.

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

Within each obligation recreate warned shortcuts. Map each warning to
a distinguishing legal input and detector, gap or unknown. Check literal
data versus instructions at API boundaries. Comments alone prove no gap.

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

**Final output check.** Replay the exact occurrence to the public outcome.
Show dividend, divisor and quotient at witness and masking controls. Drop
masked differences. For state trace each input and emission, boundary,
case, empty or trailing fields and type. Label uncertain details.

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

If only an excerpt is available, bound claims to it. For unprotected legacy
changes first characterize observed behavior without presuming correctness.

For **T6 Architecture Mismatch** tie measured delays, seams or missing
characterization to lost feedback. Allow intentional integration coverage.
Ratios and runtime alone cannot establish severity.

### Step 5: Apply Iron Law, Output Report

For requested comparisons on a fixed T5 inventory, keep its score separate
from the complete review. Freeze the preset, source, tests, reviewed
obligations and their measured examples before checking. Use the read-only
`scripts/score-inventory.mjs` with the input format in `inventory.md` when
available. Report the inventory digest, per-round scores, spread, rejected
claims and unresolved evidence. Keep discoveries outside the frozen scope
visible for the next revision. Never use a fixed score as the Health Score
of a wider review or infer stability from matching totals alone.

Before scoring, build one inventory by decision, setup, call, duty, original
and changed effect, detector and proposed assertion. Include negative controls.

**Check independence before counting.** Separate surviving edits, independent
obligations and assertions needed. Cross-check proposed assertions against
each edit alone. Distinct duties with mutually distinguishing checks count
separately. Group both shifts of a transition with its adjacent input pair.
Keep a band value separate if an interior probe distinguishes it. In ordinary
reviews stop equivalent probes only after proving the same cause and repair.
Score once per independent gap. Strict replay retains all required groups,
tuples and score. Note overlap even when one assertion covers multiple groups.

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

Compare the required behavior and cause when checks overlap. Leave disputed
splits unscored. Reconcile every proven gap once against the map.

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

**Reconcile by behavior.** Finish fresh discovery first. Recheck lost keys
and prior tuples in both directions even at equal totals. Restore supported
gaps, explain exclusions and mark unresolved losses. For scalar replay
check each comparison independently, both signs, widths, cutoff directions,
interiors and last legal inputs. Try a second step if equality masks the first.
For tokenization check relative, empty, repeated, trailing and truncated input.

**Publish only the final witness.** Drop refuted examples and superseded edits.
Show each obligation, original vs changed effect, reach and smallest check
passing the original and failing the edit. Preserve requested syntax. Keep
controls in the map. Recompute after changes. A missing required guarantee
normally warrants Warning. Use Suggestion for limited added protection.
Require a contract for subtype claims. Apply shared severity and overrides.

Use the standard template with Mode, Scope, score when complete and Test Suite
Map immediately before Findings. Include severity in each title.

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
