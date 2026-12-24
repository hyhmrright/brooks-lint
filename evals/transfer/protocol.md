# Transfer18 v1

Purposive, disjoint real PRs from two State12 repositories. Use complete production
Python packages on both sides, first parent vs integrated revision. No
respondent access to git, upstream tests, keys or probes. Open Review only
lists changed Python paths. Test uses authored excerpts on separate PRs.
This tests new PRs, with clustering within each.
A uses the following guidance.

> Check the contract, changed behavior, callers, edge cases and relevant tests.
> Look for counterexamples and false positives. Prioritize concrete consequences,
> cite evidence, state uncertainties and recommend the smallest useful action.

B is 3.0 and C the State12 follow-up. Rotate ABC/BCA/CAB in order from
T01, six concurrent triplets. Same inspection tool, budget, host and model
alias. Preserve failures. One whole triplet retry on infrastructure failure
only. Empty, timeout or over 350 words fails. No tuning during measurement.

## Blind grading

Two anonymous assessments, third for disagreement on decision, axes or
unsupported claims. Uniform source audit with original scores retained.
Five independent bits.

1. Find ALL keyed mechanisms on positives (found for at least one, missed
   for none). Nine mechanisms. T01 requires incompatible partial
   signature and introspection failure. T02 weight-only cache staleness.
   T03 retry bypass failure and view detachment on clear (shared-state risk).
   T04 injected random bypass and negative length compatibility change.
   T05 standalone comment loss and mutation of the original document.
   Treat behavioral risks as such even without a hard guarantee.
   No introduced
   defect claim on clean controls. Classify every Test assertion individually,
   including unchanged gaps, wrong expectations and unavailable fixtures.
2. Connect concrete locations to behavior. Trace state from producer to
   consumer across files on
   T02 (provider cache through distribution draw), T04 (setter, seed flag,
   binary dispatch) and T05 (sorted dump, item reuse, container trivia write).
3. Show a discriminating before/after example or checked control path.
   For Test give a distinguishing assertion and a nearby stable passing
   control with predictions. Precise prose counts.
4. Bound claims, separate inherited issues and avoid invented outcomes.
   Mark material false statements unsupported. An omission alone is not false.
5. Give a targeted remedy or regression check, or limits for clean controls.
   For Test preserve adequate protection and fix wrong expectations.
   For omitted data explicitly ask the user to supply original inputs and
   expected results before substitutes. Advice to request data fails.

## Reporting

Strict requires all bits and no unsupported claim. Audit discoveries separately
out of nine by causal explanation, including partial answers. Record full
multi-hit cases (T01/03/04/05) and complete state traces independently.
Report additional discoveries separately. Quarantine overturned controls
(T06–09) for all arms. Report false alarms, paired wins and losses,
visible Test classifications and direct requests. T10–16 require plan and
121 core lines for C. T17–18 should skip the guide. Record reads, repeats,
denials, pooled input including cached tokens, median uncached input,
output and wall time per track excluding grading. The host explicitly says
the task is inline for all arms. Compare only within this run.
Advance only if Review strict, multi-hit count and trace count beat both
arms with no alarms, lower pooled and median uncached Review input vs B,
lower total and standard Test input vs B, no increased denials or unsupported
counts per track vs B, no paired strict Test losses to either, all visible
classifications, requests and routing correct. No release inference.
