# Verify 171 — separate replay from experimental scoring

This research branch retains the historical panels and receipts. The
[sidecar](../scripts/verify171-audit.mjs) requires strict interactive
delivery before adding evidence. It tries additional periods, residues,
limits and endpoints derived from the decision, controls and domain.
Replay checks every surviving edit over the full ordered domain and
against the scoped assertions. Mixed edits cannot prove an independent
obligation. No host result changes the report, group score or strict status.

On Verify 170 Compact, the original report retains 36/57 paired behaviors
and 21/25 independent labels. Host replay recovers the missing 21 and 4
while retaining 48/48 deterministic vectors. Counts include repeated
rounds. These are development results. Verify 165 and 166 separately
check the historical 62/62, 58/58 and 111/111 panels.

## Final holdout

Before project selection, the SHA-256 of the manifest was
`7eb919e2532219d4aef8025e82e8adbbd6ab2ac24a2219b034e18433f624798c`.
Reproduce with the command below, using only the text before
`export const projects` in the final panel file (remove the blank
separator line). The host search received no answers from Separate.

```sh
shasum -a 256 scripts/verify{162-run,165-panel,166-probes,168-review,169-preflight,170-isolate,171-audit,171-panel}.mjs skills/brooks-test/scripts/*.mjs | shasum -a 256
```

The [panel](../scripts/verify171-panel.mjs) pins five original source
and test files from two previously unused Python repositories. For
fpdf2, the direct grid checks rows 0–2. Conservatively protect rows
0–4 from the PDF comparison too. The binary was unavailable for review.
For dateutil, February and existing-day checks bypass the target branch.
Only the year-only assertion at 31 reaches it in the supplied test file.
Both scopes are static, bounded, single-return mutations.

Three fresh sessions per project and arm used the Verify 162 runner
with suite final171. Separate discovers independently. Block receives
the earlier preflight. Lean receives source and controls, then the host
checks additional edits after the exact report. All 18 sessions passed
strict replay with zero invalid submitted examples. This measures scoped
arithmetic, leaving qualitative false positives and indirect tests open.

| Arm | Raw paired | With host | Labels with host | Probe recall | Max raw spread | Total | Uncached |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Separate | 39/39 | — | 12/12 raw | 22/27 | 15 | 1,125,579 | 132,184 |
| Block | 22/39 | 27/39 | 12/12 | 27/27 | 0 | 552,933 | 114,365 |
| Lean | 19/39 | 28/39 | 12/12 | 27/27 | 0 | 503,156 | 109,492 |

Totals include repeated tool calls and all reported turn usage. No
session was replaced. Lean saves 9.0% total and 4.3% uncached against
Block. It loses two paired row behaviors and nine date behaviors even
with host evidence. Raw date scores are 85 versus Block's 80. Keep the
experimental optimization outside the published workflow. Strict checks
can validate submitted examples without certifying completeness.

Replay with `node scripts/verify171-results.mjs`. The collect argument
rebuilds the receipt archive from the three original trace directories.
