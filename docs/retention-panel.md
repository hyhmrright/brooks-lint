# Retaining executable witnesses across reviews

The [previous panel](ledger-panel.md) found that equal totals could hide
different misses. This experiment separates three questions.

- Does a previously reported example still reproduce on the pinned source?
- Did a new reviewer independently find that edit?
- How much does the score vary before any historical evidence is added?

## Evidence retention

Collect each matched input and output pair from the expanded Backoff and
Scule arms and all four ledger rechecks, including the additional edits.
Keep every source, round and finding reference. The historical denominator
therefore includes report-informed examples. Deduplicate by repository,
commit, entry point, duty, exact change, arguments and both outputs.
Rebuild temporary snapshots with verified file digests and execute the
original tests, the unchanged program and every reviewed edit again.

An edit stays in the review queue only if at least one witness reproduces.
A missing input, scope change, failing test or changed outcome prevents
that witness from carrying forward. Report individual failures even if
another example preserves the same edit. Array order has no bearing on
the match. A new commit requires revalidation outside this same-revision
experiment.

| Scope | Reproduced edits | Reproduced witnesses |
| --- | --- | --- |
| Backoff | 20/20 | 62/62 |
| Scule | 13/13 | 23/23 |
| Retry-go | 6/6 | 7/7 |
| Defu | 4/4 | 4/4 |

These are reproducible output differences on test-surviving edits. Contract
relevance and the specific repair still need review. One example can
distinguish several edits. Reproduction earns no new discovery credit or
additional deduction.

## Blind protocol

Nine isolated Codex sessions (gpt-6.1-terra, low reasoning) used the guide
at 1a8d381. Three sessions per project saw source candidates, scoped tests
and the typed witness format. They did not receive edits, historical
findings, expected outcomes or target scores. Defu is a known scope.
The Go geometry and JavaScript rounding projects are new. All three use
the unchanged grouping and scoring implementation from #91. The default
Health Score stays unchanged.

The Defu adapter distinguishes a missing iterator from an own false
value. The previous format used false for absence. The adapter can now
construct objects from another realm, a null-rooted prototype and class
instances. Only fresh private prototypes can receive inherited properties.
The probe budget covers 126 combinations. Go uses 100 ordered interval
pairs with exact tolerances and noncanonical empty intervals. Rounding
uses 330 combinations of rule, scale and value. Negative zero travels as
the string `"-0"` to survive JSON serialization.

A blocked control pairs an edited output with an input where it differs
from the original even though upstream tests already catch that edit.
Counting these outcomes exercises stale evidence rejection. The same
edit can contribute many correlated inputs. This check cannot measure the
false-positive rate of all natural-language findings.

## Results

Spreads use the maximum minus minimum across three reviews. Probe
spread uses three overlapping subsets of pre-generated inputs. The
combined experiment retains unmatched deductions. No historical hits
were added to the blind counts or scores.

| Scope | Blind union | Raw spread | Probe spread | Combined scores | Combined spread |
| --- | --- | --- | --- | --- | --- |
| Defu | 8/15 | 21 | 5 | 55, 55, 60 | 5 |
| Geo | 7/7 | 0 | 0 | 65, 65, 60 | 5 |
| Round-to | 2/7 | 25 | 0 | 25, 15, 5 | 20 |

On the nine common distinguishable Defu edits the prior recheck found
four and fresh discovery found three. Replaying edit 9 (accepting a
Module prefix) recovers it in the separate queue. Five new edits were
found in the larger catalogue. Wrong original outputs dropped from five
to zero. The Geo reports all scored 60 before grouping, yet the third
missed a noncanonical empty interval found by both earlier reports.

The retention filter rejected all 169 blocked examples across eight
edits. Five Geo examples had outputs matching only blocked edits in the
catalogue. That alone cannot refute the reports. A separate local check
ran all r1 tests with each reported change in isolation. All five passed
(raising epsilon to 1.1e-15, narrowing empty argument recognition to the
canonical value or length at most −1, and relaxing each endpoint to
1.2 times epsilon). Keep them pending. No claim about overall false
positive rates follows from the control count.

Thirty rounding examples were outside the initial catalogue. A follow-up
added 19 edits covering rescaling, exact integers, rule forwarding,
precision, signs and tie handling. The same reports hit 18/23 surviving
edits on that larger catalogue. Deductions of 105, 95 and 105 become
scores of 0, 5 and 0. The five-point spread hides a ten-point deduction
range. The experiment now withholds a pass whenever any score reaches
the floor or a review is incomplete. The rounding result fails both
before and after expansion. Test new catalogues on unseen scopes before
considering any scoring change.

## Reproduction

Use the trusted clones in the [ledger setup](ledger-panel.md), plus geo
and round-to at the commits in `evals/codex/retention-projects.json`.
Use Node 26, Go 1.27, Python 3.13 and Vitest 3.2.4. Only the r1 package,
the round-to runtime tests and the Defu utility tests run for fresh reports.
Set BROOKS_NODE_MODULES and BROOKS_PYTHON as in the previous panel.
Temporary directories provide no execution sandbox.

```sh
node scripts/retention-panel.mjs --history
node scripts/retention-panel.mjs
node scripts/retention-panel.mjs --verify PRIVATE_TRACE_DIR
node scripts/retention-panel.mjs --history PARENT > history.json
diff -u evals/codex/retention-history.json history.json
node scripts/retention-panel.mjs --execute PARENT > observations.json
diff -u evals/codex/retention-observations.json observations.json
node scripts/retention-panel.mjs --rounding PARENT > rounding.json
diff -u evals/codex/retention-rounding.json rounding.json
```

For opt-in live collection use `--discover PARENT MODEL`. Append the
printed directory to `--execute PARENT` to verify and analyze fresh runs.

The [scope and scoring comparison](duty-contrast.md) reuses all 30
rounding edits and checks generated assertions against the upstream tests.
