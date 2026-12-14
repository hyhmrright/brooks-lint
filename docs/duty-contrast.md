# Explicit helper scope and fixed behavior checks

This experiment keeps the shipped Health Score unchanged. The previous
[rounding replay](retention-panel.md) produced deductions of 105, 95 and
105. Clipping at zero hid half the spread.

## Discovery

The Round-to task included a helper, while the shared prompt directed
the reviewer to put helper findings after the summary without scoring
them. The first report did exactly that. A separate arm explicitly names
both relevant helpers and opts into scoring their decisions. The default
named-entry prompt remains unchanged for historical replays.

Three isolated read-only Codex sessions per row used gpt-6.1-terra at low
reasoning effort. Each received the pinned files, source candidates and a
witness format. Sessions had no access to edits, execution results or
other reports. The two new repositories cover Windows device names and
URL query processing. All three are JavaScript projects by one maintainer.
Round-to and its expanded catalogue were known before this comparison.
The helper arm was added after observing the scope conflict. It uses new
sessions, so the difference includes sampling variation.

| Scope | Recomputed balanced scores | Output candidates | Exact edits | Experimental spread |
| --- | --- | --- | --- | --- |
| Round-to, original scope wording | 95, 90, incomplete | 3/23 | 0/23 | unavailable |
| Round-to, helpers included | 20, 35, 50 | 17/23 | 9/23 | 10 |
| filename-reserved-regex | 25, 30, 60 | 6/6 | 4/6 | 40 |
| normalize-url | 90, 80, 95 | no survivors | no survivors | 10 |

Counts use the union across three reports. The incomplete report had
unparsed fields in the helper appendix. Its parsed finding remains in
the evidence and the score stays unavailable. Two helper-arm reports
miscalculated their scores (25 and 40). The table uses the deterministic
scorer. The older output-only measurement cannot establish exact recall.

A JSON witness supplies arguments, original and changed outputs, and a
literal substitution. Only maintainer-defined edits run. The classifier
compares the resulting line at the cited candidate with the executed
edit and requires both outputs to match. Equivalent rewrites with
different spelling may remain unresolved. An outcome alone can nominate
several candidates. It cannot confirm or refute the proposed edit.
All 229 changed input/output pairs from blocked primary edits were
rejected in the exact-edit control.

## Scoring and intervention

A duty receives credit only if tests catch every reviewed edit in its
group. A survivor with no distinguishing fixed probe keeps a duty
unresolved unless another survivor already establishes the gap.
Fixed inputs precede report examples. Two extra rounding inputs cover
scaling noise and a negative non-tie missed by the old sweep.
The denominator counts distinct reviewed duties, independent of report
volume. Adding duplicate edits or repeated assertions earns no credit.

| Scope | Protected duties | Best single extra assertion | Generated assertions | Surviving edits before and after |
| --- | --- | --- | --- | --- |
| Round-to | 4/25 (16%) | 36% | 11 | 23 → 0 |
| filename-reserved-regex | 4/9 (44.44%) | 55.56% | 6 | 6 → 0 |
| normalize-url | 9/9 (100%) | 100% | 0 | 0 → 0 |

The single-assertion column simulates an exact baseline comparison.
Greedy selection repeatedly takes the input distinguishing the most
remaining survivors. A separate Node run added the selected comparisons
to temporary test copies and checked the failure count for every edit.
The original implementation supplies the expected values. Review the
contract before accepting these characterizations as regression tests.

For the full-report stress test, start with the protected percentage.
An exact verified gap already in the inventory incurs only the critical
premium, once per duty. Findings refuted in full by upstream tests are
recorded separately. Every other pending finding keeps its balanced
deduction. Leave the result unclipped. The three helper-arm values were
−34, −39 and −29. Negative values expose overlap between pending claims
and the fixed inventory. This combination fails the five-point target
and is unsuitable for production. A constant inventory alone cannot
measure discovery consistency.

The primary URL catalogue caught one incorrect claim about key order.
Three additional reviewed substitutions selected after reading reports
confirmed two gaps (filtering with sorting disabled and case-sensitive
keep lists) and refuted a second sorting claim. These challenges are
excluded from primary scores, generated assertions and blind recall.
Unverified claims remain open. No general false-positive rate follows
from these controls.

## Reproduction

The offline command checks the pinned data. For execution, place trusted
clones with the commits listed in `evals/codex/contrast-projects.json`
under PARENT by repository basename. Execution runs upstream code.
The recorded environment used Node 26 and Python 3.13.

```sh
node scripts/contrast-panel.mjs
node --test scripts/contrast.test.mjs
node scripts/contrast-panel.mjs --execute PARENT > /tmp/contrast-replayed.json
cmp /tmp/contrast-replayed.json evals/codex/contrast-observations.json
node scripts/contrast-panel.mjs --strengthen PARENT
```

For opt-in fresh discovery use `--discover PARENT MODEL` and
`--paired PARENT MODEL`. Append both printed directories in that order
to `--execute PARENT` for trace verification and fresh analysis.
Use `--verify ORIGINAL_DIR PAIRED_DIR` with the original private traces.

The [equivalence replay](equivalence-panel.md) checks additional spellings,
bounded scores and three new cross-language scopes.
