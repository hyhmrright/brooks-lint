# Rotating outcomes and repeated open diagnoses

This experiment separates two questions. Can exact assertions selected on
published changes catch held-out behaviors? Do independent complete reviews
agree about what is wrong? Neither measurement changes the Health Score.

## Execution controls

The previous [paired experiment](outcome-panel.md) supplied ten source rows.
The optional Python planner adds one alternate per row, including a second
replacement limit, case folding, omitted guard terms, reversed conditions
and a different codec error policy. The domain adds two names with three
separated delimiters and an unchecked Unicode string. These probe specific
effects. A difference on unchecked input does not establish a contractual
duty. The fixed adapter exercises the extracted functions and transcribed
exact assertions, without running the upstream test suites.

The plans, 46 cases and expected outputs were frozen before execution.
Two executions produced byte-identical observations. The direct matching
encode/decode chain in Click shares a candidate decision. Among its six
changes, ignoring errors at either operation produced identical outputs
throughout the domain. Raising encoding and decoding errors produced
different failures. Keep five observed modes and all six source references.
No other decisions were combined. Exact outputs on a finite domain cannot
prove semantic equivalence. Strings denoting exceptions are specific to this
adapter and must remain distinct from legitimate outputs.

A keyed ordering of distinct changed-input sets assigns each entire set to
one of three folds. Each fold starts with empty assertions and greedily
selects the first distinguishing input for each uncovered visible set.
No selection state passes between folds. Score each hidden signature once.
Count a candidate decision as protected only when the selected upstream
assertions distinguish every variant. This is separate from fold detection.

| Entry | Public fit on hidden sets | Selected upstream on hidden sets | Old fit on new sets | Protected decisions |
| --- | ---: | ---: | ---: | ---: |
| Packaging | 5/12 | 10/12 | 2/4 | 2/4 |
| Click | 1/5 | 3/5 | 1/1 | 1/3 |
| Django | 3/6 | 5/6 | 2/2 | 1/2 |

The old fit uses both previously disclosed families on the expanded domain.
Seven sets occur only among alternate changes. Five are detected by this
fit, including every new set for Click and Django. Rotating all sets found
more escapes, but it reuses published material. No claim about resistance
to a selector with access to the full archive follows. The archived seed is
for replay only. Its SHA-256 including the trailing LF was
`3a8ed61955cbbcf87d7d41a5a838b25d6825ff47ba310c9a26cbd4087698e2ba`.
Use fresh private material for a new challenge.

## Independent reviews

The Packaging and Click revisions, functions and test scopes match the
previous experiment. Go strcase and TypeScript ts-extras are new to the
panel. These are scoped static T1–T6 reviews. The candidate lists were
curated from source before discovery. Sessions saw those lists and scoped
files without reference answers, execution observations or previous reports.
This tests discovery with prompts, not unaided recall. The source lists
and mechanism instructions both changed since the previous sample.

| Entry | Recomputed scores | Range width | Previous width |
| --- | --- | ---: | ---: |
| Packaging canonicalize_name | 70, 65, 75 | 10 | 15 |
| Click format_filename | 60, 70, 60 | 10 | 10 |
| strcase ToScreamingDelimited | 65, 35, 85 | 50 | — |
| ts-extras arrayAt | 75, 75, 85 | 10 | — |

Click round two reported 75 for six warnings. All other totals matched.
Both tied pairs have different inventories. Click rounds one and three
differ on valid Unicode preservation versus lone surrogates. The first
two arrayAt rounds differ on exact bounds, infinity and falsy elements.
Six findings across the panel lack a usable ID or mechanism. Keep them in
the original scores. Repeated literal spans and shared tags only queue
candidate matches. Complete field differences include wording changes.
Three rounds per scope cannot establish a trend or semantic accuracy.

### Why the Go range is wide

Between rounds two and three, four candidate rows with eight findings
disappeared and the separator row fell from three findings to one.
After discovery we transcribed the 13 second-round changes into a fixed
adapter and checked each separately using Go 1.27.5. All eight scoped
upstream test functions passed on the baseline and every variant. Each
change affected just its corresponding input among the 13 witnesses.
The replay splits three ambiguous groups by observed output, including
four direction and case combinations on line 89. Counting one finding per
tag would conceal these distinctions. A surviving change does not prove
the contract requires that behavior or justify an independent deduction.
This is a post hoc check of one round, outside the blind experiment.

## Replay

Run `node scripts/rotation-panel.mjs` offline. Add `--verify DIR` with
private event traces. For fresh opt-in sessions use `--discover PARENT MODEL`
with the pinned Git repositories under PARENT by basename. Use a trusted
environment for executing reviewed snapshots. The following commands
reproduce the archived evidence on POSIX with UTF-8 and a local Go toolchain.

```sh
python3 -I scripts/run-outcomes.py PARENT --rotate | cmp - evals/codex/rotation-evidence.json
python3 -I scripts/replay-strcase.py PARENT/strcase | cmp - evals/codex/rotation-strcase.json
```

The Python adapter also requires the Django snapshot from the paired
experiment. The Go adapter runs only the pinned files and fixed probe in
a temporary directory. Neither adapter executes report text.

See [Source alternatives and verified behavior comparisons](grid-panel.md) for the Go follow-up and independent transfer projects.
