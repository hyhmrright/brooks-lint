# Type-checked Go counterexamples and diagnosis stability

The [protocol](typed112-protocol.md) and executable rules were frozen
before collection as tree `098055593408313650ee47d8437212032e5a48ad`
(commit `9839d90`). The first comparison used three repositories absent
from earlier evaluation manifests. Model training exposure is unknown.
Each arm received the same code, scoped assertions, finite contract and
mutation vocabulary. Six isolated sessions per project compared three
ordinary reviews with three checklist-assisted reviews. All read brooks-test
and passed parsing and score arithmetic. No model code was executed.

## Native checks

| Target | Inputs | Assertions | Type errors filtered | Caught | Unchanged | Survived | Distinct surviving behaviors |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| bitset wordsNeededUnbound | 193 | 1 | 0 | 5 | 0 | 7 | 5 |
| imaging clamp | 4,002 | 11 | 1 | 7 | 1 | 3 | 3 |
| geohash interleave | 256 | 10 | 0 | 4 | 0 | 0 | 0 |

All 27 retained variants compiled. Each unmodified declaration passed its
scoped assertions and matched the independent oracle on every input.
The type checker excluded a return of 256 as uint8. A separate regression
for the earlier cron mask preserves uint on four loop initializers and
filters seven constant shifts that overflow. The adapter extracts isolated
functions and replays forward assertions on a 64-bit host. No full upstream
suite was run. The numeric AST visitor uses a supplied replacement table.
It cannot infer arbitrary contracts or propose all valid changes.

## Frozen results

| Target | Raw spread, ordinary / assisted | Adjusted spread | Verified proposals | Disproved | Direct behavior union | Every-round behaviors |
| --- | --- | --- | --- | --- | --- | --- |
| bitset | 5 / 5 | 0 / 0 | 3 / 3 | 2 / 1 | 2 / 2 | 0 / 0 |
| imaging | 0 / 0 | 0 / 0 | 3 / 3 | 0 / 0 | 1 / 2 | 1 / 0 |
| geohash | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |

**No project passed the full primary gate.** Both arms found both witnessed
duties every round. The assisted arm retained the cumulative behavior
union and gained one class, but lost one stable imaging class. Three
bitset claims mistakenly treated a full extra word as invisible to the
large aligned test. Adding 64 before shifting by six increments the exact
quotient by one. Execution excluded all three claims. The three distinct
spellings of an offset of 62 agree on the complete finite domain. The
assisted arm missed two exact spellings but retained that behavior.

Equal adjusted scores hid two differing pairs of direct behavior sets
in ordinary reviews and four in assisted reviews. Every geohash report
identified the same opaque failure message, with three pairwise wording
differences per arm. The frozen gate leaves these T1 suggestions pending.
The control supports no T5 recall conclusion. A finite match cannot
establish general equivalence, model precision or production readiness.

## Secondary repeat

After inspecting initial answers, freeze tree
`334ff759d527054333baeecbe11087a7e52f221a` (commit `f436aa2`) before
nine additional sessions on the same targets. This repeat requests all
surviving spellings in each symptom and exact arithmetic. A scoped rule
links T1 suggestions to the literal diagnostic in the forward assertion
without changing severity or points. The six earlier T1 reports match
that anchor. It applies only to this control and needs manual review.

All ten surviving spellings (eight distinct behaviors) appeared in each
of the three rounds across the two positive targets, with 30 verified
proposals and zero disproved in the clean traces. No T5 finding appeared
on the negative control. No direct behavior collision remained. The
recomputed scores were 95, 95 and 99 respectively in every round. Only
imaging passed the complete secondary gate.

* Bitset round three reported 90 with a single warning worth five points.
  The resulting five-point reported spread disappears on recomputation.
  Its introduction also mentions zero despite correctly marking the
  permitted zero-boundary edits as caught later in the report.
* The first geohash repeat said “does not identify”. The frozen lexical
  rule missed that wording. Manual review confirmed all nine geohash
  reports referred to the same missing failure context. The unmatched
  suggestion remains pending in the mechanical comparison.

The runner retried three traces with reconnect error events, even though
they contained final text. See `typed112-retries.json` for those excluded
answers. In the excluded bitset attempt, three claimed survivors failed
the existing assertion and the span parser also counted a schema example
as invalid. The excluded imaging and geohash attempts supplied three valid
changes and one T1 anchor respectively. The clean repeat cannot establish
a zero false-positive rate. These results support further independent
testing before changing shipped guidance.

## Replay

Run `node scripts/typed112-panel.mjs` for offline results. Run
`go test scripts/typed112/*.go` for the type regressions. For native replay,
place Git clones named bitset, imaging and geohash containing the pinned
commits under one directory and run
`node scripts/typed112-panel.mjs --execute DIRECTORY`. The optional
`--verify DIRECTORY` additionally requires private event traces under
blind, assisted and exhaustive. The three histories separate current,
retained and automatic witnesses. Original scores and arithmetic errors
remain visible in checks. Primary and secondary acceptance are separate.
