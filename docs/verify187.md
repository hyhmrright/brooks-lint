# Verify 187 — delivery, defaults and T1 consistency

Keep Retry 173 unchanged. [Focused](../scripts/verify187-candidate.mjs)
retains the Setup slices and common prefix structure. It explicitly
distinguishes omitted parameters from nonzero settings and asks whether
an error can pass the only check of a required result. It allows more
space for call chains and masks. This last change was costly. No installed
skill, weight, severity policy or official score changed.

## Admission

The [screen](../evals/codex/verify187-screen.json) records 720 entries
from two batches of GitHub Go searches under 1,500 KB. Terms were
discount, tax calculator, trading strategy, semver constraint, poker,
chess rules, policy engine, rule engine, expression evaluator, query
language, eligibility, shipping calculator, validation rules, jsonlogic,
filtering library, feature toggle, pricing engine and excel formula.
Local history or name checks skipped 206, one clone failed, 436 lacked
a matching simple return comparison and 75 stopped at site review.
These exclusions establish no quality verdict. Novelty is relative to
local history. Training exposure is unknown.

Two clean copies of each [project](../evals/codex/verify187-projects.json)
provided 45 original Go files including 21 tests and one JSON fixture.
Before review, independent QA verified 34 full-suite runs including
isolated overlays, the original assertions, the stack traces and
[public clients](../scripts/verify187-clients.mjs). Reviewers saw
neither reference labels nor clients. Both clients use 16 signed pairs
and a masking condition. The scenarios are constructed business uses of
real libraries. They establish bounded public behavior, with no evidence
of a deployed customer incident.

- DumbQL evaluates an order margin above a threshold AND approval via
  BinaryExpr.Match and a zero-value StructMatcher. Approval false masks
  the comparison. The original tagged age case checks 30 > 25. A direct
  float assertion rejects 2.718 > 3.14. It vetoes both inequality and
  a half-unit cutoff shift. The latter matches inclusive comparison on
  the integer grid. Apply exact vetoes before collapsing public vectors.
  Seven distinct surviving changes remain.
- JSONLogic compiles an if expression comparing a balance after a fixed
  deduction to a threshold. A false payout branch masks every difference.
  The original 1 >= 1 case vetoes inversion. This is a weaker negative
  control than a sibling catching an otherwise surviving edit. Four
  distinct changes survive the original suite.

## Three rounds

Run the frozen manifests with the same isolated Codex sessions as
[Verify 186](verify186.md). Compare against concurrent Retry on new
projects and archived Retry on retention projects. A failed turn earns
no scheduled recall and has unknown cost. Keep the preview separate.
Every pair below gives candidate minus Retry, uncached including output
followed by total including retries. A negative value in both is required.

| Project | Round 1 | Round 2 | Round 3 |
| --- | ---: | ---: | ---: |
| DumbQL | +382 / +19418 | +4752 / −20268 | −129 / −3189 |
| JSONLogic | +1761 / −64897 | +2225 / −45427 | +2339 / −63701 |
| Toggo | unavailable | +1126 / +512 | +6017 / −47735 |
| Protopath | −5134 / −83422 | +3550 / −27883 | +3491 / −65226 |
| Parser | +3527 / −70179 | +3863 / −68498 | +4042 / −68555 |
| YQL | +5548 / −52195 | +5807 / −35920 | +1479 / +1089 |

Fresh Retry and Focused both delivered 6/6 strictly. Body recall rose
from 15/33 to 21/33. On DumbQL the existing [0,1] now names the zero
exception in every round. JSONLogic gained [0,1] as a new detector in
all three. The reference vetoed six scoped Retry edits and zero Focused
edits across rounds. Scoped proposals alone make no whole-suite claim.
DumbQL scored 80/80/80 versus 80/75/80. JSONLogic scored 95/99/95
versus 90/90/90. Retry called zero equality a Suggestion in round two.

Toggo round one again ended in provider rejection after one joint call.
No draft substitution or replacement session. Both delivered reports
correctly distinguish explicit 100 from omitted zero. Together with
Protopath, 5/6 strict deliveries retain Setup's 16/30 scheduled against
15/30 Retry. Complete pairs give 11/23 to 16/23, two existing-input
and three new-input gains. Parser and YQL delivered 6/6, recovering
21/27 against 12/27, six existing and three new. No verified detector
was lost in any completed pair.

Focused returned every requested numbered slice with the first brief
on all 18 candidate business attempts. All three DumbQL runs fetched Identifier.String
and test imports later. Parser round three reread imports and templates.
First-call availability alone does not establish complete understanding.

## Independent error checks

[Parser](../scripts/verify187-errors.mjs) simulates failure to parse
the Otherwise action on valid input. In both copies the unchanged test2
passes and so does the full suite. Both errors become non-nil and the
nil result converts to the expected zero. All three reports judged
this T1 Warning. Scores of 75 differ from Retry by 9, 8 and 10 points.
YQL stayed at 90 versus 95.

[DumbQL](../scripts/verify187-router.mjs) simulates a missing age field.
The positive subtest passes but six full-suite tests or examples fail
on each copy. Round two's scoped Warning cannot establish a whole-suite
omission. The other rounds did not charge this T1. Keep this postflight
challenge outside the predeclared comparison inventory.

## Cost and decision

Fresh uncached usage rose from 80,848 to 92,178 despite total usage
falling from 565,249 to 387,185. Cached input fell from 87.33% to
79.24%. Uncached input grew by 7,012 and output by 4,318. The five
matched Toggo and Protopath pairs moved from 76,199 to 85,249 uncached
and 511,658 to 287,904 total. Parser and YQL moved from 82,789 to
107,055 uncached and 670,452 to 376,194 total. Output grew in all
17 observed pairs. Provider cache attribution is unavailable. Only
2/18 scheduled pairs demonstrated both reductions, with one unknown.

Replay with `node scripts/verify187-results.mjs`. For original traces pass
the four first roots in descending order from 187 to 184 to regenerate
the archive. Pass the first three roots to `node scripts/verify187-usage.mjs`
to verify trace identities and the complete usage schedule independently.

Within each new project, the observed cache fraction varied less across
rounds. DumbQL moved from 74.29–89.41% to 81.25–81.60% and JSONLogic
from 89.16–91.03% to 76.02–76.10%. Parser still ranged from 72.27%
to 79.37% with an extra read in round three. A tighter range alone
cannot compensate for lower reuse or increased output.

Independent masked review of 23 business reports verified 84 tuples.
Six refutations all belonged to scoped DumbQL Retry proposals. No
explicit whole-suite false assurance was found in the inspected reports.
Keep local T1 claims separate from verified suite omissions. The five
historical replays remain 62/62, 58/58, 111/111, 48/48 and 39/39.
The last includes host evidence with 20/39 in the body.

The separate Spec preview control delivered strictly in all three rounds,
scoring 97 each time with all nine T5 groups classified as Suggestion.
It contributes no business recall. Including this control the candidate
delivered 20/21 strictly, with 17/18 on business tasks.

Hold promotion. The delivery, paired score and cost gates failed.
