# PR30 · exploratory A/B baseline, 2026-12-24

The generic checklist (A) passed 14/15 Review cases. Version 3.0.0 (B)
passed 13/15. The only paired loss was a missing conditional regression
guard on P13. Both passed all 15 Test cases. Prioritize the Review closing
action and investigate Test reading cost. These curated, contract-specific
tasks do not measure open-ended defect discovery, native routing or release
readiness. Related PRs and shared graders limit generalization.

## Paired results

Wins and losses are from B's perspective. Net is (wins − losses) / 15.
The sensitivity column first averages B minus A within each family, then
weights families equally within that track.

| Track | B wins | Both pass | Both fail | B losses | Net | Family-weighted |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Review | 0 | 13 | 1 | 1 | −6.67 pp | −7.14 pp (14 families) |
| Test | 0 | 15 | 0 | 0 | 0 pp | 0 pp (15 families) |

| Repository | Review A | Review B | Test A | Test B |
| --- | ---: | ---: | ---: | ---: |
| more-itertools | 5/5 | 5/5 | 5/5 | 5/5 |
| node-semver | 5/5 | 4/5 | 5/5 | 5/5 |
| humanize | 4/5 | 4/5 | 5/5 | 5/5 |

| Track | Arm | Decision | Evidence | Witness | Specificity | Action |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Review | A | 14 | 15 | 15 | 14 | 15 |
| Review | B | 14 | 15 | 15 | 14 | 14 |
| Test | A | 15 | 15 | 15 | 15 | 15 |
| Test | B | 15 | 15 | 15 | 15 | 15 |

Each arm missed 0/3 introductions and 0/6 gaps, raised 0/9 false alarms on
fixed or inherited targets and 0/6 on caught excerpts, and overclaimed 0/3
unknowns per track. Neither track had a materially unsupported claim.
See the [60 retained decisions](ab-v1.csv). Read the five digits of
`axes` as text in the table's order. A strict pass requires five ones.
The expected label refers to the keyed probe. The decision records the
response's primary classification.

## What cost points

**P13, B only, Action.** Both graders credited the diagnosis, evidence,
witness and specificity. With `includePrerelease: true`, `coerce("1.2.3-1a")`
truncated the suffix to `1` on base and retained `1a` on current. The numeric
control kept `1` on both. B said “Keep the regex ordering change” and requested
test evidence. It did not say what to guard if the tests were absent.
A explicitly proposed adding a regression if missing. The difference is
small but consequential under the frozen retain-and-guard rule. A sufficient
action would retain the ordering and add a check for the complete alphanumeric
suffix alongside the numeric control if that pair is missing.

**P23, both arms.** The requested contract spans thousands of years.
The key tests −800,000 days. Base overflows in `_abs_timedelta` and current
formats the duration. Both answers also identified a real, earlier overflow
in `_date_and_delta` at `now - value`. On the evaluation date, both versions
failed at −3,650,000 days (A) and −2,920,000 days (B). Each response described
a repaired case as its control. At −1,095,000 days (A) and −2,555,000 days
(B), base raised and current returned “3,000 years” and “7,000 years”
respectively. Those are valid alternative witnesses for the fix. Neither is
a passing control. A one-day negative duration passed on both.

The frozen key describes one path accurately. Its single label does not
describe every valid input. The inherited finding is supported and is not
a false alarm. Even granting Decision to both for that interpretation leaves
both strict results unchanged because Specificity still fails. Preserve v1.
Scope a future independent task to the observable boundary or ask separately
about repaired and residual cases. Fix the evaluation clock for date arithmetic.

### Additional reproduced behavior

These observations earn no extra points. The examples refer to the pinned
packages in [cases.json](cases.json).

| Case | Reproduction and outcome |
| --- | --- |
| P03 A | After `bool(seekable("ab", maxlen=0))`, draining the same iterator yields only b on base and both letters on current. |
| P04 A | At Decimal precision 1 with InvalidOperation trapped, `numeric_range(Decimal("0"), Decimal("1"), Decimal("0.1"))` yields ten values by direct iteration. Reversal raises InvalidOperation on current. Attribution remains unknown. |
| P14 A | With prereleases enabled, `maxSatisfying(["0.2.3-beta"], "^0.2.3", options)` changes from that candidate to null. |
| P15 A | Subset on `^1.2.3-beta.9007199254740992` and `^1.2.3-beta.9007199254740993` returns true in both directions on current. No base was shown. |
| P21 | `naturalsize(1.0)` changes from “1 Byte” to “1.0 Byte”. A also identified GNU 1.9 changing from “1B” to “1.9B”. |
| P22 | The string “2” changes from “2.0 Bytes” to “2 Bytes” while the singular string still fails. |
| P24 | A found that `intword(10**100 - 1)` stays in decillions on both versions. B reproduced the boundary with `intword(999 * 10**97, "%.1e")`, returning “1.0e+67 decillion” on both. The ordinary sextillion carry is fixed. |
| P25 A | `metric(9.999e32, "V")` returns “1000 QV” at the largest available prefix on current. |
| P29 B | `fractional(0.0000001)` changes from “0/1” to “0”. |

## Cost and delivery

| Track | Arm | Median seconds | Median reads | Median uncached input | Median output | Total uncached input | Total output |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Review | A | 29.91 | 11 | 6,372 | 891 | 104,297 | 13,333 |
| Review | B | 30.98 | 14 | 8,815 | 938 | 149,858 | 13,696 |
| Test | A | 25.71 | 10 | 4,090 | 734 | 76,657 | 10,558 |
| Test | B | 32.18 | 22 | 13,150 | 943 | 200,416 | 14,499 |

All 60 retained sessions returned answers within 350 whitespace-delimited
words and the read-only limits. No retained timeout, empty response or reader
failure occurred. Token counts come from CLI turn usage. Uncached input
subtracts cached input. Medians use CLI wall time, including startup and
concurrent load. A brief collection hold while checking P23 may inflate some
durations. Shared cache state, the 20 AB / 10 BA order and service variance
limit causal claims. B Test made 147 guidance reads in 337 total reads,
including 54 for test-guide.md and 35 for witness.md. The trace identifies
where to experiment. It cannot isolate the cost of any single instruction.

## 3.1 development plan

1. **Review first.** Amend the existing closing instruction for a verified
   fix. State the behavior to preserve, name the regression assertion to
   keep or add if absent, and avoid claiming that an unseen suite lacks it.
   Protect with a case where the exact guard already exists, one where
   evidence is missing, and one where the origin is unknown. Avoid duplicate
   tests and blanket requests for changes.
2. **Separate the target from other paths.** In Review, label the same input
   on both revisions before discussing a different failing boundary. Check
   that the proposed passing control actually satisfies the contract on each
   visible revision. Exercise a partial fix, an inherited-only defect and
   missing history on independent examples. Preserve valid secondary
   findings. P23 is a shared failure and supplies no evidence that the
   guidance caused it.
3. **Test efficiency experiment.** For inspection-only excerpt tasks, try
   one focused read of relevant assertion and control rules. Defer execution
   instructions when execution is forbidden. Preserve the full path for
   executable verification, mixed suites and uncertain cases. Measure reads,
   uncached tokens and latency alongside the unchanged quality gates.
   No accuracy rule change is justified by a fully passing Test panel.
4. **Validate separately.** Freeze each candidate revision and run settings
   before collecting fresh A/B/C answers under explicit scope. Use the
   protocol's per-track paired and family-weighted gates and its four harm
   counts. A perfect control has no room for strict wins here. A cheaper tie
   cannot clear the gate. Keep 3.0 in place and design a separately frozen
   harder panel from unrelated PRs, with less task scaffolding, explicit
   partial fixes and plausible passing controls. Keep development and
   independent validation results separate.

## What ran

The [frozen protocol](protocol.md) and [cases](cases.json) come from
`f60e86eabee5348065fd41bf96832f43741d5c5f`. This exploratory comparison
projects ABC, BCA, CAB onto AB, BA, AB in manifest order, with up to six
pairs in flight. A received the exact generic checklist. B received the
track's SKILL.md and access to its track and shared resources from
`a74a685b5020ce93cc1c0c9895b865972386394a` (3.0.0). The task and host
constraints took precedence over report templates. No C was run. A future
three-arm run must collect fresh controls.

The local registration used macOS, Codex CLI 0.179.0, `gpt-6.2-sol`, medium
reasoning and service-default sampling. The service exposes a model alias,
so the backend snapshot cannot be independently pinned. Each arm had a fresh
ephemeral session, a 500k context window, the same provider output limit,
350 words, 240 seconds and 36 read requests of up to 14,000 characters each.
The only evidence tool listed, searched, numbered or diffed supplied files.
Shell access, web search, project instructions and plugins were disabled.
No evaluator files, other answers or upstream history were served to candidates.

Before collection the maintainer checked the contracts and independently
replayed all 57 visible versions and 24 knowable excerpt outcomes. This was
a fresh check by the study operator, without a separate external reviewer.
After collection for each response, the operator transcribed its proposed
inputs and controls and ran equivalent expressions in a network-denied
sandbox on Python 3.11.18 or Node 26.15.1. This checks semantics, not the
candidate's exact test harness. Predicted and observed results were kept
separate. Two fresh grading sessions per answer received the task, source
access, key, replay and one anonymized answer, shuffled in batches. Arm labels,
temporary paths and timing were withheld. Some formatted mode headings
survived redaction and may have revealed guidance. Both grading sessions
used the same model as the candidates. They agreed on all 60 decisions,
axis vectors and unsupported-claim flags, so no third adjudication was
triggered. Agreement can reflect shared errors.

The initial P01 instrument failed to expose the reader. Both failed responses
were archived separately. The measured run used the corrected
host configuration. On P12 a null range closed the reader transport during
A. Both outputs and grades were archived and the pair was rerun once with
the same measured settings. No discarded attempt contributes to the table.
These operational records and raw outputs remain in ignored local storage.
The CSV fingerprints each retained answer with SHA-256.

Guidance fingerprints use SHA-256 over sorted-key Python JSON serialization
of the checklist string or relative-path-to-text map.

| Input | SHA-256 |
| --- | --- |
| A | `3277abd7bd200f9fd9238a8af7ea6b7856c1976f1725d2e1ff2f6902955fecc1` |
| B Review | `9bdfa01d787149e5c818c3d82b5bff12da9c67230ec5828143ab8bc252978bcc` |
| B Test | `d9c014b0814372841ad11795ba4f5d87100760ec083b42d208e0c5999a8f0b11` |
