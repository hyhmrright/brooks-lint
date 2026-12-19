# Verify 179 — recursive equality and guarded limits

## Before collection

The [screen](../evals/codex/verify179-screen.json) accounts for 107 unique
names. Two large repositories were set aside before cloning. Of 105
attempts, 91 resolved to the requested remote and 14 failed or collided
by basename. The scan selected simple Go comparisons supported by the
frozen calculator. It gives no completeness verdict for excluded projects.

Nine preliminary default suites ran. QFrame failed TestQPlot, dataframe-go
lacked dependency checksums and golang-geo lacked a module. Validate and
ozzo-validation appeared in earlier screening. The latter had mixed results
including a TestMinError panic, retained outside the blind panel. BuntDB's
index ordering and Pongo2's generic operands were set aside. The two
selected repositories have no earlier recorded panel or screening match.
Training exposure is unknown.

The [manifest inputs](../evals/codex/verify179-projects.json) pin 56 original
Go files including 19 tests. Two clean checkouts per revision ran the full
default suite with Go 1.27.5 on darwin/arm64. Instrumentation and individual
edits used overlays. Inverting the target broke each scoped test. Traced and
untraced public clients agreed on baseline outputs. Separate QA checked
both reference classes in each repository before launch. A surviving edit
is a demonstrated test omission on these inputs, not a production defect.

* [goval](https://github.com/maja42/goval/tree/d7e7094e5ad97dd16390542ec141d81a2a092ac4)
  reaches integer equality 28 times in Test_Equality_Arrays through both
  equality and negation, with equal pairs of 42, 45 and 34. The inventory
  reconciliation client compares nested SKU and signed stock adjustments
  through Evaluator.Evaluate. A draft with single-quoted strings failed
  lexing and was discarded before freezing. Numeric dispatch changes from
  0 to 1 for unequal deltas (0,1) or (1,0) under the respective zero
  exemptions. Both edits survive. Three others fail ternary, equality
  or membership tests across the two tested packages.
* [go-tagexpr](https://github.com/bytedance/go-tagexpr/tree/67da08d2c3c3210d423da48522c533264024bc48)
  evaluates three TestIssue5 fields at 1500 seconds against 86400.
  The public scheduling client uses MustRun and Eval with a cross-field
  cap. A disabled slot bypasses the comparison for all 36 inputs.
  When enabled, the one-second relaxation accepts (1,0), a nonzero-cap
  guard rejects (0,0), and a zero-cap exemption accepts (60,0). All three
  survive five tested packages. TestExpr or TestOperator refutes the
  other three. Two edits agree on integer inputs but differ on fractions,
  so count actual refuted edits separately from grid behaviors.

The second copy reported extra TestIssue12 failures for edits 4 and 5.
The unchanged map-order test produced the same reversed entries 7 times
in 50 runs. Each affected whole suite ran once more. TestOperator still
failed for edit 4 and edit 5 passed. The archive pins both original logs
and both repeats. Replay checks the reversed pair at spec_range_test.go:30.
Fresh preflight stops on unexpected failures.

## Paired blind reports

Three interleaved rounds used Codex CLI 0.179.0, gpt-6.3-astra at low
effort and separate read-only ephemeral sessions. Exact172 and frozen
Retry173 received the same unmodified Go files, target, scoped tests,
measured controls and grid per project. Neither received reference labels,
client outputs or peer reports. This measures assisted review of one
predicate per project. Repetition does not increase the project count.

| Project / round | Score Exact → Retry | Total Exact → Retry | Uncached Exact → Retry | Both down |
| --- | --- | --- | --- | --- |
| Stock 1 | 95 → 90 | 111862 → 101057 | 11411 → 16500 | No |
| Stock 2 | 93* → 90 | 129358 → 94467 | 18697 → 10918 | Yes |
| Stock 3 | 94 → 88 | 107596 → 78414 | 19457 → 11341 | Yes |
| Slot 1 | 90 → 85 | 80529 → 56049 | 17559 → 15530 | Yes |
| Slot 2 | 90 → 84 | 80340 → 111408 | 17331 → 12237 | No |
| Slot 3 | 90 → 85 | 104240 → 74997 | 14415 → 10574 | Yes |

The asterisk marks a host recovery. Exact stock 2 changed wording after
its check, so the final digest did not match. Interactive delivery passed
5/6 for Exact and 6/6 for Retry. Both arms stayed within two points across
repeats of a project. Two paired gaps reached six. Across both arms the
ranges were seven for stock and six for slots.

All charged input and output tokens including retries fell from 613,925
to 516,392 (15.9%). Subtracting cached input gives 98,870 to 77,100
(22.0%). There were seven versus eight joint calls. Cache conditions
were uncontrolled. Both costs fell in 4/6 pairs and 3/5 strictly
comparable pairs. The stock first round added 5,089 uncached tokens.
The slot second round added 31,068 total tokens.

## Independent checks

The [audit](../scripts/verify179-audit.mjs) joins each findings tuple to
its actual changed public output, even when another edit supplied that
input. Distinguish the following observations.

* **Detecting inputs.** Both arms used (0,1) and (0,−1) for stock and
  (0,0) and (1,0) for slots. They expose four of five distinct omissions.
  Retry's extra stock input (0,0) detects only a refuted edit. No pair
  adds an effective input or exposes another omission. The non-strict
  pair has raw observations only. Treating a failed receipt as an empty
  set would invent two new inputs.
* **Explicit body recall.** Both arms name only the one-second relaxation,
  for stock 0/6 and slots 3/9, or 3/15 each including repeats. On the
  five strict pairs this is 3/13 each. Neither an already detecting
  input nor a new input gained any named behavior.
* **Whole-suite risk.** An independent reviewer read all 12 reports under
  masked filenames before mapping arms. No report explicitly claimed
  whole-suite survival. If generalized to the whole suite, refuted edits
  rise from 2 to 3 in every pair, 12 to 18 overall and 4 to 6 distinct.
  Test_In rejects the added stock guard and TestOperator rejects the
  added slot guard. Count all reports for risk, including the recovery.
* **Remedies.** Only the recovered Exact stock report proposes both
  argument orders, which would also detect the right-zero exemption.
  The [supplemental client](../evals/codex/verify179-remedies.json)
  replays the original fixed tags outside the frozen grid. At 86401
  seconds the relaxed limit flips F1 and F3. Minute alignment masks F2.
  Retry slot 2 incorrectly associates (0,0) with F3. The unchanged
  field always compares against 86400. A variable cap makes the tuple
  reachable but requires another rule. This error passed strict delivery.

**Keep Retry frozen and official scoring unchanged.** The extra guard
in each project was already covered outside the scoped test. Future
experiments should check sibling assertions and whether the named caller
can actually supply the proposed inputs before crediting a remedy.

## Verification

The five historical gates remain 62/62, 58/58, 111/111, 48/48 and 39/39.
The last includes host evidence, with 20/39 in the original Exact reports.
Verify 173–178 regenerated byte for byte. Offline replay uses the pinned
[reports](../evals/codex/verify179.json).

```sh
node --test scripts/verify179.test.mjs
node scripts/verify179-results.mjs
```

Local raw evidence lives under _workspace/verify179. Pass its first
directory to verify179-results.mjs to verify both roots and regenerate
the archive, or to verify179-audit.mjs to audit raw answers and usage.
For an authorized repeat, prepare sibling first and confirm directories
with clean checkouts by basename at the pinned commits. The following
runs upstream code. Only the last command starts live sessions.

```sh
for root in first confirm; do
  node scripts/verify179-chains.mjs "$root"
  for i in 0 1; do node scripts/verify174-suite.mjs "$root" "$i" structures; done
  node scripts/verify179-public.mjs "$root"
done
node scripts/verify173-run.mjs first freeze structures
node scripts/verify173-run.mjs first live structures
```
