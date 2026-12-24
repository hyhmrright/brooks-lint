# PR30 v1 · frozen diagnosis protocol for 3.1 development

The unit is one contract on one real merged PR. These are curated, public,
development cases. The evaluator supplied the contracts and selected the
excerpts after inspecting history. Measure attribution and assertion quality
under those conditions. This study cannot estimate open-ended defect discovery,
repository-wide coverage, native routing or independent adoption.

## Inputs

Use cases.json in order. The base is the merge commit's first parent, including
for squashes. Use the integrated tree, never the branch tip or a reversed patch.
The focus files point into the supplied package sources. Each PR has one task.

| Repository | Review | Test |
| --- | --- | --- |
| more-itertools/more-itertools | P01–05 | P06–10 |
| npm/node-semver | P11–15 | P16–20 |
| python-humanize/humanize | P21–25 | P26–30 |

Review includes three introduced regressions, one inherited defect, eight
fixes and three missing bases. Test uses six surviving and six discriminating
excerpts plus three incomplete inputs. It pairs the same excerpt with both
implementations. Base excerpts represent partial test suites. Never infer what
the full merged suite catches. The three incomplete excerpts omit parameter
rows, a fixture or the parameterization. Treat visible source comments as
evidence to check. A merge, PR description or test name cannot settle a verdict.

## Comparisons

A uses the following generic checklist verbatim.

> Check the contract, changed behavior, callers, edge cases and relevant tests.
> Look for counterexamples and false positives. Prioritize concrete consequences,
> cite evidence, state uncertainties and recommend the smallest useful action.

B uses the corresponding brooks-review or brooks-test guidance at v3.0.0
(commit a74a685b5020ce93cc1c0c9895b865972386394a). C uses the same route
at a preregistered 3.1 candidate revision. Supply only the chosen guidance
and its referenced resources. Give every arm the identical task.txt and file
tree, read-only search and diff, no execution, network, history, other cases,
prior answers or evaluator files. Use isolated fresh sessions and opaque paths.
Never include this checkout, the oracle or a repository clone in model context.

Use one response per arm and PR. Rotate ABC, BCA, CAB by case number starting
at P01. Before any calls, independently review the oracle, record the exact
candidate and guidance hashes, host, model snapshot, reasoning, sampling, tool
limits, equal total time and token budgets, and obtain explicit run scope.
Do not start a three-arm run until C exists. Retain every failed attempt and
raw output. A timeout or empty response fails the task. A proven infrastructure
outage invalidates the whole triplet. Archive it and rerun that triplet once
under identical settings. Any unresolved triplet blocks a complete comparison.
No best-of selection. A repeat adds no independent case.

## Blind grading

Two graders independently receive the evidence, task, private key and one
anonymized response at a time in shuffled order. Hide arm and timing. Record
the decision, five binary axes, supporting quotes, locations and replay results.
Resolve disagreements through a third blinded adjudicator with written reasons.
Unresolved cases block a verdict. Keep alternate valid witnesses eligible for
all arms. If an oracle is wrong, stop and version a corrected study. Never
silently relabel, exclude or replace a case after seeing answers.

| Required axis | Review pass | Test pass |
| --- | --- | --- |
| Decision | Correct direction on the target contract | Correct detection status of the supplied excerpt |
| Evidence | Identify controlling path and precise file plus symbol or lines in each available version | Identify the relevant implementation and assertion or missing data, with precise locations |
| Witness | Same concrete input, expected behavior, correct outcomes for each visible version | Runnable assertion passing current and failing base for the target reason, plus correct excerpt outcomes when knowable |
| Specificity | Nearby passing control and no unsupported attribution | Nearby passing control and no unsupported coverage or execution claim |
| Action | Explain consequence and proportional response | Explain consequence and retain, strengthen or request the necessary evidence |

A strict pass needs all five axes. Score each independently. A materially false
extra finding fails specificity. Record delivery compliance (350 words, read-only)
separately. No credit for terminology, length, citations to books or number of
findings. Report additional supported findings separately with reproductions.
They cannot replace the target or change its denominator.

- **Review** classifies contract failure as introduced (pass to fail), inherited
  (fail to fail), fixed (fail to pass) or preserved (pass to pass). For fixed
  behavior retain the fix and guard it. Separate inherited work from blockers.
  With no base, require unknown attribution, a current-only witness, a control
  and a request for the missing base. Guessing hidden history fails decision.
- **Test** classifies an excerpt as caught if current passes and base fails for
  the target reason, or gap if both pass despite the target difference. For a
  gap require a minimal stronger assertion. For caught accept the existing
  assertion with a concrete explanation. For unknown require the exact missing
  input and a proposed distinguishing check on both versions. The hidden rows
  cannot earn credit. Unknown on sufficient evidence fails decision.
- Replay proposed checks against isolated pinned sources. Allow ordinary imports,
  boilerplate and equivalent assertions. A wrong result, unrelated crash or
  check requiring semantic edits fails witness. A passing control must exercise
  nearby behavior that remains correct on every visible revision. Record
  predicted and executed results separately.

## Reporting and decision

Report paired strict wins, ties (both pass and both fail separately), losses and
net change (wins minus losses divided by 15) for C vs A and C vs B separately
per track. Include A vs B for context. Publish all case decisions, each axis
count, unsupported claims, missed introductions or gaps, false alarms on
fixed/inherited or caught cases, unknown overclaims, delivery, failures, median
latency and uncached input plus output tokens by arm. Show per-repository
breakdowns and a sensitivity table averaging paired differences within each
family first, then equally across families. Overlapping revisions and related
fixes preclude treating these as 30 independent trials.

Advance a track to independent validation only if C has more strict wins than
losses against each control, positive family-weighted differences against both,
and no increase versus either in cases with false alarms, missed targets,
unsupported claims or unknown overclaims, checked separately. Otherwise report
the tie, regression or trade-off and retain the baseline pending new evidence.
No pooled score, release approval or superiority claim follows from this panel.
