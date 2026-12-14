# Equivalent edits and score stability

This offline experiment leaves the shipped Health Score and the earlier
[contrast](duty-contrast.md) unchanged. Three isolated read-only Codex
sessions per new project used gpt-6.1-terra with low reasoning. Each saw
the pinned source, scoped tests, candidate lines and witness format.
The sessions did not see the edits, observations or other reports.
The sample is small and the interpretation rules were developed with
access to the reports. These are exploratory results.

## Measurement

For each reviewed duty, require every fixed edit to fail the original
suite before counting the duty as covered. Only fixed probes establish
gaps for scoring. Extra report inputs can bind evidence. In CleanPath,
three ways of selecting the decoded path share one duty. Their separate
edit counts can overstate behavioral recall.

Match the original and changed result and the edited source line.
Preserve literal matches first. For a unique alternative, allow only
reviewed forms in the pinned function. The finite precision branch can
reverse its arms, the product before division can keep parentheses,
and two pure signed-zero checks can exchange order. In CleanPath, if the
raw and decoded paths are equal, either assignment gives the decoded
path. In Python, omitting the optional regex flags gives zero flags.
These rules depend on the source and domain. Identical observed results
alone cannot establish equivalence. Never execute a submitted edit.

The parser can recover transposed fields and a single explicit replacement
when the JSON uses literal placeholders. This recovery is post hoc.
Inputs outside the adapter, including very large remap numbers, remain
unresolved. Report syntax, missing inputs and unreviewed edits can all
affect the residual cost. A matched change shows a behavioral difference
that survived scoped tests. Contract validity still needs review.

Compute 100 times covered duties divided by total duties plus residual
deductions in balanced warning units. The residual keeps pending findings
and one critical premium per verified duty. A verified warning already
counted in the inventory costs nothing extra. The result stays bounded
but can compress disagreement and can reward omission of pending claims.
Require three complete reports, a positive covered count, no unresolved
duties or findings, the same verified duties covering every fixed gap,
and both score spread and residual deduction spread at most five.
This gate cannot detect omitted issues outside the fixed inventory.

| Scope | Covered | Literal → verified edits / survivors | Recomputed scores | Experimental scores | Spread | Pending counts |
| --- | --- | --- | --- | --- | --- | --- |
| go-chi/chi CleanPath | 2/4 | 2 → 3/5 | 75, 70, 80 | 22.22, 28.57, 33.33 | 11.11 | 5, 3, 2 |
| jaraco/jaraco.text simple_html_strip | 3/7 | 2 → 2/4 | 70, 75, 85 | 27.27, 30, 37.50 | 10.23 | 4, 3, 1 |
| antfu/utils remap | 3/5 | 1 → 1/3 | 75, 70, 80 | 33.33, 30, 37.50 | 7.50 | 4, 5, 3 |
| roundTo with helpers | 4/25 | 9 → 12/23 | 20, 35, 50 | 11.76, 11.43, 12.12 | 0.69 | 9, 10, 8 |

Spreads use unrounded values. No scope passes. The rounding residual still
varies by ten points. On the earlier name and URL scopes the experimental
spreads are 11.72 and 15. The original incomplete rounding arm remains
unscored. The new suites caught eight of twenty reviewed edits. All 40
changed outputs for those eight controls remain blocked. This bounds
the regression check to the panel and leaves broader false positives open.

## Reproduce

Run `node scripts/equivalence-panel.mjs` for the frozen results and
`node --test scripts/equivalence.test.mjs` for controls. For live replay,
clone the repositories in `evals/codex/semantic94-projects.json` beneath
a common parent using their basenames and fetch the specified commits.
Use trusted snapshots and an isolated environment. Set BROOKS_PYTHON to
Python 3.13 and BROOKS_NODE_MODULES to a directory with Vitest 3.2.4.
Go needs the local toolchain. Only TestCleanPath, the function's four
doctests and the three math tests are in scope. Python loads the selected
function alone. Go loads the pinned router files for the test.

```sh
node scripts/equivalence-panel.mjs --execute "$parent" > replay.json
cmp replay.json evals/codex/semantic94-observations.json
node scripts/equivalence-panel.mjs --verify "$originalTraceDirectory"
```

Raw traces are private. A separate opt-in collection uses
`--discover "$parent" "$model"`. Supply that run directory as the final
argument to `--execute "$parent"` to verify and execute a fresh panel.

The [follow-up experiment](grammar-panel.md) checks additional edits,
tests proposed groups with shared assertions and tracks missed duties
across rounds.
