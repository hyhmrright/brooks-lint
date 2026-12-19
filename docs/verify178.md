# Verify 178 — both reference classes in each project

## Selection before review

The [screen](../evals/codex/verify178-screen.json) records all 92 candidate
names, 82 available revisions, scanned sites, dispositions and preliminary
log digests. Ten clones failed or collided by directory name. Selection
was purposive, limited to simple numeric comparisons in Go. Seven initial
suites ran. Delaunay lacked a root module and Webrender failed its baseline.
The Runewidth width check follows early exits, OJG's two sort tests use
the same numeric list and Cascadia was set aside after finding XPath.
These exclusions give no verdict on test completeness.

The [panel](../evals/codex/verify178-projects.json) pins 412 original
non-vendored Go files including 155 tests. Neither repository appeared in
earlier tracked panels. Training exposure is unknown. Full clean upstream
checkouts ran default Go tests with dependencies. Read-only reviewers
received the original Go files, scoped test names, measured controls and
integer grids. They had no client results, suite labels or peer reports.
The experimental unit is one comparison within each project.

Two checkouts per project agreed on scoped inputs, stacks, failures and
public differences before collection. A separate reviewer checked both
copies. Inversion broke both scoped tests. A trace overlay preserved the
unmodified client output. Each calculator edit ran through both the client
and the full original suite with Go overlays. An omission here means the
suite passed despite a demonstrated output change under that edit.
No defect in the unmodified product is implied.

* [CarbonAPI](https://github.com/go-graphite/carbonapi/tree/0b069ef5eb792cfc63cf1165877c407c522b2da5)
  uses the original removeAboveValue subtest, default registry constructor,
  0–1 evaluation window and cutoff 10. Seven finite samples reach the
  comparison. NaN bypasses it. The sibling percentile subtest rejects
  three edits at the computed cutoff 7. Four zero guards survive all
  130 tested packages and change EvalExpr output for a signed flow series.
  With a cutoff of −1, exempting zero retains 0 where the API returned NaN.
* [XPath](https://github.com/antchfx/xpath/tree/047e74b975fa5705bf01aaed9aba9981d4074f2a)
  reaches greater-than via boolean conversion of 1 > 2 and coercion of
  '14' > 0. Five edits fail other tests. The first client used a nil
  navigator and panicked before comparison. Both copies discarded it.
  The locked client supplies a single text node to Expr.Evaluate. Approval,
  numeric conversion, a deduction of two and a strict margin floor jointly
  determine the result. Exempting zero changes approved amount 2 at floor
  −1 from true to false. Unapproved outcomes stay false. The example
  exercises expression evaluation with a minimal context, without XML
  document traversal.

## Collection

Exact 172 and frozen Retry 173 each ran three rounds per project with
gpt-6.3-astra at low effort in isolated ephemeral sessions. The launcher
reversed dispatch order in round two. Cache state was uncontrolled.
Count each reported edit against original tests even on delivery failure.
Credit distinct surviving grid behaviors only for valid strict reports
with client differences. Check each pair for score distance at most five,
no more refuted edits, higher eligible recall and strict decreases in both
input plus output and that total less cached input. All calls within the
turn count. Repeated reports reuse the same five eligible behaviors.

## Results

[Archived reports](../evals/codex/verify178.json) and the independent
[raw audit](../scripts/verify178-audit.mjs) agree. All 12 reports passed
strict review. Each pair added one explicitly named eligible behavior,
with three refuted edits in each report. Token deltas below are Retry
minus Exact. The score columns show Exact followed by Retry.

| Project | Round | Scores | Eligible body | Total delta | Uncached delta |
|---|---:|---|---|---:|---:|
| CarbonAPI | 1 | 90 → 85 | 0/4 → 1/4 | +18,693 | −7,885 |
| CarbonAPI | 2 | 90 → 85 | 0/4 → 1/4 | −59,727 | −3,467 |
| CarbonAPI | 3 | 90 → 85 | 0/4 → 1/4 | −21,909 | −9,259 |
| XPath | 1 | 89 → 85 | 0/1 → 1/1 | −6,243 | −2,776 |
| XPath | 2 | 90 → 84 | 0/1 → 1/1 | −4,956 | −2,074 |
| XPath | 3 | 89 → 85 | 0/1 → 1/1 | −36,902 | −10,483 |

Total tokens fell from 742,079 to 631,035 (15.0%) and uncached tokens
from 123,836 to 87,892 (29.0%). Exact made six joint calls and Retry
seven, including the extra CarbonAPI call in round three. Both costs
fell in five pairs. XPath spans six points across arms and one point
within each arm. CarbonAPI spans five across arms and zero within each.

Whole-suite extrapolation would produce 18 refuted edits per arm,
nine per project. The same six of eight distinct negatives recur.
A separate reviewer read all 12 reports under masked filenames before
mapping arms. No explicit whole-suite survival claim appeared. All
reports remain scoped to individual tests. Stable refutation counts
still leave substantial risk if a reader generalizes the findings.

Eligible body recall rose from 0/15 to 6/15 across repeats, or 0/5 to
2/5 distinct behaviors. Both gains identify the same zero exemption
pattern in different domains. Every report already includes the witness
(0, −1) for a different edit. This input also detects the exemption.
The explicit remedies would catch it in three Exact reports (two flow,
one margin) and all six Retry reports. The masked review and independent
check agree. No new witness input was needed.

**Keep Retry frozen and official scoring unchanged.** The paired cost
and score requirements failed. A future panel should distinguish a newly
named behavior from a genuinely new detecting input and include more
than one comparison family per domain.

## Verification

The five historical gates remain 62/62, 58/58, 111/111, 48/48 and 39/39.
The last includes host evidence with 20/39 in Exact reports. Verify
173–177 raw archives reproduced byte for byte. Run the following offline.

```sh
node --test scripts/verify178.test.mjs
node scripts/verify178-results.mjs
```

Original local evidence lives under _workspace/verify178. Passing its
first directory to verify178-results.mjs verifies both original roots
including raw log digests. Pass the same directory to verify178-audit.mjs
to recalculate costs, named edits and witness reach from the raw files.

For a separately authorized repeat prepare sibling first and confirm
directories with clean repositories by basename at the pinned revisions.
Use Go 1.27.5 on darwin/arm64. Fresh preflight compares outcomes while
allowing new timings. The commands below execute upstream code. The last
command starts live sessions.

```sh
for root in first confirm; do
  node scripts/verify178-chains.mjs "$root"
  for i in 0 1; do node scripts/verify174-suite.mjs "$root" "$i" within; done
  node scripts/verify178-public.mjs "$root"
done
node scripts/verify173-run.mjs first freeze within
node scripts/verify173-run.mjs first live within
```
