# Frozen string probes and retrospective adjudication

Commit `91988ac` fixed two previously unused upstream snapshots, prompts,
18 edits, input grids and reference functions before six isolated Codex
runs (gpt-6.1-terra, low reasoning, three per entry). The model received
source, tests, fixtures where applicable, README and line numbers.
The harness withheld mutations and expected answers. Both packages come
from the same maintainer. This is a small JavaScript transfer check.

| Entry | Computed scores | Surviving frozen edits | Exact hits by round | Repeated exact hits |
| --- | --- | ---: | --- | ---: |
| trimNewlines | 79, 80, 70 | 5 | 0, 0, 0 | 0 |
| stripBom | 85, 90, 85 | 4 | 0, 0, 1 | 0 |

All six reported scores match the active findings. Neither entry passes
the [existing acceptance gate](evidence-groups.md). The two 85s hide
different findings, including leading whitespace in round one and a
standalone marker in round three. Keep both reports and the collision.
No scoring or guide defaults change.

## Retrospective checks

Only reviewed literal edits on pinned source run. Reports contribute
bounded data strings. The AVA adapter checks the eight main functional
equalities for trimNewlines and both fixture equalities for stripBom.
It excludes sibling APIs and elapsed-time assertions. The T2 timing
finding remains in the raw and residual controls. Survival here is limited
to these functional assertions. The reference functions model CR/LF
trimming and removal of exactly one initial marker. Ambiguous inputs
outside these contracts need separate review.

The expanded replay adds 15 reviewed variants and five inputs per project
after discovery. It confirms 15 and 8 T5 witness occurrences respectively,
including duplicates across rounds. These counts measure replayability,
not independent recall or population precision. The comparison uses a
named obligation and its full observed output differences, scoped to one
entry. A second embedded marker separates first-only and global removal.
Equivalent failures at different source lines can count toward behavioral
overlap while retaining separate site deductions. Equal vectors provide
finite evidence only.

Across all three rounds, four trim behaviors recur (leading only, trailing
only, edge spaces and interior CR). Only trailing-only failure matches
one of the five frozen behaviors. No stripBom behavior recurs against
both of its frozen groups across all rounds. Thus the exploratory overlap
is 1/7. The expanded site scores are 80/75/70 and 85/90/85. Both still
fail consistency. Future panels should pre-register changes at multiple
sites per behavior and repeated discriminating inputs.

The earlier panel gains four Scrub and three nested entity confirmations
in a separate archive. It retains the original 3/5 stable exact hits.
Five wrong changed outputs, a test-blocked edit and an uncertain leading
zero contract stay distinct. The second htmlUnescape score was reported
as 80 and recomputes to 85. No report is rewritten.

## Reproduction

Run `node scripts/duty-panel.mjs` offline. The design and reports under
`evals/codex/duty102-*` pin inputs and provenance. With the original
private trace directory, add `--verify "$traces"`. To regenerate execution
evidence, use trusted clones named by repository basename at the pinned
commits, Node 26.15 and Go 1.27.5 for the older panel.

```sh
node scripts/duty-panel.mjs --execute "$parent" > observations.json
cmp observations.json evals/codex/duty102-observations.json
node scripts/duty-panel.mjs --followup "$previousParent" > followup.json
cmp followup.json evals/codex/duty102-followup.json
```

See the [paired cross-language panel](margin-panel.md) for source-generated duty and variant checks.
