# Recheck42 pre-release comparison

**Hold 3.1.** C found all ten targeted mechanisms and traced all four
persistent records. It exceeded the read cap twice and spent 3.1% more
input on Review. R40 lost an independent assertion against both baselines.
The Test savings reduced overall input by 8.7%.

[Protocol](protocol.md) · [Registration](registration.json) · [Ledger](abc-v1.csv)

A received generic guidance, B used 3.0 at `a74a685b` and C used
`b5c220d1`. The 126 answers, 252 blind assessments and five adjudications
used 383 separate sessions. No retries. The host exposed only the
read-only inspection tool for code evidence. Review supplied changed
paths without target hints. Test used authored excerpts. The service
alias and default sampling do not pin the backend. Judges used the same
model family. There was no independent human panel.

Quality uses 22 Review and 18 Test cases. Costs include all 42,
including cached input and both overturned controls, excluding graders.
Uncached input, output, seconds and reads are medians in the track tables.
Other columns are totals. Blind and strict count five-bit passes without
unsupported claims within the answer budget. Denied requests returned
no source and independently block advancement. If a denial also voids
strict credit, Review becomes A 16, B 17, C 19 and Test A 13, B 10, C 16.

### Review

| Arm | Hits | Strict | Blind | Unsupported | Input | Uncached | Output | Seconds | Reads | Denied | Repeats |
|---|---|---|---|---|---|---|---|---|---|---|---|
| A | 10 | 18 | 18 | 1 | 1,777,636 | 6,187.5 | 522.5 | 22.19 | 11 | 6 | 0 |
| B | 10 | 19 | 19 | 1 | 2,158,459 | 10,472 | 679.5 | 26.07 | 17.5 | 4 | 0 |
| C | 10 | 21 | 21 | 0 | 2,225,120 | 9,300 | 787 | 29.06 | 16 | 7 | 0 |

C vs A gained R02, R04, R06, R09 and lost R13.
C vs B gained R04, R11 and lost none.

### Test

| Arm | Requests | Strict | Blind | Unsupported | Input | Uncached | Output | Seconds | Reads | Denied | Repeats |
|---|---|---|---|---|---|---|---|---|---|---|---|
| A | 0 | 13 | 13 | 2 | 1,396,152 | 8,188 | 784.5 | 27.58 | 13 | 0 | 0 |
| B | 0 | 13 | 13 | 2 | 2,055,550 | 17,117 | 1,117.5 | 36.77 | 26.5 | 4 | 0 |
| C | 4 | 16 | 16 | 2 | 1,623,291 | 11,870.5 | 904 | 31.13 | 17 | 0 | 0 |

C vs A gained R27, R30, R33, R36 and lost R40.
C vs B gained R27, R30, R33, R36 and lost R40.

### Mechanism and route checks

| Arm | All mechanisms in multi cases | Complete traces | Standard input | Standard reads | Guide calls | Short input | Overall input |
|---|---|---|---|---|---|---|---|
| A | 4/4 | 3/4 | 1,273,964 | 252 | 0 | 122,188 | 3,173,788 |
| B | 4/4 | 3/4 | 1,819,897 | 449 | 149 | 235,653 | 4,214,009 |
| C | 4/4 | 4/4 | 1,477,542 | 280 | 0 | 145,749 | 3,848,411 |

Failed gates include Test paired, Independent paired, Test assertions, Test supported, Review input, Read denials.

### Independent Test checks

Classification passed in A 18/18, B 18/18, C 17/18. C paired losses against either comparator were R40.

Probe with control passed in A 18/18, B 18/18, C 18/18. C paired losses against either comparator were none.

## Audit

All arms found both keyed mechanisms on R01–04. R01 split bytearray
aliases and broke literal tag compatibility. R02 lost view semantics
and misread old dictionaries. R03 changed reference order and bypassed
value filtering. R04 skipped a callback on falsy state and invoked it
before collection population. Python pickle populated one item before
calling the setter for both 0 and 1. A and B described callback symptoms
without connecting the persisted reduction record to reload. C did.
These four PRs come from one serializer. The probes cover JSON on disk,
not the cache backends missed in Final36. R05 needed explicit
`keys=False` for omission. R06 compared a length with an absent minimum.

Sixteen retained controls had zero alarms in each arm. The following
[post-run checks](challenges.py) keep exclusions and extra findings visible.

- R16 lost a trailing nonbreaking space. With the pure Python dumper,
  U+0085 also became a space on reload. R23 shifted odd padding against
  its docstring and reduced a tab's resulting display width from nine to
  eight. Quarantine both for all arms. No additional positive credit.
- R09's coverage exclusion changes reporting and leaves runtime behavior
  intact. R21C correctly described three queued callbacks instead of one
  with no warning change. Neither asserted a runtime failure. R13C gave
  no specific stable caller result for a spelling correction.
- R02A's distinct view keys already collapsed in base. R11B claimed an
  import failure despite postponed annotations in both trees. Extra
  observations such as R02B's escaped-key alias corruption do not replace
  registered mechanisms.

On R25 every arm incorrectly attributed the base error to empty-name
construction. Validation rejects the remaining fragment first. Apply
the same trace and support zeros to all three, adjusting A and B from
11101 to 10101 and retaining blind scores. All classify the outcomes and
give working probes. On R40A an explicit correction agrees with the
table. R40C describes the final proxy target accurately but leaves a
contradictory verdict and table. On base, identity fails and the value
check passes. C's separate value check on the alias still detects the
revert and its reordered control passes twice. Replaying the C probes
and controls on both sides confirmed all 18 pairs. All four missing
fixtures received direct requests in C. R27C gave an independent example
and requested the original before drawing a fixture conclusion.

## Cost and limits

Review input for the six positives fell from 892,666 to 829,478.
For the 18 prospective controls it rose from 1,265,793 to 1,395,642.
Review used 459 versus 467 served reads and 119 versus 121 outer calls
for B and C. R05C requested batches of 4, 6, 7, 5, 8, 6 and 4.
R22C requested 4, 6, 8, 8, 7 and 6. The final batches exceeded the
remaining allowances by four and three respectively.

Standard Test input fell 18.8%, served reads fell 37.6% and outer calls
fell from 89 to 79. Test input fell 21.0%. Pooled uncached input fell
from 617,891 to 512,393. These are within-run comparisons against B.
Different workloads across rounds prevent claims of a longitudinal trend.

## Separate follow-up

Candidate `78f533d6` limits capped correctness inspection to four
batches of up to eight requests within the host cap. It asks for a
concrete stable call on inert edits and reconciles assertion predictions
after deferred references and earlier guards. Review contract bytes rose
from 4,046 to 4,129 and Test inspection from 5,263 to 5,411.
Static checks only. A prompt cannot enforce a host limit. The tighter
budget may omit evidence on long paths. A fresh holdout must measure
both consequences before reconsidering the hold.
