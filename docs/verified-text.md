# Cross-language text probes

This follow-up to the [JavaScript panel](text-panel.md) evaluates three
new repositories. Each review sees the pinned files, the scoped entry and
tests, and a witness format. No reviewer receives site numbers, generated
edits, expected results, earlier reports or scores. Both arms use three
isolated read-only Codex sessions per project (gpt-6.1-terra, low).

The first prompt already asks about member deletion and boundaries. After
inspecting the first reports we added an exploratory checklist for individual
members, adjacent and separated matches, independent guards and complete
records within grouped findings. That comparison mixes search strategy
and reporting discipline. This is a small within-project experiment.

## Source pass

| Entry and test scope | Inputs | Edits | Caught | Observable survivors | Proposed assertions |
| --- | ---: | ---: | ---: | ---: | ---: |
| go-shellquote Join, TestSimpleJoin | 252 | 21 | 11 | 10 | 10 |
| pathvalidate sanitize_ltsv_label, corresponding class | 102 | 10 | 5 | 5 | 4 |
| TanStack router removeTrailingSlash, direct block | 105 | 8 | 6 | 2 | 2 |

The generator deletes members of simple quoted character sets, removes
tokens from negated regex classes, changes run and replacement semantics,
omits or reverses flat guards and varies suffix removal. The input families
are scoped to the three signatures. The first execution exposed a bug
where deleting a literal dash removed a range connector. The inventory
uses the corrected token offsets. Both arms share the same grid.

Go runs the upstream table with go test. Python runs all 201 scoped pytest
cases. TypeScript extracts the pinned function and direct block, removes
type annotations and counts 15 exact comparisons. A separate Vitest 3.2.4
run of that TypeScript slice confirmed failure counts of 0 for the baseline
and 3, 3, 9, 0, 6, 6, 0, 6 for the edits in archive order. No shell output
is executed. Report inputs are data only. No proposed edit from a report
is executed. The archive stores the digest of the full matrix, one witness
per observable edit, greedy covering inputs and every decoded report input.
Extra report inputs cannot expand the fixed denominator.

A surviving edit establishes a difference under these tests. The original
output is a characterization oracle. Whether a caller requires a particular
representation, such as preserving one of two trailing slashes, remains a
separate contract question. The proposed assertions use exact equality.
In a separate local check, 16 generated comparisons passed on the original
functions and caught all 17 survivors using Go tests, pytest and Vitest.
Two path examples use double slashes and need contract review. No changes
were submitted upstream.

## Evidence and scores

A match needs the same line, resulting statement and original and changed
outputs. Four-field records lacking the edit can identify review candidates
only when the line and output single out one change, including caught edits
in the ambiguity check. Grouped findings keep each structured example.
The report score still counts the finding once. An ambiguous duty, missing
proof or mixed group keeps its deduction pending.

The history records first appearance across the three initial and three
checklist sessions on one immutable matrix. Carried edits never earn fresh
credit. Generated-only edits remain separately visible. Equal-score pairs
are compared by severity, risk, grouping, multiplicity and verified edits.
Pending evidence retains its symptom text, so wording alone can trigger a
manual comparison. A flagged pair need not represent two distinct defects.
The stricter acceptance gate still requires complete, consistent evidence.

## Observed results

| Entry | Initial raw | Checklist raw | Initial matched by round | Checklist matched by round |
| --- | --- | --- | --- | --- |
| Join | 85 / 85 / 80 | 90 / 80 / 80 | 0 / 10 / 2 | 10 / 0 / 10 |
| sanitize_ltsv_label | 65 / 60 / 70 | 65 / 75 / 75 | 2 / 4 / 2 | 4 / 1 / 5 |
| removeTrailingSlash | 80 / 90 / 95 | 100 / 95 / 100 | 1 / 2 / 1 | 0 / 1 / 0 |

Each arm matched 16 of 17 surviving edits in scored symptoms across
three runs. The checklist added the Python regex run change and lost the
TypeScript basepath guard. Together they matched all 17. Only one edit
recurred in all three runs of each arm. Counts depend on witness quality.
For example the second checklist Join report gave ten output-only records
with unique candidates. None received exact credit. The other two included
structured lists after introductory prose, which the evaluator now reads.

The separate observation pass checks structured examples anywhere in the
report, including unscored contract questions. The two 100-point path
reports have one and two matched examples respectively. Both discuss
uncertainty. Observations do not automatically become scored findings.
The checklist path score spread decreased from 15 to 5 and the normalized
score was 50 in every round, yet the verified scored sets differed. Go's
raw spread increased from 5 to 10 and Python stayed at 10. No project
passed the complete consistency gate in either arm. One checklist session
was retried after a stream error. All 18 retained traces were verified.

These results measure exact matches on a bounded inventory. They do not
estimate population recall or false positives. The checklist, generator,
and comparison scores remain experimental. Shipped scoring is unchanged.

## Reproduction

Run the archived comparison offline with
`node scripts/verified-text-panel.mjs`. The project manifest in
`evals/codex/probe99-projects.json` pins Git objects and file hashes.
For execution, put trusted clones containing those commits under one
directory using each repository basename. Use Go 1.27.5, Node 26.15.0
and Python 3.13.18 with pytest 8.4.2 for the recorded environment.

```sh
BROOKS_PYTHON=/path/to/python node scripts/verified-text-panel.mjs --execute "$parent" > replay.json
cmp replay.json evals/codex/probe99-observations.json
```

The optional live commands are `--discover "$parent" "$model"` and
`--systematic "$parent" "$model"`. They require Codex authentication and
write separate local traces. The command `--verify "$root"` checks the
original archived sessions against their private trace directories
`$root/blind` and `$root/systematic`. Fresh sessions have different hashes.

See the [source checklist comparison](inventory-panel.md) for a third arm and contract checks.
