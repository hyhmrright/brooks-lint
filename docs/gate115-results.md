# Blind discovery with hidden substitutions

The [protocol](gate115-protocol.md) and executable decision rules were staged
as tree `26fdb97347681f0ebdbb909df9018b57447d00d4` before any model session.
Commit `6be537e` records that same tree. All 18 isolated sessions completed,
read brooks-test and produced parseable reports. Native replay matched every
observation using the frozen JSON comparison including signed zeros.
The project files and test scope are pinned in [the manifest](../evals/codex/gate115-projects.json).

**No project passed. Keep production scoring unchanged.** The comparison
below uses ordinary and self-check prompts in that order. Raw scores are
recomputed from the reports. Go ordinary round two reported 74 instead of 64.

| Project | Ordinary raw scores | Self-check raw scores | Spread | Verified classes seen at least once | In all three rounds | Pending findings |
| --- | --- | --- | --- | --- | --- | --- |
| stats | 69, 64, 84 | 79, 70, 69 | 20 → 10 | 4 → 4 of 5 | 1 → 2 | 8 → 7 |
| python-qrcode | 80, 80, 80 | 80, 80, 80 | 0 → 0 | 4 → 4 of 7 | 4 → 4 | 0 → 0 |
| floating-ui | 80, 75, 80 | 65, 75, 70 | 5 → 10 | 2 → 2 of 4 | 2 → 1 | 7 → 14 |

The combined union stayed at 10/16 and the stable count at 7/16. Only eight
union classes were shared. Go lost the absolute-value precision change and
TypeScript lost the none-direction change. The latter appeared twice with
omitted RTL, outside the frozen four-argument domain. These are losses of
verified evidence. They need not imply complete lack of awareness.

In Python both arms found the same four classes on two duties and missed
interior acceptance in every round. Direct experimental scores stayed at 90.
Go and TypeScript remained unsettled throughout. In TypeScript ordinary rounds
one and three both scored 80 with different unresolved evidence despite identical
verified classes. This flags a discrepancy for review without proving different
underlying bugs. No score was imputed for unresolved reports.

Across 43 maintained substitutions, the controls intercepted all 21 caught
edits and retained all 19 distinguishing survivors across 16 output classes.
Three unchanged edits earned no credit. Neither live arm produced a confirmed
disproof under this catalog. Pending findings grew from 15 to 21, so false
positive non-increase is unproven. The catalog is finite, only one function
per project was sampled and both arms share a model.

Run `node scripts/gate115-panel.mjs` for offline replay. The supplementary
`queues` group unmatched proposals with round and finding references without
altering decisions. They include spacing variants and standalone output arrays
that the evidence parser treated as malformed claims. For native replay use
`--execute DIRECTORY` with pinned clones under repository basenames, Go,
BROOKS_PYTHON pointing at Python with pytest and BROOKS_TEST_TYPESCRIPT pointing
at the trusted TypeScript compiler module. With private blind and assisted
trace directories under the same root use `--verify DIRECTORY`.

Next test token-aware matching, explicit omitted-argument semantics and
interior probes under a new freeze. Preserve independent negative controls
and keep pending evidence visible.
