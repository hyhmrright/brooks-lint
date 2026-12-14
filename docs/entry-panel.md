# Entry-first discovery and repeated diagnoses

The [internal-first study](discovery-panel.md) recovered helper evidence
but missed all nine earlier tickStep call-site edits. This experiment
changes the search order and suggests argument perturbations. It keeps
the public contract, pinned tests, site lists and reviewed variants.
The separate preservation study is excluded.

Nine isolated Codex sessions (gpt-6.1-terra, low) receive no prior
answers, executable variants or expected results. These projects are
known. Both arms have three runs per project. Pairing by ordinal measures
the union of two independent reports at twice the review budget. There
is no shared seed, causal estimate or combined Health Score.

## Discovery

| Scope | Raw scores | Normalized spread | Fresh any / stable | Paired any / stable | Surviving edits |
| --- | --- | ---: | ---: | ---: | ---: |
| tickStep | 25, 50, 40 | 6.22 | 16 / 4 | 17 / 5 | 25 |
| mathClamp | 60, 55, 60 | 1.05 | 3 / 3 | 9 / 3 | 16 |
| CleanPath | 90, 85, 80 | 0 | 4 / 1 | 6 / 2 | 12 |

Fresh reports recovered both origin shifts at tickStep line 53 in every
round. Seven other historical call-site edits remain absent. The gain
from 10 to 16 verified tickStep edits coincides with a drop from 9 to 3
on mathClamp. Both arms independently total 23/53. Combining them gives
32/53, with only 10/53 present in every pair.

All three CleanPath normalized scores equal 16.67. The verified duties
grow from raw path to include precedence and then cleaning. All three
pairwise comparisons expose different diagnoses. Each round has one
pending finding. On mathClamp the same three edits recur alongside
5, 6 and 5 pending findings. The tickStep residual spread is 35 points.
No project passes. Arithmetic checks and blocked-claim counts are clean,
but pending claims prevent a false-positive guarantee.

Of 46 earlier verified edits, 18 recur in the new reports. Retaining
the replayed archive gives 51/53 with fresh findings. Adding maps and
generation reaches 53/53, including the previously missing comparison
of initial route and URL path. The generated assertions alone still miss
the escaping duty.

Only verified findings enter report recall. Each edit must match the
site, changed statement, original and changed observable results, and
survive the scoped tests. Stable recall is the intersection across three
rounds. An incomplete review can contribute verified examples but gets
no imputed score. Map probes, generated cases and earlier hits remain
separate. No archived evidence counts toward fresh acceptance.

The comparison records equal-score pairs with different verified edits
and identifies changes of duty separately. Two edits in the same group
can expose different omissions. The stricter research gate requires
every surviving edit in each fresh report, at most five points of raw
spread, no blocked finding claims and
the existing discovery checks. This is a diagnostic stress test of
repeatability. One upstream promise can legitimately have several
witnesses. Default Health Scores and skill instructions are unchanged.

## Generation and transfer

The source pass considers numeric arguments, integer boundaries, offsets,
scales, parity checks, adjacent guarded returns and alternate field
assignments. These patterns operate on supplied lines. They cannot
establish data flow across arbitrary blocks. Only a unique line and
resulting statement in the reviewed inventory can bind a proposal.
Neither generated text nor a report is executed.

Greedy assertion selection sees only matched variants. The scoring
experiment then simulates those exact comparisons on **all** reviewed
variants, including unmatched ones. A duty counts as protected when all
its edits are caught. Repeating and reversing the assertions must
preserve the result. Incidental kills can increase protection without
increasing discovery. Inputs come from existing observation matrices,
so this measures selection within a known pool.

| Scope | Matched survivors | Matched test-detected controls | Assertions | Protected duties before → after |
| --- | ---: | ---: | ---: | ---: |
| tickStep | 25/25 | 2 | 7 | 4 → 18 of 18 |
| mathClamp | 16/16 | 4 | 7 | 4 → 14 of 14 |
| CleanPath | 5/12 | 1 | 2 | 1 → 4 of 5 |
| simple_html_strip | 0/4 | 0 | 0 | 3 → 3 of 7 |
| remap | 1/3 | 2 | 1 | 3 → 4 of 5 |
| roundTo | 5/23 | 3 | 5 | 4 → 17 of 25 |
| windowsReservedNameRegex | 0/6 | 0 | 0 | 4 → 4 of 9 |
| normalizeUrl | 0/2 | 1 | 0 | 10 → 10 of 12 |

The first three scopes improve from 37 to 46 matches among 53 survivors.
The remaining five are retrospective transfer checks using semantic94
and contrast matrices. Their 6/38 matches include no text or regex hits.
The rules were developed with access to these inventories. No population
false-positive rate or unseen-project performance follows from this test.

## Reproduction

Use the trusted clones and runtime setup from the internal-first study.
The default mode and tests use pinned files offline.

```sh
node scripts/entry-panel.mjs
node --test scripts/entry.test.mjs scripts/discovery.test.mjs
node scripts/discovery-panel.mjs --grid "$parent"
node scripts/entry-panel.mjs --execute "$parent" > replay.json
cmp replay.json evals/codex/entry97-observations.json
node scripts/entry-panel.mjs --verify "$originalTraces"
```

Raw traces remain private. For an opt-in live study use
`--discover "$parent" "$model"` followed by
`--execute "$parent" "$newTraces"`.

See the [text panel](text-panel.md) for new repositories, source-generated
regex and path edits, and stricter checks on repeated diagnoses.
