# Python token discovery and rotation

We compared three independent static reviews per arm and project using
gpt-6.1-terra at low reasoning effort. The baseline uses the previous
literal replay prompt with an encoding for ValueError. The focused arm
adds a walk of the accepted strings and nearby rejected inputs. Both
see source decisions. Neither sees the mutations, outputs, seeds, other
reviews or generated probes. The two new repositories test transfer
within the same problem family. The python-string-utils scope is a retest.

## Measurement

The Python AST extractor reads the first positive membership decision
and literal token tables, including named sets and frozenset literals.
It generates one omission per accepted word and four groups of unwanted
acceptance (prefix, suffix, fragment, alias). Each group has three
variants. A seed shuffles the token subsets independently per group.
Aliases use a fixed candidate vocabulary. Every mutation must change a
control output. The scoped tests run in a fresh interpreter for each
edit. Unsupported syntax and failed baselines stop execution.

Model recall counts a surviving mutation once across three reports if
a literal string input reproduces both predicted outputs. An assertion
may detect multiple changes. This measures sensitivity on these edits,
not semantic identity or precision across T1–T6. Unmatched findings stay
in the reports. Only string calls with JSON observations enter replay.
ValueError messages, non-string calls and false-token edits are outside
this panel. A separate source sweep tries accepted words, extensions,
fragments and common aliases. It never receives the shuffled subsets
or mutation witnesses. Keep its additional hits separate from model hits.

Protection counts each omission and each unwanted acceptance group once.
The first-slot measure checks one edit per group. The stricter measure
requires every edit in that group to be detected. We simulate adding the
first-slot controls, then reuse those exact inputs under a second seed.
The full control set is a positive control by construction. These are
experimental measures. Default Health Score remains unchanged.

## Reproduction

Run `node scripts/token-panel.mjs` for offline summaries and
`node scripts/token-panel.mjs --verify BASE_DIR FOCUS_DIR GUIDE_DIR` to verify
the original local traces. The public artifacts are frozen. Generate new
seeds after collecting new reports and withhold them until scoring.

Use trusted clones with the commits in `evals/codex/token-projects.json`
available under PARENT by repository basename. Set BROOKS_PYTHON to
a Python 3.13 executable with pytest 8.4.2. Python 3 is also required
on PATH for the previous panel. Execution uses temporary directories
without a security sandbox. Only pinned files and generated edits run.
Report inputs travel as data. Pyramid uses an empty package initializer
and its eight Test_asbool cases. Decouple uses 13 pytest cases and
python-string-utils uses four unittest cases.

For explicitly authorized live comparisons, use the printed directories
as BASE_DIR and FOCUS_DIR.

```sh
node scripts/token-panel.mjs --discover PARENT baseline MODEL
node scripts/token-panel.mjs --discover PARENT focused MODEL
node scripts/token-panel.mjs --execute PARENT BASE_DIR FOCUS_DIR
```

To replay the frozen reports with the original seeds, run the following.

```sh
SEEDS=$(node -p "const e=require('./evals/codex/token-observations.json'); [e.seed,e.alternate].join(',')")
node scripts/token-panel.mjs --execute PARENT "$SEEDS" > observations.json
diff -u evals/codex/token-observations.json observations.json
```

## Observations

| Scope | Original prompt | Focused prompt | Combined with source sweep | Second seed, combined |
| --- | ---: | ---: | ---: | ---: |
| python-string-utils booleanize | 2/12 | 5/12 | 12/12 | 11/12 |
| Python Decouple strtobool | 2/12 | 3/12 | 11/12 | 11/12 |
| Pyramid asbool | 2/14 | 8/14 | 14/14 | 13/14 |

Three-round unions on the first seed rose from 6/38 to 16/38. The second
seed gave 6/38 and 17/38. The sweep raised the focused totals to 37/38
and 35/38 respectively. Every remaining miss involved an extra alias.
The sweep and generator share a design, so this comparison cannot
estimate recall on arbitrary regressions. The original four surviving
[booleanize policies](replay-panel.md) gave one unique match with the
baseline and four with the focused prompt across three rounds.

| Scope | Balanced baseline | Balanced focused | Existing protection | First-slot controls on all slots | Same controls after reshuffle |
| --- | --- | --- | ---: | ---: | ---: |
| booleanize | 85 / 85 / 94 | 70 / 75 / 70 | 4/8 | 4/8 | 4/8 |
| strtobool | 65 / 70 / 80 | 65 / 75 / 70 | 6/10 | 6/10 | 6/10 |
| asbool | 85 / 70 / 80 | 50 / 60 / 50 | 4/10 | 6/10 | 6/10 |

The last Pyramid baseline report stated 65. Its findings recompute to 80.
Every first-slot control set scored 100% on its own slot. Enforcing every
slot reduced this to 16/28 pooled policies on both seeds. A fresh seed
repartitions the same pools and does not guarantee novel behaviors.
Public pools can still be targeted. These experiments cannot establish
general resistance to gaming or justify changing the default score.

## Guide-only follow-up

After the initial 18 sessions, the guide incorporated the exact-token
check. Nine fresh sessions used the original baseline prompt with this
updated guide. Local trace verification checks the guide passage in the
third arm and its absence in the earlier arms. These are fresh sessions
on previously inspected scopes. The baseline and focused traces used
the guide at c1fda6d. Running both commands today uses the current guide.

| Scope | Recomputed scores | Model union, first seed | With sweep | With sweep after rotation |
| --- | --- | ---: | ---: | ---: |
| booleanize | 75 / 80 / 80 | 4/12 | 12/12 | 11/12 |
| strtobool | 75 / 70 / 75 | 2/12 | 11/12 | 11/12 |
| asbool | 74 / 70 / 69 | 5/14 | 13/14 | 13/14 |

The guide alone recovered 11/38 on both seeds and 3/4 on the original
booleanize panel. Decouple stayed at 2/12. All three score ranges narrowed
to five points, but the same hit count can represent different changes.
The explicit focused prompt remained more effective. The supplemental
sweep is opt-in maintenance tooling and does not run during ordinary reviews.

The [cross-language alias panel](alias-panel.md) retests Decouple and
checks both rejection directions in Go and TypeScript.
