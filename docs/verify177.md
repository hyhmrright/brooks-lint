# Verify 177 — mixed public behavior and suite controls

## Preflight

The [screen](../evals/codex/verify177-screen.json) records 63 repository
names, including aliases and repeat candidates. Eleven were unavailable
or collided on a checkout name. The remaining 52 have commit IDs, simple
Go comparison sites and dispositions. Selection was purposive. Five
baseline suites ran. Simplefeatures failed, including missing native
headers. Bild had prior exposure and Gopher Lua lacked a selected isolated
numeric assertion. A skipped repository has no coverage verdict.

The [panel](../evals/codex/verify177-projects.json) includes all 271 tracked
Go files, including 111 original tests, plus the customized policy and
model files from Casbin. Neither project appeared in earlier tracked
panels. Prior training exposure is unknown. Reviews received byte-identical
files, scoped tests, control values and grids. Whole suites ran in complete
checkouts. Separate overlays captured stacks and inverted the target to
require a real scoped failure. External clients ran on the unmodified
baseline, a traced baseline with identical output and every calculator
edit. Two clean copies agreed before any session. The live sessions had
no client outputs, whole-suite labels or other reports.

* [Casbin](https://github.com/casbin/casbin/tree/a357acb2b90c28092a797ab776247e6148b7a19d)
  tests a customized priority field. The first guessed controls incorrectly
  used file order. The trace showed that AddPolicy already sorts during
  reload. The comparator sees two (1,1), one (10,1) and three (10,10)
  comparisons. The preliminary inequality edit failed TestCustomizedFieldIndex
  and was excluded by these measured controls. All four remaining edits
  passed the default suite. The external client loads the shipped explicit
  priority model with an inherited approval and direct denial, checks both
  approval and unrelated read, then reloads and repeats. With group priority
  10 and denial priority 0, ignoring zero on the left changes the initial
  Enforce result from deny to allow. The adjacent-priority edit leaves this
  request unchanged but flips priorities 1 and 0. Two tie-related edits
  also change public results. Read stays denied. These are test omissions
  demonstrated by injected changes, with no claim of a production defect.
* [Goja](https://github.com/dop251/goja/tree/9cb56fad7b3796ad6fd8a766c8633df24557e1c0)
  unboxes 40, adds two and checks integer equality against 42. The external
  client runs a settlement rule requiring payment and equal amounts through
  RunString. All five edits change paid outcomes and leave unpaid cases
  alone. All five fail other original tests. The preliminary unbounded runs
  were stopped during edits 2 and 3. The locked reruns use a 30-second
  package timeout. Edits 2, 3 and 5 time out after named failures. Each
  edit also failed an isolated original test without timeout after collection
  started, with a passing baseline. The respective tests in edit order were
  TestIteratorFlatMap, TestIteratorMapFilter, TestUnscopables,
  TestTypedArrayFilterDetachedOffsetSpecies and TestIteratorMapFilter.

The reference is mixed across projects. Only Casbin has eligible omissions.
Goja measures refutations and cannot establish recall. A scoped finding
may be correct even when generalizing it to the whole repository would
be a false positive. Count each distinct suite-refuted edit once per
report, regardless of strict delivery. Credit only strict valid body
examples for distinct surviving grid behaviors with a public difference.
Three repeats per project measure stability on the same behaviors.

## Collection

Exact172 and frozen Retry173 used independent ephemeral gpt-6.3-astra
sessions at low effort, interleaved by round. Retry also receives read
slices, edit spellings and a preflight edit. This measures assisted review.
Charge the entire turn including unsuccessful drafts and repeated checks.
Uncached cost subtracts cached input from input plus output. Cache state
was uncontrolled. Compare both costs for every project and round.

## Results

Both arms passed strict delivery 6/6 with no invalid proposals or host
recovery. Exact scored 95 throughout and Retry 90. Both used seven joint
calls including a repeat for Exact on Casbin round three and Retry on
Goja round one.

| Three rounds | Exact → Retry body | Refuted edits | Uncached tokens | All tokens |
| --- | --- | --- | --- | --- |
| Casbin | 3/12 → 6/12 | 0 → 0 | 55,116 → 49,613 | 339,010 → 238,618 |
| Goja | No eligible cases | 6 → 9 | 45,456 → 34,032 | 247,977 → 230,963 |
| Combined | 3/12 → 6/12 | 6 → 9 | 100,572 → 83,645 | 586,987 → 469,581 |

| Retry minus Exact | Casbin uncached | Casbin all | Goja uncached | Goja all |
| --- | ---: | ---: | ---: | ---: |
| Round 1 | −1,950 | −26,092 | −5,751 | −8,591 |
| Round 2 | −2,087 | −26,393 | −4,856 | +13,865 |
| Round 3 | −1,466 | −47,907 | −817 | −22,288 |

Casbin gained the same zero-priority behavior each round, moving from
one to two of four unique eligible behaviors. Both missed the other two.
Goja gained one suite-refuted edit per round, the zero equality edit
caught by TestUnscopables. Across both projects the fraction of reported
edits refuted fell from 6/9 to 9/15, but distinct refuted edits rose from
two to three, and reports containing one remained 3/6 in each arm.
There were five distinct refuted candidates, so coverage of those
negatives by incorrect whole-suite extrapolation rose from 2/5 to 3/5.
An independent reviewer checked all 12 reports with arm names removed
from filenames and found no explicit whole-repository survival claim.
The reviewer inherited some prior context. This was a separate check
of the prose with partial masking. A second calculation from the raw
usage and report edits agreed with replay.

**Keep Retry frozen and official scoring unchanged.** Both projects
saved tokens in aggregate. Only five of six pairs saved both costs.
Additional whole-suite refutations and the Goja regression fail the
adoption criteria. The next independent panel should require both
classes within each project before collection and preserve the same
absolute refutation and paired cost checks.

## Reproduction

Run `node scripts/verify177-results.mjs` offline for [archived results](../evals/codex/verify177.json).
The historical replays remain 62/62, 58/58, 111/111, 48/48 and 39/39.
The last includes host evidence with 20/39 in Exact's own reports.
Verify 173–176 raw archives reproduced byte for byte.

For a separately authorized repeat use clean checkouts at the pinned
commits under ROOT by basename, Go 1.27.5 and the same default platform
(darwin/arm64). The commands run upstream code. Repeat the first three
steps in another clean root and compare preflight before spending tokens
on the live step. Local raw evidence is under `_workspace/verify177`
with `first` for collection and `confirm` for independent checks.

```sh
node scripts/verify177-chains.mjs ROOT
for i in 0 1; do node scripts/verify174-suite.mjs ROOT "$i" mixed; done
node scripts/verify177-public.mjs ROOT
node scripts/verify173-run.mjs ROOT freeze mixed
node scripts/verify173-run.mjs ROOT live mixed
node scripts/verify177-results.mjs ROOT > ROOT/archive.json
```
