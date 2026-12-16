# Executable witness checks in brooks-test

The shipped skill now has a [bounded replay calculator](../skills/brooks-test/witness.md).
It runs the supplied original and changed expressions through the same controls,
checks both predicted outputs and compares the proposed report with grouped rows.
It uses the existing standalone scorer. Group ids, expression translation, complete
test coverage and the final prose still need independent review. The calculator
cannot establish that a model's expressions faithfully represent a source edit.

## Protocol

The new projects are pytoolz/toolz and dubzzz/fast-check. Commit 7e372b1 pinned
their file hashes, scopes, input grids, oracle, prompt and native observations
before collecting reports. In Toolz, exhaust the finite sequence domain and
compare the materialized list against the one scoped test. In fast-check, verify
both monotonicity properties on the restricted grid. Comparing adjacent points
along each axis covers every ordered pair by transitivity. Measure changes in
the exact outputs separately. Run only reviewed substitutions on these pinned
snippets. Never execute generated report text.

Each arm used three isolated read-only Codex sessions per scope with
`gpt-6.1-terra`, low effort, supplied files, the local skill and no answer key.
The prompt allowed read-only bundled calculators and prohibited project execution.
Only the first comparison on the two new projects is a fresh blind comparison.
SSH, S2 and Hono are known regressions. Earlier static-only sessions used a
different execution policy and are excluded from paired claims here.

| Skill | Toolz and fast-check | SSH, S2 and Hono |
| --- | --- | --- |
| 0ba2bf0 | 134 baseline | no paired baseline |
| 88dc523 | 134 candidate | 135 |
| b3d1b2f | 137 | 136 |
| Formula, sequence and endpoint follow-up | 138 | 139 |

Recompute with `node scripts/verify134-results.mjs`. With retained private traces
pass `_workspace` as the argument to additionally check hashes, answers and
calculator use. For native reproduction run
`node scripts/verify134-native.mjs <parent>` with the two pinned local clones.
The output must match `evals/codex/verify134-native.json` byte for byte.
The frozen catalog measures exact edits and their observable changes over a
finite input set. Stable effects are the intersection across three rounds.
Union counts each effect seen at least once. Lost effects are measured against
the first arm and also against all earlier arms. New or malformed examples
stay pending. Equal totals with different evidence require review, even when
the independent behaviors may match. A missing score cannot pass.

## Regressions

- SSH at limit 32768 and length 32767 still returns 32767 after decrementing
  the comparison limit by one. Decrementing by two returns 32768.
- S2 at zero returns 1 through the caller. Preserve the shared helper on both
  sides of the second assertion. A change to the final value at 4294967295
  survives the independent check at 4294967285.
- Hono splitting only after a word character breaks both existing assertions.
  Collapsing runs of slashes preserves both and changes an internal empty segment.

These are executable regressions in `scripts/check-witness.test.mjs`.
Supplemental native Go checks of 15 reviewed changes confirmed the SSH and
S2 examples. They are outside the frozen catalog.

## Results

All 51 reports completed. Every reported score matched the recomputation.
The number of sessions with at least one successful nonempty replay increased
from 2/15 to 14/15 to 15/15. In the last arm 8/15 also returned a score from
a nonempty preflight. These are lower bounds from successful command outputs.
Neither measure establishes that every assertion or reported example was replayed.

| Scope | Final scores at 0b94f15 | Spread | Stable / union effects | Pending findings | Lost prior union effects |
| --- | --- | ---: | ---: | ---: | ---: |
| Toolz | 80, 80, 80 | 0 | 2 / 4 | 5 | 0 |
| fast-check | 75, 75, 75 | 0 | 1 / 9 | 0 | 1 |
| SSH | 85, 85, 80 | 5 | 0 / 5 | 3 | 1 |
| S2 | 55, 50, 50 | 5 | 7 / 10 | 11 | 7 |
| Hono | 75, 75, 75 | 0 | 0 / 5 | 8 | 2 |

Every scope still had a tie with different evidence. No matched example
was rejected in the last arm, but 27 findings remain unresolved. None of the
five scopes meets the full gate. Catalog losses include unmatched spellings.
Treat them as evidence to review, never as an exact count of missing behaviors.

- Toolz found start, stop, step and empty input in all three final rounds.
  The empty-input fallback lies outside the frozen substitution set.
- fast-check spread was 25 in the baseline, then 39, 40 and 0.
  The last arm grouped by the five results. A coefficient mutation and a
  constant mutation still expose different failures under equal scores.
- SSH no longer printed the refuted decrement example. Only the last round
  retained the one-unit increase at the comparison boundary.
- S2 scored the caller correctly. Two rounds retained a separate last-band
  endpoint witness. Other effects vary even within the same schedule rule.
- Hono round two printed five wrong line numbers and zero-width prefixes.
  The source-line and literal-span checks added after collection have offline
  regression coverage only. The recorded answers and verdicts remain unchanged.

Keep formal scoring unchanged. The follow-ups used familiar scopes. Fresh
independent evidence is still needed for the final guide and anchor checks.
