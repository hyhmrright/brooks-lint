# Verify 183 — screen historical edits before drafting

Keep Retry and scoring frozen. The [candidate](../scripts/verify183-panel.mjs)
runs the deterministic inventory through reviewed original-suite results
before building history, the calculator lock, the prompt and the short
edit anchors. It takes the first two eligible historical behaviors in
inventory order. Retry takes the first historical behavior without this
screen. The candidate also uses the Verify 182 header and read guidance.
Generated path obligations remain mandatory for both arms. The screen
uses the first suite only. No client outputs, test failure labels or
confirmation logs enter the review prompts. Selection itself depends on
suite evidence, so this measures the combined workflow.

## Historical vetoes

Offline replay removes the first history edit for goval, go-tagexpr and
structured-merge-diff. In the last case TestSerializeV1 catches the
nonzero guard. GoLua retains its first guard and rejects the zero
exemption. These four rejections are pre-draft checks on development
data. Both new projects retain their first historical edit. Their gains
cannot establish an effect of removing refuted edits in isolation.

## Independent panel

The [ledger](../evals/codex/verify183-screen.json) retains 194 screening
entries including repeats. The comparison search excluded 146 prior or
repeat entries, five failed clones, 24 without matches and 15 outside
the chosen numeric APIs. Two baseline failures were milochristiansen/lua
(TestStructBasics) and textprocessing (fontconfig and pango). The 111
local module rows are discovery leads, including versions and duplicates.
Only Pretty and textprocessing from that scan advanced to checkout.
The uGO Int pilot lost its zero guards and timed out on the final
ordering substitution. Float was screened separately. Novelty is relative
to the local archives. Training exposure is unknown.

Two clean copies per [pin](../evals/codex/verify183-projects.json)
reproduced 30 complete suite runs, the scoped inversions, original
controls, public outputs and stacks before collection. Reviewers saw
81 original Go files including 24 test files. Only the reference runner
used overlays. The clients are synthetic application scenarios.

* [Pretty](https://github.com/tidwall/pretty/tree/30c639c62b2bb8a79cc7014ebd66297fb4eaa2a7)
  sorts two repeated delta fields in a nested batch with SortKeys enabled.
  Equal amounts have distinct spellings. TestPrettyStableSort explicitly
  exercises repeated names. Treat this as byte ordering only. Ordinary
  unique-key JSON business semantics are outside this evidence. Seven
  edits survive and change output on 25 input pairs. Two have identical
  vectors on that grid, leaving six behaviors. Only the additional
  inversion fails the upstream ordering assertion at pretty_test.go:506.
  The default disabled sort preserves every pair.
* [uGO](https://github.com/ozanh/ugo/tree/93de306ccfc28eb984f52b731546908c8cc0e712)
  compiles a gated balance comparison, subtracts 20 from a posted
  amount and compares the signed result with the target via VM.Run.
  All 16 active pairs reach Float.Equal and all disabled outputs are
  false. The scoped forward equality at vm_test.go:1354 passes both
  ordering substitutions. The next original example at line 1355
  refutes both. Three zero-related edits survive with distinct outputs.

## Three rounds against frozen Retry

Codex CLI 0.179.0, gpt-6.3-astra, low effort. Each cell shows uncached
and total tokens including retries. Cache conditions were uncontrolled.
The [archive](../evals/codex/verify183.json) keeps all scheduled turns.
The provider rejected Pretty Retry 2 after two commands, including a
successful joint check. No final report or usage arrived. Count that
turn as failed and leave its costs unknown.

| Project and round | Retry | Screen | Both fell |
| --- | ---: | ---: | --- |
| Pretty 1 | 16026 / 78387 | 15697 / 56423 | Yes |
| Pretty 2 | unknown | 11181 / 93348 | Unknown |
| Pretty 3 | 15576 / 99270 | 17924 / 82019 | No |
| uGO 1 | 15062 / 55498 | 16340 / 79356 | No |
| uGO 2 | 15105 / 55551 | 12313 / 115514 | No |
| uGO 3 | 15993 / 78422 | 16669 / 102189 | No |

Strict delivery was 5/6 for Retry and 6/6 for Screen. Pretty scored 85
throughout delivered reports. uGO moved from 90 to 85 every round.
Across the five strict pairs, joint attempts fell from seven to five,
uncached tokens rose from 77,762 to 78,943 and total tokens rose from
367,128 to 435,501. Two candidate uGO turns fetched additional caller
or default lines. The first read omitted vm_test.go:3292–3294 and
3480–3481. No stable cost win.

Independent masked review of all eleven reports found no explicit
false whole-suite claim. Both arms included the same two refuted
scoped edits per uGO report and none on Pretty. Exclude these from
credit. The failed baseline prevents a six-pair comparison.

* **New inputs.** No gains or losses. Every delivered report supplies
  (0,0), (0,1) and (0,-1). No new behavior becomes detectable.
* **Findings on existing inputs.** Pretty names 3/6 then 4/6 in each
  matched pair, adding the left zero exemption on (0,0). uGO names
  1/3 then 2/3 in all three pairs, adding the left zero exemption
  on (0,1). Together that is 9/21 to 14/21. Counting the gated balance
  scenario alone gives 3/9 to 6/9. Supplying the second history edit
  directly supports these gains. No independent discovery is implied.

Retain the experimental workflow off main. Historical gates remain
62/62, 58/58, 111/111, 48/48 and 39/39. The last includes host evidence
with 20/39 in the original Exact bodies.

## Replay

Run `node --test scripts/verify183.test.mjs` and
`node scripts/verify183-results.mjs` offline. The original logs can be
checked with `node scripts/verify183-results.mjs first`. Fresh reference
runs require clean pinned repositories under first and confirm, cached
modules and separate review of log hashes including durations. They
execute upstream Go code. Use `node scripts/verify183-clients.mjs ROOT`
and `node scripts/verify174-suite.mjs ROOT INDEX history` for both roots
and indices 0 and 1. After review, freeze with
`node scripts/verify173-run.mjs first freeze history`. Only a separately
authorized live run should replace `freeze` with `live`.
