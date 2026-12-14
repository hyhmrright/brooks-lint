# Paired source extraction experiment

Before discovery, freeze two new upstream commits, source extractor, input
grid, reference function and prompt. Use three isolated low-reasoning Codex
runs per entry. Withhold generated edits, grid and answers. These projects
share test ancestry and a domain. They are a paired translation check.

Use native scoped tests. Reject edits caught by tests, edits with no
observed change and witnesses that disagree with the independent reference
on the original. Record original implementation mismatches separately.
Group surviving edits within one duty only if all outputs agree on the
reference-valid fixed grid. Check each reported input independently.
Measure exact per-round recall, union, two-of-three and three-of-three
behavior coverage, computed score range and equal-score diagnosis changes.
A compatible output without a verified edit is only a review candidate.
Keep any later probes out of frozen recall. Require complete repeated
coverage, consistent diagnoses, correct arithmetic and at most five points
of spread for acceptance.

An additional assisted arm supplies the extracted line and duty names,
including protected duties, before its own six runs. Compare it separately
against autonomous discovery. Both arms use the same frozen replay.

## Results

The source design was frozen in `77ccf91`, the assisted arm in `b2efa2e`
and an unrelated JavaScript path control in `d13e398`. Fifteen isolated
gpt-6.1-terra runs used low reasoning. Each arm used three fresh sessions
per project. No earlier reports were supplied. Only the two assisted
arms received the generated checklist. They are separate from autonomous
discovery.

| Project and arm | Computed scores | Range | Frozen duties seen at least once / twice / all three | Total duties |
| --- | --- | ---: | --- | ---: |
| lithammer/dedent, autonomous | 90, 80, 90 | 10 | 1 / 0 / 0 | 3 |
| lithammer/dedent, assisted | 80, 80, 75 | 5 | 3 / 3 / 2 | 3 |
| jonathaneunice/textwrap3, autonomous | 88, 85, 80 | 8 | 0 / 0 / 0 | 2 |
| jonathaneunice/textwrap3, assisted | 80, 75, 80 | 5 | 2 / 2 / 2 | 2 |
| darsain/remove-trailing-separator, autonomous | 85, 85, 80 | 5 | 1 / 1 / 1 | 2 |

The Python autonomous first header says 80. Two warnings and two
suggestions yield 88, also acknowledged in its closing paragraph.
Retain both values. No arm passes the full acceptance gate.

The extractors recognize specific prefix comparisons, updates, return
values, length guards and separator operations. Templates generate
mutations including omitted updates, equivalent bounds and repeated
idempotent trimming. Of 34 frozen edits across three projects, scoped
tests caught 20. The other 14 formed seven pairs with matching changes
on the reference-valid grid. Each pair has a distinguishing assertion
against the original and matching outcomes on all additional valid
report inputs. This is finite observational agreement. The alternative
edits provide a check on a behavior, not independent discoveries.

Eight of 81 Go inputs expose lost partial prefixes on divergent mixed
indentation. For example, two spaces before a and a space plus tab before
b share one space. The Go implementation resets the whole margin.
The Python implementation agrees with the reference throughout. The
POSIX implementation retains both `a/` and `//` because the short-input
guard returns early, contrary to the reference on two of 17 inputs.
These inputs stay visible and excluded from mutation credit.

## Retrospective cross-check

The extension uses manually reviewed edit templates after seeing reports.
It confirms 58 of 59 witness occurrences, including repeats. A Python
assisted witness incorrectly predicts the output for a mixed space/tab
blank line. This is replay coverage, not an estimate of general precision.
No code from reports runs. Alignment accepts either field order only with
an unambiguous baseline and checks unchanged multiline context on pinned
source. The frozen counts above exclude the extension.

The two assisted Go scores of 80 show different literal edits but match
at the verified duty level after retrospective checks. The autonomous Go
90s, assisted Python 80s and JavaScript 85s retain differing evidence.
Unverified claims keep their original symptoms and deductions. A
two-round quorum would recover all five assisted margin duties here,
while losing the autonomous Go singleton. Keep the union and its round
history for review. Do not count it as fresh recall.

## Replay

Run `node scripts/cross-panel.mjs` offline. The history includes per-duty
rounds, a cumulative union, score collisions and generated distinguishing
assertions. To check original private traces use `--verify "$traces"`
with blind, assisted and path subdirectories. To regenerate observations
use trusted clones named by repository basename containing the pinned
commits in `evals/codex/{cross,path}103-projects.json`.

```sh
node scripts/cross-panel.mjs --execute "$parent" > replay.json
cmp replay.json evals/codex/cross103-observations.json
```

Replay used Go 1.27.5 (five tests plus ExampleDedent), Python 3.13
(DedentTestCase via unittest, set BROOKS_PYTHON to select the executable)
and Node 26.15 (11 POSIX equality assertions through an AVA adapter).
Windows execution, unrelated tests and broad language support remain
outside this experiment. No default scoring weights or shipped guides
changed.

See the [AST checklist comparison](ast-consensus.md) for cross-domain transfer and scoring sensitivity.
