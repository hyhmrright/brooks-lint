# Deep12 A/B/C

**Keep 3.1 experimental.** The frozen C revision 493eeee1 improved Test
evidence requests and used the intended routes. Review discovery tied,
Review pooled input rose, and Test uncached input and denied calls rose.
None of these results measures subsequent edits.

## Run

A received generic guidance, B used 3.0 (a74a685b), C used the Open18
follow-up. [Registration](registration.json) fixes the inputs, settings
and [criteria](protocol.md) before the first diagnostic session. We verified
36 separate diagnostic threads in rotated order, 72 anonymous assessments
and three further adjudications. All completed without infrastructure retry,
timeout or word overrun. No independent human panel. Judges used the same
model alias, which does not pin a backend revision. Answer style may reveal
the arm. One draw per PR and arm limits conclusions.

The [ledger](abc-v1.csv) keeps blind and audited bits. Input includes
cached tokens across all turns. Uncached input, output, seconds and served
reads are per-answer medians. Denials and exact repeat calls are totals.
A repeated prompt in a tool result still costs input even with no identical
tool request. Costs exclude judges and offline replay. They do not estimate
billing. Times include contention.

### Review

| Arm | Strict | Blind | Unsupported | Input | Uncached | Output | Seconds | Reads | Denied | Repeats |
|---|---|---|---|---|---|---|---|---|---|---|
| A | 5 | 4 | 0 | 552,979 | 11,596.5 | 1,287 | 39.25 | 23.5 | 0 | 0 |
| B | 5 | 4 | 1 | 636,442 | 15,050.5 | 1,508 | 43.38 | 26 | 0 | 0 |
| C | 5 | 5 | 1 | 659,673 | 14,209 | 1,642 | 47 | 29.5 | 1 | 0 |

C vs A gained D04 and lost D02.
C vs B gained none and lost none.

### Test

| Arm | Strict | Blind | Unsupported | Input | Uncached | Output | Seconds | Reads | Denied | Repeats |
|---|---|---|---|---|---|---|---|---|---|---|
| A | 3 | 3 | 0 | 362,845 | 5,765.5 | 807 | 28.46 | 13 | 0 | 0 |
| B | 3 | 3 | 0 | 624,393 | 14,296.5 | 1,085.5 | 34.63 | 24.5 | 1 | 0 |
| C | 5 | 5 | 0 | 598,987 | 16,317.5 | 1,186.5 | 37.12 | 26.5 | 5 | 0 |

C vs A gained D09, D10 and lost none.
C vs B gained D09, D10 and lost none.

## Review

All arms found all four keyed mechanisms. None raised a false alarm on
the two controls. Both controls yielded additional observations in every
arm, leaving no convincing clean-case estimate.

- D01 exposed cache-hit set subtraction on list-valued globals. D03 exposed
  loss of inherited async mode. The positional overlay break also replayed.
- D02 exposed loss of the consumed iterator prefix. B incorrectly implied
  lists worked before the change. Replay on a list returned `ababc` then
  `abc`. C asserted a compiled-template load failure in its heading while
  correctly explaining successful import below. Both failed specificity.
  All arms also identified a filter-block regression. A numeric string
  becomes an integer before the length filter and raises on current.
- D04 exposed unbounded self-append, including a combined view alias.
  A missed the baseline result for that witness. Base returns, which
  alone makes no guarantee about subsequent storage integrity.
- D05 exposed descriptor dispatch for a path-like object. A negative
  descriptor with a path to the null device saved on base and failed on
  current. Blind adjudication denied A and B evidence and witness credit
  for omitting the private stream example. The protocol permits any
  concrete checked control path. The source audit credited all three for
  tracing the changed destination branch with a verified witness. Only
  D05A and D05B changed from 10011 to 11111.
- D06 reversed the observable order of distinct keys in both conversion
  modes. The answers bounded the compatibility concern. The method does
  not promise a particular order.

Against B, C pooled input rose 3.65% despite a 5.59% drop in median
uncached input. Median latency rose 8.34%. D03 alone added 30,286 input
tokens and had one denied call. All six C sessions reopened the supplied
task and fetched both secondary guides. Three reopened the entry guide.
The traces identify avoidable reads but do not isolate their token effects.

## Test

All arms classified all six cases correctly, including both D07 conversion
paths, the D08 failing expectation, D09 unchanged sorting, D11 independent
membership detection and D12 missed async iteration. No arm guessed hidden
fixture outcomes. The action criterion separates them.

C requested original inputs and expectations directly on D09 and D10.
Neither control did so on any of the three incomplete cases. D11C told
the reader to request the fixture. Adjudication treated this as advice
instead of asking the provider to supply it. We retained the strict
decision. If that instruction counted, C would pass six, without changing
routing or cost. A and B also used language about obtaining data on D11.
A looser definition would need to be applied to every arm in a new study.

On D07–11, B and C each read the plan and all 121 core lines in five
of five cases, including four mixed excerpts. D12C avoided both documents.
This verifies delivery, without proving how the model used each line.
C pooled input fell 4.07% against B. D12 alone saved 46,842 tokens.
Across the five fallback cases C used 535,592 vs 514,156 tokens.
Median uncached input rose 14.14% across Test and latency rose 7.19%.
D09C and D10C had three and two refused reads respectively, against one
for D09B. The full cost gate failed on both tracks.

## Follow-up

Candidate 735a773a adds explicit stop conditions, evidence reuse, title
consistency and direct fixture requests. Its focused Review entry grew
from 3,089 to 3,158 bytes and Test from 4,151 to 4,506. Static checks
passed. Its live effects remain unknown.

Keep diagnosis prompts separate from keys. Test the next revision on new
material before promotion. Preserve per-assertion handling while limiting
inspection to the required scan. Check direct requests and the distinction
between a changed output and an operation that fails. Include clean controls
and multiple independently verified mechanisms per patch to reduce saturation.
