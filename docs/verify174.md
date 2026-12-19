# Verify 174 — frozen Retry on three new repositories

**Keep scoring unchanged.** All three rounds reproduced the aggregate
token reductions and a one-behavior gain in the report body. The only
increment affected malformed spreadsheet references in the public probes.
This does not demonstrate better recall on valid complex business inputs.

## Design

The [Retry freeze](verify173.md) at `b42686c` reproduced byte for byte
before new sessions. Its manifest SHA-256 was
`1cd32b04e99a1c5a92ac4696a47183c7be01ab17ad521aeca1634e8923e1aa69`.
Only the project data and numbered read ranges changed for the new panel.
The [holdout](../evals/codex/verify174-projects.json) manifest including
prompt digests and replay locks was frozen before collection at
`7c92030f7ef2cd8bc24df166a60e90ea75d9eddbb45504fb024a07e3405583c1`.

Each arm received the same unmodified tracked Go files for each repository,
225 files across the panel including 121 original test files. All three
repositories were absent from previous tracked panels. We selected for
calculator compatibility and traceable rules. Model training exposure is
unknown. Isolated ephemeral sessions had no prior answers, reference list,
expected scores or runtime results. They received a target, a local test
scope, inputs and controls. Retry retained its read hints, literal edit
anchors and at most one extra preflight edit. This measures assisted
transfer to reports. It does not measure unaided discovery.

The schedule interleaved Exact 172 with its Go adapter and frozen Retry
in three batches, reversing launch order in round two. Each batch used six
sessions with gpt-6.3-astra at low effort. Only three projects are independent.
The denominator counts distinct output differences over a finite domain,
repeated three times. No host additions receive body credit. We required
strict delivery against the final Markdown, no increase in refuted edits,
at most five points of spread per project, higher body recall and lower
cost on both measures per round. Cache state was uncontrolled.

## Paired results

| Round | Body Exact → Retry | Total tokens Exact → Retry | Uncached Exact → Retry |
| --- | --- | --- | --- |
| 1 | 8/11 → 9/11 | 315,507 → 266,789 | 56,633 → 39,543 |
| 2 | 8/11 → 9/11 | 424,646 → 258,035 | 54,439 → 49,436 |
| 3 | 8/11 → 9/11 | 340,100 → 212,880 | 57,308 → 48,546 |
| All | 24/33 → 27/33 | 1,080,253 → 737,704 | 168,380 → 137,525 |

Both arms delivered 9/9 strictly with no invalid calculator examples.
All calls count, including Retry's second joint call on Excelize in round
one. Total input plus output fell 31.7%. Subtracting cached input once
gave an 18.3% decline. Uncached usage fell in all nine pairs. Total usage
rose in two pairs, Excelize round one and apd round three. Across all 18
sessions usage was 1,817,957 total and 305,905 uncached.

| Project | Provisional score Exact → Retry | Body per round | Suite-refuted edits per round |
| --- | --- | --- | --- |
| Carbon | 85 → 85 | 2/2 → 2/2 | 1 → 1 |
| apd | 90 → 90 | 2/2 → 2/2 | 4 → 4 |
| Excelize | 75 → 70 | 4/7 → 5/7 | 0 → 0 |

Scores repeated exactly within each arm. The five-point difference is a
second charge for overlapping protection. The added group shares a remedy
with an existing group.

## Independent caller and suite checks

We ran the original default Go suites on each clean pinned checkout and
then on 21 individual production-line overlays with Go 1.27.5 on Darwin
arm64. No original test changed. Go test data outside the Go files was
available to the runtime checks. Separate stack probes captured each
scoped test path. Separate public clients checked observable differences.
These follow-ups were withheld from the reviewers and never changed the
frozen controls or scores.

- [Carbon](https://github.com/dromara/carbon/blob/5241bdc29bb5ef192335ce61ea127ede74adf7ba/comparer_unit_test.go#L270-L292).
  Nil, empty and parse failures bypass the decision. NewCarbon reaches
  IsLeapYear with year 1. Parse supplies 2015 and 2016. The frozen input
  omitted 1. Changing the 400-year remainder test to equality with 1 fails
  both the scoped zero case and DaysInYear. All six reports retain that
  tuple, even though Retry round two flags the conflict in prose.
  Other edits with the same finite fingerprint survive. Public checks
  confirm changes to leap status, year length and Format("L") for 1600
  or 1700. Eight of nine edits survive.
- [apd](https://github.com/cockroachdb/apd/blob/e9c7a71a857984d501506a2ab1c5e6cc65be937d/decimal_test.go#L746-L801).
  Quantize → quantize → Rounder.ShouldAddOne → roundHalfDown sees −1
  twice, for aliased and separate destinations. Public Quantize flips
  ties or above-half outcomes including negative values. All four edits
  fail TestGDA, including addx294 or addx643. Local gaps are real but
  claiming missing repository protection would be incorrect.
- [Excelize](https://github.com/xuri/excelize/blob/163c7cc0441a2c03d1602f7a1ea3050313567d70/adjust_test.go#L813-L822).
  InsertRows → adjustHelper → adjustRowDimensions → adjustSingleRowFormulas
  → adjustFormula → adjustFormulaRef → isExternalSheetReference sees
  [0,2,10] twice. Forcing false loses quotes and fails line 820.
  All eight candidate edits survive. The extra Retry edit accepts opening
  brackets at byte zero regardless of closing position. Only `[abc!A1`
  and `[!]A1` changed among nine client inputs. Other edits can make
  InsertRows return a column error for `Sheet1!Table1[Col1]`. The client
  sets formula text without constructing a backing table. Its first run
  stopped on that error. The completed probe records errors as outputs.

Counting each submitted edited line once per report gives 15/54 versus
15/57 refuted by original tests. After removing caught lines and excluding
behaviors with no surviving edit, body coverage is 18/27 versus 21/27.
Test survival alone cannot prove a valid user-facing gap. This checks
specific edits against whole default suites, without estimating the
qualitative false-positive rate of unrestricted repository reviews.
Before adoption, capture actual arguments including defaults before
freezing, and require independent gains on valid public calls.

## Reproduction

Run `node scripts/verify174-results.mjs` offline. Historical checks remain
62/62, 58/58, 111/111, 48/48 and 39/39. These are separate frozen replays.
The last includes host evidence with 20/39 in Exact's own reports.

For an explicitly authorized repeat use a fresh ignored ROOT containing
the three clean pinned checkouts by basename. Run the following in order.
The live step uses Codex and the Go steps execute upstream code.

```sh
node scripts/verify173-run.mjs ROOT freeze holdout
node scripts/verify173-run.mjs ROOT live holdout
for i in 0 1 2; do node scripts/verify174-suite.mjs ROOT "$i"; done
node scripts/verify174-chains.mjs ROOT
node scripts/verify174-public.mjs ROOT
node scripts/verify174-results.mjs ROOT > ROOT/archive.json
```

The [archive](../evals/codex/verify174.json) retains final reports, usage,
calculator receipts, stack summaries, test outcomes and client differences.
Raw sessions and logs remain under ignored `_workspace/verify174`.
