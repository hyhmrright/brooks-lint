# Python clamp evidence replay

The [previous panel](behavior-verdict.md) left a 30-point raw spread on
pydash. Reuse that scope and compare a new function scope in boltons, a
repository previously used for floor. This is a targeted retrospective
experiment. The implementation evolved during collection. Neither the
mutation catalog nor the grading policy is an independent holdout.

## Method

Run three isolated low-reasoning gpt-6.1-terra sessions per project per
prompt. Both prompts request a full balanced review and proposed T5
assertions. Only the second includes source sites and argument variation
instructions. No session sees mutations, grades, grids or prior reports.
The 12 fresh reports and original raw scores remain available.

Extract only the pinned clamp definitions. Replay all 12 pydash parameter
cases or the 12 boltons assertion expressions, including keyword arguments,
infinities and NaN. These adapters omit the surrounding framework. Use
positional finite numeric probes. A single bound caps pydash but provides
a minimum in boltons. Reversed bounds give the lower argument in pydash
and raise ValueError in boltons. Check the original against a separate
ordering calculation on every grid input and an independent branch
calculation for report arguments. No report content is compiled.

Generate edits from Python guards, conditional returns and numeric operands.
Also rerun the 13 pydash edits from the prior experiment. Require matching
line, original and changed outputs and scoped test verdict, even for the
caught control. Recompute witnesses on three scaled grids (1, 3 and 7),
each containing zero, positive and negative integers and fractions. These
grids overlap and test related behavior. They are not independent samples.
A missing witness stays missing. No historical credit fills a later gap.

Group same-line edits only when their changed inputs and outputs agree
on all three grids. Report arguments can split a group. Finite agreement
does not prove semantic equivalence. Compare group IDs and pending symptoms
as well as totals. Record direct model hits separately from automatic
execution. An assertion distinguishing a surviving edit measures test
utility. It does not prove that the proposed prose edit is equivalent.

The experimental score assigns a balanced Warning to each distinct observed
contract violation and keeps unresolved deductions at their original weights.
Multiple variants can still share a remedy. This rule can overcharge a small
function. Its absolute scores are not calibrated Health Scores. The shipped
guide, scorer and presets are unchanged.

## Results

| Scope and arm | Original scores | Primary execution | Exploratory adjudication |
| --- | --- | --- | --- |
| pydash autonomous | 85, 60, 80 | 20, 20, 20 | 20, 20, 20 |
| pydash assisted | 45, 50, 45 | 15, 20, 20 | 20, 20, 20 |
| boltons autonomous | 80, 70, 80 | 65, 60, 65 | 50, 50, 50 |
| boltons assisted | 65, 60, 60 | 45, 50, 55 | 50, 50, 50 |

All 12 historical pydash survivors still passed the original scope and
changed outputs. Both historical arms replayed at 20 in every round under
the expanded inventory. Primary direct union increased from 11 to 15 of
17 surviving edits on pydash and 3 to 4 of 5 on boltons. No prior autonomous
union hit disappeared. Each project lost one previously stable direct hit.
Execution reproduced these in every grid. The 11 caught primary controls
received no credit. Adding the first grid's distinguishing assertions
caught all primary survivors. Four additional boltons groups escaped this
repair, showing the limit of the initial catalog.

The primary boltons autonomous scores of 65 in rounds one and three mask
different unresolved symptoms. Further return-path edits selected after
inspection are reported separately. For adjudication, link a raise to its
guard or an omitted argument to an explicit default comparison only when
exactly one linked survivor changes output and no direct change matches.
Three boltons assertions used these links. The keyword-only invocation
of an upper bound with no lower argument is outside the positional grid.
One such edit remains unmeasured.

The assisted pydash report predicted -1 for clamp(-2, -1). Both the original
and contract return -2. Quarantine this incorrect assertion without granting
a hit. A separate generated witness clamp(0, -1) returns -1, changing to 0
when the cap becomes absolute. The rejected claim remains visible and
blocks acceptance. Mixed, critical and non-T5 findings retain their weights.

All four exploratory series have matching active identities within each
series. Neither project passes the full gate. Identical execution scores
reflect a common inventory, not identical autonomous diagnosis. One incorrect
expected value, an unresolved domain and unstable direct hits prevent claims
of unchanged false positives or generalization.

## Replay

Run `node scripts/recheck-panel.mjs` offline. For native replay, put the
two clones listed in `evals/codex/recheck106-projects.json` under their
repository basenames in a common directory. Set BROOKS_PYTHON to Python
3.13. The driver verifies Git blobs and AST maps before running the private
helper, which expects trusted source from this driver only.

```sh
node scripts/recheck-panel.mjs --execute "$clones" > observations.json
cmp observations.json evals/codex/recheck106-observations.json
node scripts/recheck-panel.mjs --verify "$private_traces"
```

Private trace verification requires the original blind and assisted run
directories. For a separately authorized live run use `--discover "$clones"
"$model" blind` and repeat with assisted. Place the two output directories
under a common parent as blind and assisted, retaining reports.json and
events. Run `--compare "$clones" "$parent"` to recompute with those traces.
