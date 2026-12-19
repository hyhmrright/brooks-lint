# Verify 175 — defaults and public business effects

**Keep Retry frozen and retain current scoring.** No additional edit both
survived the original suites and changed a complex business result in this
panel. The eligible denominator was empty. A recall percentage on this
subset would be undefined.

## What was frozen

The [panel](../evals/codex/verify175-projects.json) covers three projects
absent from earlier tracked panels, selected for Go calculator support and
traceable branches. All 193 tracked Go files including 82 original tests
were supplied unmodified. Training exposure is unknown. The three rounds
repeat these projects. They provide three independent project cases.

We captured real arguments and stacks with separate Go overlays before
locking the controls. Forcing the opposite return failed each scoped test.
A second capture reproduced the original argument and caller sequences.
The [prior](verify174.md) Carbon case is now a regression check. Adding the
observed year 1 catches the equality edit without changing the old archive.

The new manifest SHA-256 is
`a1f8fb82bf2f9c0b65ea494ccff86051717c4383f7270afa0f4caeddc5d6bd9d`.
Exact 172 with the Go adapter and [Retry 173](verify173.md) ran in isolated
ephemeral sessions with gpt-6.3-astra at low effort. Six sessions ran per
round, reversing launch order in round two. The prompts provided target
lines, scopes, controls and domains. Retry retained its numbered reads,
edit spellings and optional extra edit. Neither arm saw prior runs, suite
results, client probes or expected scores. This measures assisted transfer
into final Markdown. Host additions receive no credit.

## Business checks

We required the exact reported edit to survive the entire default suite and
change a valid public business result. A direct call to the calendar
comparator alone was a secondary measure. The 13 distinct edits came from
the calculator. Each ran through a separate overlay with original tests and
a separate [public client](../scripts/verify175-public.mjs). Instrumented
client baselines matched untouched outputs. Two client passes agreed.

- **Payment messages.** The original reverse-order sort compared (5,11),
  (1,11) and (1,5). Composite.Pack goes through pack, packByTag, orderedKeys,
  the configured sorter and sort.Slice. We enumerated all six initial
  permutations of distinct positional keys 0, 1 and 11 before calling
  StringsByInt. The extra zero guard changed AABBCC to BBAACC for [1,0,11].
  The full suite caught it, including TestSortFieldIDs. We used five Go test
  repetitions per build to exercise map iteration variability.
- **Winter solstice.** TestShuJiu1 reached the seconds comparison twice
  with (0,0). GetShuJiu reconstructs midnight before Solar.IsBefore and
  SolarUtil.IsBefore. The extra guard survived the suite and changed direct
  comparisons of second 0 against 1, 2 and 59. All four public seasonal
  queries still returned 一九第1天.
- **Geofencing.** Both edge policies reached two hits in case 9.
  Poly.IntersectsLine reached ringIntersectsLine and ringIntersectsSegment
  with counts 2 and 0. A segment from (-1,1) to (1,-2) misses the square
  despite overlapping bounds. Accepting zero hits turned this miss into
  an intersection. The suite caught it. A line in a hole and a disjoint
  bounding box remained negative.

The suite counts describe local edits refuted as repository-wide gaps.
They do not measure every qualitative false positive in a report. Untested
packages under optional build tags and unprobed inputs remain unknown.

## Paired results

| Round | Strict body Exact → Retry | Refuted edits | Total tokens | Uncached |
| --- | --- | --- | --- | --- |
| 1 | 7/12 → 10/12 | 4 → 6 | 281,497 → 267,480 | 50,722 → 43,530 |
| 2 | 7/12 → 10/12 | 4 → 6 | 336,518 → 248,849 | 54,986 → 43,298 |
| 3 | 5/12 → 10/12 | 4 → 6 | 327,581 → 252,583 | 51,793 → 42,456 |
| All | 19/36 → 30/36 | 12/24 → 18/33 | 945,596 → 768,912 | 157,501 → 129,284 |

Retry delivered 9/9 strictly. Exact delivered 8/9. Its third calendar
report differed from the checked digest. Host recovery received no strict
credit. Both arms had zero invalid examples. Without the strict filter the
body totals were 21/36 and 30/36. Removing suite-refuted edits gave 7/15
and 12/15 with strict delivery. Requiring any public difference yielded
4/9 and 9/9, all from direct seconds comparisons. The stricter business
criterion left zero eligible behaviors in either arm.

The suite refuted two extra edits per round, increasing the proportion
from 50% to 54.5%. Provisional scores were 85 → 80 for payment messages,
90 → 85 for calendar and 95/94/95 → 90/90/90 for geometry. Each project's
maximum spread was five points. No scoring changes were made.

All input and output including retries counted, with 13 Exact and 12 Retry
joint calls. Subtracting cached input once gives uncached usage. Total fell
18.7% and uncached fell 17.9%. Eight of nine pairs improved on both.
Calendar round one used more total tokens. Cache state was uncontrolled.
The two complete strict rounds alone also show both reductions and both
additional suite catches per round. The cost result does not justify
adoption. For a future independent panel, verify beforehand that the
reference set includes suite-surviving complex public differences, record
all screened exclusions and keep the reviewers blind to the probes.

## Reproduction

Run `node scripts/verify175-results.mjs` for offline replay of the
[archive](../evals/codex/verify175.json). Historical checks stay separate
at 62/62, 58/58, 111/111, 48/48 and 39/39. The last includes host evidence
with 20/39 in Exact's reports.

For an authorized repeat, use a fresh ignored ROOT with the pinned clean
checkouts by basename. Go 1.27.5 was used here. The Go commands execute
upstream code and the live step spends model tokens. Raw evidence from this
run remains under `_workspace/verify175`.

```sh
node scripts/verify175-chains.mjs ROOT
node scripts/verify173-run.mjs ROOT freeze business
node scripts/verify173-run.mjs ROOT live business
for i in 0 1 2; do node scripts/verify174-suite.mjs ROOT "$i" business; done
node scripts/verify175-public.mjs ROOT
node scripts/verify175-results.mjs ROOT > ROOT/archive.json
```
