# Verify 176 — screened public behavior

## Independent screening

The [screen](../evals/codex/verify176-screen.json) records all 40 attempted
repositories. Two clones failed and a basename collision was resolved.
The 38 checkouts have revision IDs and a list of simple single-line return
sites from a Go source scan. This was a purposive sample. A skipped site
carries no assurance of coverage. Eight default suites ran at preliminary
screening. Three projects received preliminary zero edits. For each site,
log 0 adds a nonzero guard on the left operand and log 1 accepts zero.
Both runewidth edits failed TestFitsMatchesStringWidth. The calendar
duration fallback requires mixed signs rejected by Validate.

The two [selected projects](../evals/codex/verify176-projects.json) were
absent from earlier tracked panels. Prior model exposure is unknown.
All 714 tracked Go files including 162 original test files were supplied
byte for byte. The complete checkouts were used for Go tests. Separate
overlays captured arguments and stacks, inverted the decision to require
an actual test failure, then tested each calculator edit individually with
`go test -count=1 ./...`. The eight edits passed. Separate external clients
ran before any review. The instrumented baseline had to match the original
public output. A fresh checkout reproduced the stacks, test outcomes,
client differences and prompt manifest.

- **FIT event interpretation.** The positive course point subtest looks up
  field 0 and compares (10,0) then (10,10) through SubFieldSubstitution
  and isValueEqualTo. The public client uses factory fields for timer,
  course point, battery and virtual partner pace. With event 0 and data 1
  (automatic timer), excluding zero drops timer_trigger and the caller
  falls back to data. The other two changes have no effect on these four
  inputs because the first matching map wins. No credit for those edits.
- **Expression evaluation.** The original duration comparison reaches
  runtime.Less four times via Run or Eval, vm.Run and VM.Run, always with
  one hour versus one minute. The external client compiles a fee rule
  with payment, cancellation, timestamp subtraction and a strict grace
  period. This rule is a probe we wrote, outside the upstream tests.
  Three ages by three grace periods give nine active orders and nine
  cancelled controls. Cancellation skips comparison. The zero-age guard
  changes two waivers to charges. Inclusive comparison and incrementing
  the right operand have identical effects on this grid, so count once.
  Two more guards change different subsets with zero grace.

This leaves **five distinct public behaviors** per round from six edits.
Only the exact submitted edit can earn credit. A hit requires strict
delivery, a surviving edit and a public change. No host recovery credit.
The screen hash was pinned before collection at
`f410339b5ea860d79fa722a9f773ea61c8ba95408975cca15ea256036b2906cc`.
The manifest SHA-256 was
`9a7067b8e532b4c011760c180d5e5807158e53ed610d04df9762cc11a93f0485`.

## Blind comparison

Exact 172 and frozen [Retry 173](verify173.md) used isolated ephemeral
gpt-6.3-astra low sessions, reversing launch order in round two. Neither
arm received screening results, external clients or previous answers.
Both had target lines, named tests, controls and domains. Retry retained
its read ranges, spelling hints and optional extra edit. This measures
assisted inclusion in Markdown. The sample was selected for test gaps
and cannot estimate discovery frequency in arbitrary repositories.

| Round | Strict Exact → Retry | Public body | Total tokens | Uncached |
| --- | --- | --- | --- | --- |
| 1 | 2 → 2 | 1/5 → 3/5 | 202,057 → 126,414 | 33,630 → 23,563 |
| 2 | 2 → 2 | 1/5 → 3/5 | 201,266 → 176,280 | 33,398 → 31,855 |
| 3 | 1 → 2 | 0/5 → 3/5 | 234,494 → 191,578 | 36,948 → 19,744 |
| All | 5/6 → 6/6 | 2/15 → 9/15 | 637,817 → 494,272 | 103,976 → 75,162 |

Retry gained the timer and immediate-order cases in every round. Exact's
third expression answer required recovery. Even crediting its unchecked
body gives 3/15 against 9/15. Across the two fully strict rounds the
comparison is 2/10 against 6/10. Before the public filter, strict body
counts were 5/21 and 12/21. No invalid examples occurred. Full suites
refuted 0/9 and 0/15 reported edits respectively. Each arm repeated the
same masked FIT edit three times. These figures only measure checked
edits. They cannot establish the overall qualitative false-positive rate.
Both projects scored 95 for Exact and 90 for Retry in every round.

Total usage fell 22.5% and uncached usage fell 27.7%. All input and
output tokens counted, including seven versus eight joint checks.
Uncached usage subtracts cached input once. Cache state was uncontrolled.
Five of six pairs improved on both measures. FIT round three rose from
101,372 to 102,525 total despite lower uncached usage.

A post-collection sensitivity check replaced timer 0 with workout 3
in the external FIT client, retaining the other three events. Only the
inclusive comparison changed the output, from data to course_point_index.
The original [0,10] witness is masked and 3 is outside the frozen grid.
This extra input earns no retrospective credit. It shows why a missing
effect on the grid cannot establish that an edit is harmless.

**Keep Retry frozen and retain official scoring.** The round-level gains
repeated on two independent projects. There are only five distinct
eligible behaviors, with two zero-grace behaviors still missing. The
[prior panel](verify175.md) also saw more suite catches. A larger holdout
should include both surviving and suite-refuted edits and independently
audit qualitative findings before any adoption decision.

## Replay

Run `node scripts/verify176-results.mjs` for offline [replay](../evals/codex/verify176.json).
The historical checks remain 62/62, 58/58, 111/111, 48/48 and 39/39.
The last includes host evidence with 20/39 in Exact's own reports.

For an authorized repeat, use a fresh ignored ROOT containing the clean
pinned repositories by basename. Go 1.27.5 was used. The commands execute
upstream Go code. Only the live step spends model tokens. Local raw
evidence is under `_workspace/verify176`.

```sh
node scripts/verify176-chains.mjs ROOT
for i in 0 1; do node scripts/verify174-suite.mjs ROOT "$i" screened; done
node scripts/verify176-public.mjs ROOT
node scripts/verify173-run.mjs ROOT freeze screened
node scripts/verify173-run.mjs ROOT live screened
node scripts/verify176-results.mjs ROOT > ROOT/archive.json
```
