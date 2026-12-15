# Source-generated counterexamples and repeated discovery

The [protocol](edit111-protocol.md), generators, project pins and 89
generated edits were frozen as tree 86f843770912532667b83c34dc68e72fc45f2e36
before launching sessions. Commit 7962e64 records that tree. The executor
and analysis were implemented during collection. All three repositories
were absent from prior evaluation manifests. Training exposure is unknown.

Both arms received the same constrained mutation grammar and used
brooks-test. Only the assisted arm received the public obligations and
cross-check instruction. Each arm ran three isolated sessions per entry.
Reports had no access to generated edits, execution results or previous
rounds. All 18 reports parsed with correct score arithmetic. This measures
guided mutation discovery within a limited grammar. General recall and
precision remain unknown.

## Frozen comparison

| Project and entry | Domain | Surviving edits | Direct duties every round, blind → assisted | Raw spread | Adjusted spread |
| --- | ---: | ---: | --- | --- | --- |
| robfig/cron getBits | 546 | 3 | 1 → 2 of 2 | 10 → 5 | 10 → 5 |
| niklasf/python-chess square_distance | 4096 | 4 | 2 → 2 of 2 | 5 → 5 | 5 → 5 |
| react-hook-form isKey | 7381 | 16 | 3 → 3 of 3 | 10 → 10 | 15 → 10 |

The adapted baselines passed four Go, five Python and six TypeScript
assertions. All finite baseline outputs agreed with independent oracles.
Eleven Go edits failed compilation due to integer types or shift overflow.
Original tests caught 51 edits and four more had no observed differences.
The remaining 23 supported seven of nine declared obligations. Adding
all distinguishing assertions in simulation restored 100 on each ledger.
Two obligations without witnesses stay unmeasured.

Both arms found all seven supported duties cumulatively. No stable duty
was lost. Exact edit unions fell from 11 to 9 as two parenthesized Python
subtractions appeared only in blind reports. These provided the same
file and rank evidence as the unparenthesized forms.

| Arm | Inline proposals | Verified | Disproved | Unresolved |
| --- | ---: | ---: | ---: | ---: |
| Blind | 45 | 26 | 4 | 15 |
| Assisted | 45 | 27 | 3 | 15 |

Every round in both arms proposed a loop start of 1 in Go. This gives the
counter variable type int, which cannot be compared to the uint bound.
One blind example also claimed the mask for [0,6,3] was 9. Execution yielded
73 because the upper bit is included. No rejected control earned credit.
Unresolved proposals include out-of-grammar edits and explicitly corrected
examples. The counts describe proposed witnesses, not independent defects.
There is no evidence here that overall false positives are unchanged.

No project passed the full gate. Pending items retain their symptom and
deduction, so wording changes can flag a difference and overlapping evidence
can overcharge. In Python each arm had one equal-score pair with different
pending symptoms. The supported direct duty sets agreed in both pairs.
The adjusted identity comparison and direct discovery comparison are
reported separately. Each active obligation also lists the rounds that
support it and whether the evidence came from this round, an earlier
round or only the generated matrix. A changed measurement scope invalidates
prior evidence. The ledger rechecks saved spans and ignores saved labels.

## Exploratory extensions

After collection, additional operators generated typed Go starts and
loop bounds, Python result conversions and aggregations, and TypeScript
character classes and truthy return values. This separate run left the
frozen decisions intact. No response was translated by hand or executed.
A typed Go start can survive, but it cannot rescue an untyped proposal.
Python float outputs retain type tags to distinguish 7.0 from 7. The
TypeScript adapter checks the actual truthiness assertions after transpiling
the source. It makes no claim about project-wide type checking.

The expanded comparison verified 40 of 45 proposals per arm. Both arms
had adjusted spreads of 0, 0 and 5 in table order. The blind arm had four
rejections and one unresolved example. The assisted arm had three rejections
and two unresolved examples. All three unresolved strings contain trailing
spaces corrected elsewhere in the same finding. The expansion exposed three
equal-score pairs with different direct sets in assisted Python. All scored
80. A previously established type gap was carried into the third round,
which instead discovered an aggregation gap. This is why stability alone
cannot establish diagnostic agreement. No shipped scoring defaults changed.

## Replay

Run `node scripts/edit111-panel.mjs` for offline replay of pinned reports
and matrices. Run `node scripts/edit111-panel.mjs --execute DIR` with
trusted clones named cron, python-chess and react-hook-form at the commits
in evals/codex/edit111-projects.json. Supply Go, Python 3 and an absolute
BROOKS_TEST_TYPESCRIPT compiler path. BROOKS_PYTHON optionally selects
the Python interpreter. Inspect the pinned code before local execution.
The harness generates variants from hash-checked source and only uses
model strings for exact line matching. Run `--verify DIR` to additionally
authenticate local event hashes and answers against the archived reports
using the private traces under DIR/blind and DIR/assisted.
