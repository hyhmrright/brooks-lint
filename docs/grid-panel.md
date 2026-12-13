# Source alternatives and verified behavior comparisons

The [previous comparison](rotation-panel.md) found a 50-point spread for
`ToScreamingDelimited`. This experiment retains the source, tests, candidate
labels and original 13 changes. A Go syntax pass exposes nested Boolean
alternatives, equality endpoints and public mode flags. It produces 33 rows
for strcase and 11 for go-strcase. These are search prompts. For example,
a conjunction can be unreachable or depend on earlier calls. The experiment
does not deduct points per syntactic alternative.

## Discovery

Three isolated Codex sessions per scope reviewed scoped files across T1–T6.
The reviewers received source inventories, without past answers or measured
outcomes. Babel and pathe use selected source lines. Both Go inventories
come from the parser. The returning Go scope keeps the previous eight
candidate labels alongside its new inventory. A separate three-run follow-up
groups alternatives by line and omits the explicit endpoint list. The
additional arm was chosen after an incomplete review. The sessions use the
same model, so independent context does not imply independent model errors.

| Scope | Recomputed balanced scores | Range width |
| --- | --- | ---: |
| iancoleman/strcase, full inventory | 10, withheld, 15 | unavailable |
| iancoleman/strcase, compact follow-up | 50, 35, 55 | 20 |
| stoewer/go-strcase, delimiterCase | 95, 90, 70 | 25 |
| python-babel/babel, format_list | 70, 80, 80 | 10 |
| unjs/pathe, resolveAlias | 70, 75, 75 | 5 |

The tied Babel rounds differ on non-list sequences versus supplied Locale
objects. The two tied pathe rounds have similar topics despite wording
differences. Neither a score tie nor a text change settles equivalence.

The first strcase report stated 15 for 18 warnings. The second explicitly
declined to score an unfinished review. Preserve its ten partial findings
and withhold the three-round spread. Neither the two completed scores nor
their difference establishes stabilization. The runner retried sessions
with transport errors under its usual trace validity policy. It retained
completed reviews irrespective of their grade or completeness.

## Replaying proposed strcase assertions

The adapter passes bounded typed JSON inputs to the reviewed function.
It reruns the original tests and the 13 known changes. It never compiles a
reported expression. The input must reproduce the baseline before an exact
assertion earns detection credit. Matching a predicted changed output to a
single known variant is weaker than establishing the causal edit. Other
causes can produce the same result. Keep unmatched findings for review.

| Selection | Distinct known variants detected out of 13 |
| --- | --- |
| Full inventory | 9, 4 (partial), 10 |
| Compact follow-up | 10, 12, 7 |
| All three compact rounds in common | 6 |
| Union of compact rounds | 13 |
| Deterministic 100-input grid | 13 |

The compact second round predicted `A_A` for `AAa` with an underscore,
empty ignore list and screaming mode. Execution returned `A_AA`, so that
candidate receives no credit. The compact spread of 20 compares with 50
in the prior experiment. The new prompt also requests a structured
witness. This small follow-up cannot isolate its effect or establish a
stable improvement. The deterministic inputs were designed with knowledge
of the earlier panel. Their coverage measures replay, not unseen recall.
Retain the seven inconsistent changes for review instead of discarding
them by majority vote.

## Transfer to a new Go project

The original 100 direct calls cover both modes and vary ASCII character
classes, delimiters and ignored separators. Sampling the same 40 distinct
strings through four public go-strcase wrappers exposed 9 of 11 controlled
changes. Upstream tests caught all 11. The missed alternative was an
interior transition that ends the input in two-character examples.
Appending a lowercase continuation and repeating whole inputs exposed both
misses. These are post hoc changes to the search domain.

Each of the nine new Go findings was manually transcribed into one
reviewed change and one SnakeCase prediction. All nine changed the predicted
output while every scoped upstream test passed. This verifies those selected
predictions, without establishing that all edge cases are contractual.
The first-round example `HTTPServerURLParser` also detects another change
to the acronym successor. This illustrates why assertions and diagnoses
need separate counts.

| Selected exact assertions | Detected changes out of nine |
| --- | ---: |
| First discovery round | 2 |
| Second discovery round | 2 |
| Third discovery round | 6 |
| Original generated strings across four wrappers | 4 |
| Expanded generated strings excluding the reported example | 8 |
| Union of transcribed examples | 9 |

The denominator is the union of reviewed escapes discovered in these rounds.
Selection on the same reports favors the union. Treat this as a retrospective
comparison. The generated expansion misses the newline trimming example.
Only eight changes have an input that distinguishes just that one change.
The repeated acronym example also overlaps another change on every observed
witness. Other inputs may distinguish it.

## Reproduction

Run `node scripts/grid-panel.mjs` for offline analysis or supply
`--verify PRIMARY_DIR COMPACT_DIR` to check private event traces.
For new live sessions, opt in separately with `--discover PARENT MODEL`
or `--compact PARENT MODEL`. Use pinned Git repositories by basename under
PARENT. The panel file binds the relative paths, commits and source digests.
Regenerate a Go inventory with the exported `conditions(source, entry)` on
the pinned implementation. Treat the source and reports as untrusted data.

The following optional replays execute reviewed Go code in temporary
directories. Use a trusted disposable environment. The original run used
Go 1.27.5. Pre-fetch go-strcase dependencies with `go mod download all` in
a copy containing its pinned go.mod and go.sum. Execution uses the local
toolchain with module downloads disabled. Reports supply JSON data only.
All Go changes are fixed in the adapters.

```sh
node scripts/grid-panel.mjs --inputs | python3 -I scripts/replay-strcase.py PARENT/strcase --inputs | cmp - evals/codex/grid-observations.json
python3 -I scripts/grid-transfer.py PARENT/go-strcase | cmp - evals/codex/grid-transfer.json
python3 -I scripts/grid-transfer.py PARENT/go-strcase --expand | cmp - evals/codex/grid-expanded.json
python3 -I scripts/grid-transfer.py PARENT/go-strcase --claims | cmp - evals/codex/grid-claims.json
```

The strcase sparse deltas use one-based positions following the original
adapter. The go-strcase matrices use zero-based positions with four entries
per string in snake, upper snake, kebab and upper kebab order. Each assertion
comparison measures the fraction of reviewed changes it would catch with
exact baseline outputs. No changes are made to production scoring.

The [cross-language replay](replay-panel.md) applies the same round merge
to these compact Go traces and two new projects.
