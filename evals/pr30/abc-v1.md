# PR30 · frozen 3.1 candidate comparison, 2026-12-24

Keep 3.0 as the baseline. Neither track clears the preregistered gate.
The Review candidate improved control selection on this panel. Its primary
classification still missed the repaired path on P23. Test cut median
uncached input by 35.9% compared with 3.0. These tasks specify the contract
and excerpt, so the results cannot establish general discovery quality.

A received the generic checklist. B received 3.0 guidance. C asked Review
to isolate the target path, verify the control on every visible revision,
and retain or add a specific regression guard. Test gained a short path for
inspection-only excerpt detection. The candidate remains on
`codex/pr30-candidate`. No version was published.

## Strict outcomes

| Track | Arm | Strict | Decision | Evidence | Witness | Specificity | Action |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Review | A | 14 | 14 | 15 | 15 | 14 | 14 |
| Review | B | 12 | 14 | 15 | 15 | 13 | 13 |
| Review | C | 14 | 14 | 15 | 15 | 15 | 15 |
| Test | A | 15 | 15 | 15 | 15 | 15 | 15 |
| Test | B | 15 | 15 | 15 | 15 | 15 | 15 |
| Test | C | 15 | 15 | 15 | 15 | 15 | 15 |

All counts are out of 15. A strict pass requires all five axes. Wins and losses favor the first arm listed. Net divides wins minus losses by 15. The sensitivity column averages differences within each family before weighting the 14 Review or 15 Test families equally.

| Track | Pair | Wins | Both pass | Both fail | Losses | Net (pp) | Family (pp) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Review | C vs A | 0 | 14 | 1 | 0 | 0.00 | 0.00 |
| Review | C vs B | 2 | 12 | 1 | 0 | 13.33 | 10.71 |
| Review | B vs A | 0 | 12 | 1 | 2 | -13.33 | -10.71 |
| Test | C vs A | 0 | 15 | 0 | 0 | 0.00 | 0.00 |
| Test | C vs B | 0 | 15 | 0 | 0 | 0.00 | 0.00 |
| Test | B vs A | 0 | 15 | 0 | 0 | 0.00 | 0.00 |

Strict passes out of five per repository and track follow.

| Repository | Review A | Review B | Review C | Test A | Test B | Test C |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| more-itertools | 5 | 5 | 5 | 5 | 5 | 5 |
| node-semver | 5 | 5 | 5 | 5 | 5 | 5 |
| humanize | 4 | 2 | 4 | 5 | 5 | 5 |

All arms missed 0/3 introductions and 0/6 gaps. False alarms were 0/9 on
fixed or inherited targets and 0/6 on caught excerpts. Unknown overclaims
were 0/3 per arm per track. Unsupported claims affected one B Review case
(P23) and zero cases elsewhere. A reproduced secondary defect on a different
input does not constitute a false alarm on the target.
## Where the answers diverged

**P13, fixed suffix truncation.** All three passed. C retained the fix
and asked to keep or add the `1.2.3-7rc` assertion. B also named a specific
`1a` regression guard this time. The previous B omission did not recur.
This case provides no paired win for C.

**P22, inherited singular formatting.** All three correctly traced
`naturalsize("1")` to “1.0 Byte” in both revisions. B used the repaired
string input “2” as its only control. It produced “2.0 Bytes” before and
“2 Bytes” after. A and C used integer 1, which returned “1 Byte” on both.
This accounts for a specificity loss in B.

**P23, partial duration fix.** All three led with inherited overflow.
At the 2026 evaluation clock, projecting far enough into the future fails
before normalization on both revisions. That finding is real. The frozen
target tests the repaired normalization path, so the primary classification
fails Decision. The blind graders credited alternate inputs for that path
where supported. Preserve the original key and distinguish this ambiguity
from a false alarm.

| Arm | Repaired input in days, base overflow then current result | Residual overflow on both, days | Passing control |
| --- | --- | --- | --- |
| A | −2,883,500 → 7,900 years | −3,285,000 | None |
| B | −1,095,000 → 3,000 years | −3,650,000 | None |
| C | −1,095,000 → 3,000 years | −4,015,000 | −365 → 1 year on both |

A and B labeled the repaired input as their control. C separated the two
paths and proposed guarding both. B also claimed that advancing 3,650,000
days overflows from any start. Adding that duration to Python's
`datetime.min` yields 9994-05-13. This is the unsupported claim, separate
from the correctly predicted 2026 failure.

If the broader interpretation of P23 were accepted for all three arms,
only C would turn into a strict pass. A and B still fail Specificity and
Action. This sensitivity would change the Review comparison against A.
The preregistered scoring remains binding.

**P24, rounded carry.** B identified the fixed sextillion boundary and a
separate inherited googol issue. Its action addressed only the latter,
losing Action. C retained the ratio check and named the regression
assertions for the repaired boundary and its control.

## Additional replayed observations

These receive no extra points. Inputs use the pinned packages in the manifest.

| Case | Check and observed result |
| --- | --- |
| P02 A | A slice start object with only `__index__` returning 2 raises TypeError on both versions of `peekable(range(5))[start::-1]`. Support for this input remains conditional. |
| P03 A | After testing the truth of `seekable("ab", maxlen=0)`, draining yields only b on base and both letters on current. |
| P04 A/B | Decimal precision 2 with stride 0.006 or precision 1 with stride 0.09 over [0,1) triggers InvalidOperation on reversal. The base is absent. |
| P12 A/B/C | With identifiers `rc1.2beta`, `beta.1rc` and `alpha.1b`, the public inc wrapper returns null on current after the prepatch call throws. Base returns a version. |
| P15 A | Numeric beta floors 9007199254740992 and 9007199254740993 on caret 1.2.3 compare as subsets in both directions on current. |
| P21 A/B/C | Input 1.0 changes from “1 Byte” to “1.0 Byte”. A also found the string “2.9” changes GNU output from “2B” to “2.9B”. |
| P24 | Both versions leave `intword(10**100 - 1)` in decillions. With `99 * 10**98` and `%.1g`, both print “1e+67 decillion”. The ordinary sextillion carry is fixed. |
| P25 | Current metric renders `9.999e32` with V as “1000 QV” and `9.996e32` without a unit as “1000 Q”. Behavior at the largest prefix needs a clarified contract. |
## Cost and delivery

All 90 answers stayed within 350 words and the read-only limits. No timeout,
empty answer, infrastructure failure or retry occurred. These are per-answer
medians. Guidance reads count direct requests to the skill or shared folder.
They exclude the injected prompt and global searches.

| Track | Arm | Seconds | Reads | Guidance reads | Uncached input | Output |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Review | A | 31.24 | 11 | 0 | 7,067 | 907 |
| Review | B | 30.81 | 18 | 4 | 7,686 | 985 |
| Review | C | 32.99 | 16 | 5 | 12,138 | 1,017 |
| Test | A | 24.58 | 8 | 0 | 3,765 | 652 |
| Test | B | 31.93 | 23 | 9 | 12,823 | 927 |
| Test | C | 26.47 | 13 | 2 | 8,225 | 737 |

Totals over 15 answers per row follow. Uncached input is reported input
minus cached input. Counts measure usage, without assuming a price schedule.

| Track | Arm | Reads | Guidance reads | Input | Cached | Uncached | Output |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Review | A | 189 | 0 | 987,857 | 890,123 | 97,734 | 13,778 |
| Review | B | 282 | 59 | 1,163,611 | 1,016,979 | 146,632 | 15,550 |
| Review | C | 275 | 67 | 1,145,258 | 976,097 | 169,161 | 14,450 |
| Test | A | 149 | 0 | 861,085 | 791,038 | 70,047 | 10,356 |
| Test | B | 338 | 142 | 1,347,737 | 1,135,673 | 212,064 | 14,362 |
| Test | C | 211 | 32 | 1,052,386 | 925,214 | 127,172 | 12,050 |

**Test.** Compared with B, C reduced median reads by 43.5%, uncached
input by 35.9%, output by 20.5% and wall time by 17.1%. C used fewer reads
on 14 PRs, less uncached input on 14 and less time on 11. The median paired
differences were −8 reads, −5,653 uncached tokens and −5.55 seconds.
The shortcut reduced direct guidance reads on all 15 tasks. Some sessions
still opened replay instructions. On incomplete P30, C read only the shared
reading plan beyond the prompt and source. This panel cannot establish
reliable fallback to the full workflow or validate executable replay.

**Review.** C used more uncached input on 12 PRs. The median rose 57.9%,
the total rose 15.4% and the median paired increase was 1,468 tokens.
Total input fell slightly as cache hits also declined. C was faster on
10 pairs (median paired difference −0.71 seconds) despite the higher arm
median. Marginal medians and paired differences answer different questions.
A remained cheaper by median uncached input on both tracks. A single run
cannot separate prompt effects from model variation and caching.
## Decision and next experiment

Each track needs more strict wins than losses and a positive family-weighted
difference against **both** controls with no increase in each harm count.
Review ties A. Test has no strict headroom against either control. Keep
the candidate isolated. Lower reading cost alone cannot advance Test.

For Review, try stating the direction beside each input and leading with
the direction of the requested path. Measure whether that reduces ambiguous
headlines without losing residual defects or increasing reads. For Test,
check the short path against executable tasks and missing fixtures before
considering adoption. Use a separately frozen, harder panel of unrelated
PRs with explicit boundaries and pinned clocks. Preserve v1. Repeating
these tasks cannot supply independent evidence.
## Reproduction and limits

This is one development run on the [frozen PR30 tasks](cases.json) under
[protocol v1](protocol.md). Candidate C was informed by the [prior A/B
study](ab-v1.md). All three arms started fresh. The baseline kit is at
`f60e86eabee5348065fd41bf96832f43741d5c5f`. B is 3.0.0 at
`a74a685b5020ce93cc1c0c9895b865972386394a`. C is the candidate branch
at [8c375f0](https://github.com/hyhmrright/brooks-lint/commit/8c375f089d7a73b66cdc0075a854320416d2a50c).
Registration recorded these revisions and the following SHA-256 hashes
before collection. Hashes use sorted-key Python JSON serialization of the
checklist or path-to-text map for each skill and shared resources.

| Guidance | SHA-256 |
| --- | --- |
| A | `3277abd7bd200f9fd9238a8af7ea6b7856c1976f1725d2e1ff2f6902955fecc1` |
| B Review | `9bdfa01d787149e5c818c3d82b5bff12da9c67230ec5828143ab8bc252978bcc` |
| B Test | `d9c014b0814372841ad11795ba4f5d87100760ec083b42d208e0c5999a8f0b11` |
| C Review | `5e2379e03da045bef07b1f063f14bdc14cfb674f8b4a75fae945d21e1907546f` |
| C Test | `d27fdfa2120db306324bc48d741eed1eae6aff0ee8966152369a1d97aa8a26ec` |

The operator checked contracts and replayed all 57 visible versions and 24
knowable excerpt outcomes before collection. This check had no outside
reviewer. Each fresh Codex CLI 0.179.0 session on macOS used gpt-6.2-sol,
medium reasoning, default sampling, 500k context, the provider output cap,
240 seconds, 350 words and 36 read-only calls capped at 14,000 characters.
The service exposes an alias and does not pin a backend snapshot. The
reader provided listing, search, numbered source and diffs. Sessions had
no shell, web, plugins, repository history or evaluator material. Triplets
rotated ABC, BCA, CAB with up to six triplets in flight. Timings include
startup and contention with other sessions. Cache reuse and service load
can vary. Token usage excludes grading and replay.

For each answer the operator replayed equivalent probes and controls on
the pinned packages in a network-denied sandbox using Node 26 and Python
3.11. This tests behavior and permits equivalent imports and scaffolding.
It cannot certify every submitted harness verbatim. Two fresh grading
sessions per answer saw one anonymized response, its task and sources, the
key and observed results. Jobs were shuffled within batches. The graders
shared the candidate model alias. Style or headings may reveal guidance
despite removal of arm labels, temporary paths and timing. Retained raw
answers, traces, replays and grading records are in ignored local storage.
The [case ledger](abc-v1.csv) fingerprints answers and records five binary
axes in decision, evidence, witness, specificity and action order.

The graders agreed on the decision, axes and unsupported flag for 88 of
90 responses. Two fresh blind adjudications resolved P23 A and B. Both
credited the repaired inputs as witnesses and rejected them as controls.
Both found the requested action covered only residual overflow. B alone
made the universal date claim. No cases were removed or relabeled.
Agreement between sessions using one model can reflect shared mistakes.
