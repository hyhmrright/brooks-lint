# Text, regex and path discovery

The [entry-first panel](entry-panel.md) found no matches in the archived
text and regex scopes. This study uses three JavaScript repositories
new to the panel. Each has a pinned implementation and test file. Two
share a maintainer. The results cannot establish cross-language transfer.

## Blind protocol

Three isolated read-only Codex reviews per repository (gpt-6.1-terra,
low) inspect both the public entry and internal decisions. Reviewers
receive the scope, files and witness format. The first arm has no site
list. A second set of nine reviews adds source line numbers and requests
a disposition per line. Neither arm receives the edits, generator inputs,
scores or earlier findings. The second arm tests both location hints and
the extra review instruction. It cannot isolate the effect of either.

The primary search ran before opening the first reports. It extracts
single-line edits directly from source, including regex flags, anchors,
classes, runs, short prefixes, guards and option defaults. Inputs combine
mixed, repeated and isolated separators, prefix near misses, CRLF, tabs
and Unicode whitespace. A generated change counts as observable only
when the scoped tests still pass and the output differs on the fixed grid.
This establishes a characterization gap. It cannot establish that the
upstream contract requires the original behavior.

| Project | Grid inputs | Edits | Caught by tests | Observable survivors | Unresolved | Extra assertions |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| slash | 326 | 6 | 1 | 5 | 0 | 2 |
| strip-indent | 1,388 | 24 | 20 | 4 | 0 | 1 |
| normalize-path | 978 | 19 | 11 | 6 | 2 | 3 |

Six greedy assertions catch all 15 observable survivors. Every original
passes the strengthened suite. AVA 5.3.1 and Mocha 11.8.0 independently
confirm all per-edit pass/fail outcomes. The synchronous replay adapter
counts failed assertions, whereas native frameworks count failed tests.
Two normalize-path changes at lines 13 and 16 have no observed difference.
They remain unresolved even after strengthening.

## Report evidence

Binding requires the exact line, resulting statement, input and both
outputs. A reversed field order is recoverable only when one interpretation
matches. Test-detected changes are blocked. Unbound findings, including
other risk codes, remain pending. Only source-derived replacements from
the pinned snapshots run. Model input strings are data.

| Project | Arm | Recomputed scores | Normalized spread | Verified in any / all three rounds |
| --- | --- | --- | ---: | ---: |
| slash | Blind | 75, 70, 75 | 1.39 | 4 / 2 |
| slash | Located | 70, 70, 75 | 1.39 | 3 / 3 |
| strip-indent | Blind | 85, 85, 80 | 6.67 | 1 / 0 |
| strip-indent | Located | 85, 75, 80 | 6.67 | 2 / 0 |
| normalize-path | Blind | 70, 70, 65 | 1.46 | 1 / 1 |
| normalize-path | Located | 74, 65, 79 | 4.55 | 1 / 1 |

Each arm independently recovers 6/15 observed edits. The intersection
across rounds rises from 3 to 4 with locations. Pairing by ordinal gives
7/15 in any pair and 5/15 in every pair at twice the review budget.
All runs have pending findings. No bound claim matches a test-detected
control, and no scope passes. The larger raw spread in two located
scopes argues against adopting the prompt on this evidence.

An equal raw score of 75 in slash rounds one and three concealed an
additional verified shortened prefix in round three. The shared
experimental comparison now checks the exact edit identities, severity,
multiplicity and grouping of verified findings independent of their
order. Equal group totals no longer suffice. Missing identities, blocked
claims and pending findings prevent acceptance. The text panel also
checks raw spread, arithmetic and complete edit coverage. The shipped
Health Score is unchanged.

### Follow-up after opening reports

The first reports motivated separate rules for leading and trailing
matches, mixed runs, empty returns, first versus minimum indentation,
zero lengths, adjacent cutoffs and partial prefix checks. This additional
search verifies 10 surviving changes among 12 edits, with two caught
controls. Seven additional assertions catch all ten in native replay.
These results reuse the first reports and stay outside primary recall.
Neither a small inventory nor a low blocked count establishes precision.

## Reproduction

Use `node scripts/text-panel.mjs` offline. Prefix its arguments with
`--located` for the location arm or `--followup` for the exploratory
inventory. Run `node --test scripts/text.test.mjs scripts/equivalence.test.mjs`
for the regression checks.

For execution, place trusted clones under one parent using the repository
basenames and commits in `evals/codex/text98-projects.json`. The adapter
expects exactly these sources and synchronous tests. Node's VM is no
security boundary. The optional native check needs a separate trusted
node_modules directory containing AVA, Mocha and minimist.

```sh
node scripts/text-panel.mjs --execute "$parent" > primary.json
cmp primary.json evals/codex/text98-observations.json
node scripts/text-panel.mjs --located --execute "$parent" > located.json
cmp located.json evals/codex/text98-positions.json
node scripts/text-panel.mjs --followup --execute "$parent" > extra.json
cmp extra.json evals/codex/text98-followup.json
node scripts/text-native.mjs "$parent" "$dependencies"
```

Each compact matrix includes a digest over the full replay. Private
session traces can be checked with `--verify "$traceDirectory"` for the
corresponding arm. Opt-in collection uses `--discover "$parent" "$model"`,
then `--execute "$parent" "$newTraceDirectory"`.

The [cross-language follow-up](verified-text.md) pairs source probes with
two independent review arms and tracks which verified edits recur.
