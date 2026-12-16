# Path grouping across three upstream projects

## Design frozen before collection

[Project pins, source ranges and hidden controls](../evals/codex/verify158-projects.json)
define three new, deliberately partial upstream slices. Blank lines preserve
one-based locations. Use the ranges in file order and keep only the specified
rows. No conclusion applies to the complete upstream suites.

- Go, go-playground/validator. The signed port check has controls 8080 and
  zero. Require witnesses at 1, 65535 and 65536.
- Python, pyglet/pyglet. A Vec2 assertion checks both interior components.
  Require witnesses below and above the configured bounds.
- TypeScript, pmndrs/maath. A counterclockwise unit square checks area 1.
  Require a clockwise and a degenerate example.

For each project run three paired isolated Astra low sessions per arm
with the unchanged verify134 request and project instructions disabled.
Use the same test excerpts, contracts and allowed edits. The model sees
neither the witness inventory nor the control configuration. Compare
d8c7b43 with the candidate containing path probes, inline TypeScript
guards and selective reading of Review Discipline and cited books.
Both drafts face the same candidate host. This is a bundled comparison.
Individual effects of reading instructions cannot be inferred.

Record all attempts including rejected drafts. Require recall preservation
per project, no additional invalid examples, all joint checks and score
range at most five. Count each duty once per draft with a replayed example.
Track negative port and positive area separately as additional discoveries.
The host checks evidence, grouping and arithmetic. It cannot establish
the accuracy of all prose, severity or source attribution. Interactive
verification requires a successful calculator result whose digest matches
the actual final Markdown. Token totals include cached inputs and outputs.

## Independent checks

Run the following from the repository root. The second command expects
the three pinned Git checkouts under their repository basenames. The last
command requires the private CLI traces.

```sh
node --test scripts/verify158.test.mjs
node scripts/verify155-native.mjs _workspace/verify158 paths
node scripts/verify158-traces.mjs _workspace/verify158 | cmp - evals/codex/verify158.json
```

Go, isolated Python and Node (the TypeScript fragment uses plain JavaScript
syntax) agree on all 35 generated edits. Eight of eleven, four of eight
and twelve of sixteen respectively survive the scoped assertions. Only
pinned fragments and generated changes run in native replay. Model edits
are checked by the bounded expression interpreter.

## Results

[All 21 drafts and original outcomes](../evals/codex/verify158.json)
include the two failed candidate attempts. Scores below are recomputed
from all drafts, including rejected ones. Both host acceptance and
interactive digest counts are shown by the joint column because they
coincided for each draft here.

| Slice | Baseline scores | Candidate scores | Joint baseline → candidate | Tokens baseline → candidate |
| --- | --- | --- | --- | --- |
| Signed port | 85, 85, 90 | 80, 80, 80 | 0/3 → 3/3 | 888,157 → 554,554 |
| Vector clamp | 90, 90, 90 | 90, 90, 90 | 3/3 → 3/3 | 502,305 → 660,946 |
| Polygon winding | 85, 85, 85 | 85, 85, 85 | 0/3 → 1/3 | 827,543 → 897,219 |

The candidate separates negative rejection, minimum acceptance, maximum
acceptance and overflow rejection. Baseline Go combined directions in
different ways. Equal polygon scores masked different examples. The
candidate preserves zero, negative and positive outcomes even when a
single edit breaks both negative and zero inputs. Compare behavior sets
separately from the exact edits. The observed total fell from 2,218,005 to
2,112,719 tokens (4.7%). Go accounts for all net savings. Python and
TypeScript cost more. There is no independent token-only comparison here.

## After collection

The frozen calculator left five baseline and four candidate examples
unverified. TypeScript permits returning a numeric argument in place of
an integer constant. The correction retains arithmetic checks and also
recognizes literal integer +/- one returns written as their exact value.
It never treats agreement on sampled inputs alone as edit identity.
Original host acceptance was 3/9 versus 7/9. Replaying unchanged drafts
with these corrections accepts 4/9 versus 9/9. All 70 baseline and 90
candidate examples survive replay, including the extra discoveries.
Both arms cover 21/21 prespecified duty opportunities. These are scoped
T5 observations, with no independent measurement of all possible false
positives or obligations outside the declared domains.

One further session per slice used the corrected calculator and batched
test book sections. All three passed interactively and at the host with
scores 80, 90 and 85, 29 surviving examples and 537,624 total tokens.
These are development repeats. Additional offline regression coverage
distinguishes short-circuit points inside three-term guards. The corrected
skill still needs fresh independent projects, including fully protected
controls and a separate context-only comparison. Keep scoring unchanged.
