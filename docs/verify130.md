# Checking branch evidence in brooks-test

The starting point was draft `a7ca982`. In one SSH example reducing the
limit by one gave 32767 > 32767. The comparison stayed false, yet the
report predicted a different result. In S2 two reviews missed the case
where the zero guard also consumed the first positive input.

The first revision asks for concrete operands, the branch and the final
output. It checks both shifts of a transition together, an independent
change to the returned value separately, and the neighbor of an isolated
case even when a test covers the case itself.

## Design

The four Go scopes reuse the last [control reports](verify127.md)
from verify128 and the same inventories, request and thresholds. Collection
of the 12 new Go reports began with the Skill files in the working tree.
Commit `37d5c47` records those files and freezes two new projects and their
measurements before either new project was reviewed. Each project received
three isolated static Codex reviews per guide with gpt-6.1-terra at low
effort. No mutations, other reports or results were included. The supplied
contract and scope limit what counts as unaided discovery. These are scoped
reviews, not assessments of either entire upstream test suite.

- **wcwidth** checks the first public assertion across the four rows of
  the out-of-range width test. The isolated Python helper runs on eight
  integers. The caller for circled one maps 2 to 2 and everything else
  to 1. Returning 0 instead of 1 can escape the caller. Returning 2
  instead is caught. Helper outputs and caller assertions stay separate.
- **Hono** checks the two direct splitPath assertions. The TypeScript
  function runs on twelve paths. Removing all empty segments already
  fails on the root path. Truncating the split to two components survives
  both assertions but drops a segment from a longer path.

The replay executes only reviewed edits on pinned snippets. It reproduces
the scoped assertions with fixed inputs and expected values. Both runs of
31 Python and 28 TypeScript changes agreed byte for byte. The finite
inventory cannot settle arbitrary edits. Exact evidence matching leaves
unrecognized edits pending, including some formatting variations. No
after-the-fact substitution enters the frozen comparison.

## First revision

Stable counts measure effects verified in all three reports. Union counts
cover effects verified at least once. Counts are independent of how many
findings a report charges. A conflict means tied scores have different
evidence identities, which can include unresolved evidence.

| Scope | Control | First revision | Stable / union before → after | Pending after |
| --- | --- | --- | --- | --- |
| Snappy | 85, 85, 80 | 85, 85, 85 | 2/3 → 2/3 | 1 |
| SSH | 80, 75, 75 | 85, 80, 80 | 0/6 → 1/5 | 3 |
| S2 | 55, 60, 60 | 55, 55, 50 | 5/9 → 9/14 | 10 |
| Bytebufferpool | 95, 90, 90 | 90, 90, 95 | 0/1 → 1/2 | 2 |
| wcwidth | 85, 75, 80 | 85, 80, 85 | 1/4 → 0/3 | 7 |
| Hono | 75, 75, 75 | 80, 70, 80 | 2/3 → 0/4 | 8 |

Every scope had conflicting ties. SSH lost two previously seen effects.
Its third answer correctly refuted the one-step decrement in prose but
left the incorrect tuple beside the correction. Separate Go execution
confirmed the decrement by two works on the proposed input and the
decrement by one changes no output in the domain.

All three S2 answers covered the zero-to-positive transition, four
ordinary cutoffs and four band values. The two 55s charged the same
rules but differed in the directions of value changes they demonstrated.
One previously stable effect was no longer stable. Separate Go execution
confirmed six other spellings of lowered cutoffs. Round three incorrectly
charged a failing baseline despite the caller adding (0 + 7) / 7 = 1.
A zero count of automatically rejected edits misses this error.

The wcwidth reports included a zero-width prefix and double-encoded
JSON. Both prevent automatic confirmation. Hono's middle report split out
extra cases for repeated and trailing separators. The results do not
establish unchanged recall, false positives or reproducibility.

## Replay

Use Node 26 and Python 3 with trusted wcwidth and hono checkouts under
the directory named by clones. The pinned commits and file digests are
in evals/codex/verify130-projects.json.

```sh
node scripts/verify130-native.mjs "$clones" > "$clones/replay.json"
cmp "$clones/replay.json" evals/codex/verify130-native.json
node scripts/verify130-results.mjs
node --test scripts/verify130.test.mjs
```

The results command also accepts the two private run directories in order
(verify129 and verify130) to check traces against the committed reports.

## Follow-up on known cases

Three interim SSH reviews (80, 80, 85) used the final evidence cleanup
instruction without the arithmetic cross-check. The last guide snapshot
in `0e4bf8c` also checks the quotient against the dividend and remainder.
The following twelve sessions revisit known inputs. No additional holdout
was used for this follow-up. Use `node scripts/verify130-retest.mjs`
with an optional private workspace directory to replay these comparisons.

| Scope | Recomputed balanced scores | Stable / union | Lost union / lost stable vs starting control |
| --- | --- | --- | --- |
| SSH | 80, 85, 80 | 0/5 | 2/0 |
| S2 | 55, 55, incomplete | 7/14 (partial evidence) | 0/1 |
| wcwidth | 80, 85, 85 | 1/3 | 1/0 |
| Hono | 80, 75, 75 | 1/3 | 0/2 |

SSH round three retained an incorrect tuple despite explicitly excluding
it in prose. A second valid example supported the charged transition.
S2 kept all nine rules across the three reviews, but round three again
dropped the caller's constant when computing the original zero case.
It declined to score. Counting nine warnings cannot turn that report into
a valid third score. There is no measured three-run spread for S2.

Both tied Python reviews cover legal widths 1 and 2. One changes the
final return and the other changes input conversion and a guard.
The frozen catalog leaves the conversion pending, so the evidence
conflict alone cannot establish a lost behavior. The second Hono
review reported 80 in the header and corrected it to 75 at the end.
Its proposed split after a word character also fails on both existing
inputs because it preserves their leading slash. The supplemental regression
test executes that reviewed expression separately. No verified equivalence
is inferred from the two computed 75s.

These 39 new sessions do not establish the release criteria. Keep the
production scoring rules unchanged. The next check should independently
evaluate original assertions and reject contradictory evidence before
rendering a finding. Recheck recall on unseen scopes after that change.
