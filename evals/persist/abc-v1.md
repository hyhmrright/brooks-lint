# Persist24 A/B/C

**Hold edaf826c.** Test passed every gate. Relative to 3.0 the standard
stratum used 14.6% less input, Test used 15.5% less and overall input
fell 5.3%. Review used 6.1% more, incurred one read denial and missed
one keyed mechanism and two state traces. Generic A used the least
input and found all eight mechanisms.

The [registration](registration.json) preceded 72 diagnoses with
generic A, 3.0 B at a74a685b and C at edaf826c. The primary study
completed 226 sessions including 144 anonymous grades and ten third
assessments. The [supplement](negative/README.md) had its own later
freeze and 56 sessions including 18 diagnoses and two adjudications.
No retries. Graders shared the model alias. There was no independent
human review. One run per arm gives no estimate of run-to-run variance.

Quality includes seven primary Review PRs and all twelve Test PRs.
Costs include every diagnosis, excluding graders. Input is pooled
including cached tokens. Uncached input, output, seconds and reads
are medians. Other columns count successes or events. Repeats use
identical arguments. Blind is strict before source audit.

### Review

| Arm | Hits | Strict | Blind | Unsupported | Input | Uncached | Output | Seconds | Reads | Denied | Repeats |
|---|---|---|---|---|---|---|---|---|---|---|---|
| A | 8 | 4 | 4 | 0 | 832,706 | 10,200 | 863.5 | 29.03 | 12 | 0 | 0 |
| B | 7 | 2 | 2 | 1 | 1,059,133 | 13,940.5 | 1,166.5 | 36.5 | 19.5 | 0 | 1 |
| C | 7 | 5 | 5 | 0 | 1,123,782 | 12,132 | 1,397 | 41.34 | 17.5 | 1 | 0 |

C vs A gained P04 and lost none.
C vs B gained P02, P04, P07 and lost none.

### Test

| Arm | Requests | Strict | Blind | Unsupported | Input | Uncached | Output | Seconds | Reads | Denied | Repeats |
|---|---|---|---|---|---|---|---|---|---|---|---|
| A | 0 | 9 | 9 | 0 | 720,707 | 7,435.5 | 841.5 | 28.31 | 12 | 0 | 0 |
| B | 0 | 9 | 9 | 0 | 1,190,129 | 17,525.5 | 1,051 | 33.34 | 24 | 0 | 0 |
| C | 3 | 12 | 12 | 0 | 1,006,002 | 9,797 | 866.5 | 29.21 | 13.5 | 0 | 0 |

C vs A gained P15, P18, P21 and lost none.
C vs B gained P15, P18, P21 and lost none.

### Mechanism and route checks

| Arm | All mechanisms in multi cases | Complete traces | Standard input | Standard reads | Guide calls | Short input | Overall input |
|---|---|---|---|---|---|---|---|
| A | 4/4 | 2/4 | 626,973 | 134 | 0 | 93,734 | 1,553,413 |
| B | 3/4 | 1/4 | 1,017,671 | 247 | 97 | 172,458 | 2,249,262 |
| C | 3/4 | 2/4 | 869,354 | 137 | 0 | 136,648 | 2,129,784 |

Failed gates include Review multi, Review traces, Review input, Read denials.

## What the source audit changed

- P01 requires an actual collision between nested mapped queries.
  A connected the outer key to equal inner descriptors. B discussed
  dictionary equality separately. C showed stale reuse of a mutable
  closure without the collision. All three found the plain callable
  failure. C's first bit changes from one to zero under the same
  distinction applied to B. None connected the equal descriptors to
  a write and a different predicate's later hit. Giving all three
  credit for stale reuse would still leave the trace gate failed.
- P02 shows a complete collision in all arms. C even demonstrated the
  change with a hashable list subclass accepted on base. B's extra
  bytearray example indexes a scalar as a mapping after resolving x.
  The cache problem reproduces with a scalar callback. The stated
  witness fails earlier, so the unsupported flag stands.
- P03 all three found repeated normalized IDs and fractional IDs
  selecting the wrong row. All stopped short of tracing the successful
  write through storage to the saved row. An abort before storage on
  duplicate removal cannot demonstrate the committed update. C's
  additional custom float ID upsert failure reproduced separately.
- P04 all found both timeout errors. A and C linked the zero deadline
  to an immortal entry. B omitted the stored zero check. A's default
  reassignment failure also occurs on base. B left inherited clock
  and encoding limits implicit. C correctly traced a dummy NullCache
  argument through the new conversion.

## Control audit

Five of eight primary controls were overturned. The post-freeze
[reproducers](overturn.py) run against both sides, for example
`python3.11 -ISB overturn.py "$WORK" current P09` inside the replay
sandbox. Preserve the original keys and blind assessments. Exclude
these PRs symmetrically from quality, keep usage, and never convert
an extra discovery into a preregistered hit.

| Case | Reproduced effect |
|---|---|
| P05 | C found comparison of distinct integer flag subclasses can raise on a warm table cache. Deliberately exceptional equality limits relevance. Ordinary flags pass. |
| P08 | Overriding get no longer affects indexed reads and pop. The compatibility duty for subclasses is debatable. |
| P09 | A custom backing map returning fresh equal tuples turns duplicate insertion into an exception or loss of the pair. |
| P10 | A nonempty falsey dict fragment now matches a scalar or list without satisfying its keys. |
| P11 | Complex and integer bounds share an entry after a suppressed comparison error. Inversion can also convert a trapped decimal comparison into a persisted deletion. |

P06 and P12 survived. On P07 the new second read is real. The
destructive clear predates the patch. C explicitly separates these
facts. A also describes the inherited behavior. B's warning presents
the loss as a patch defect. One C grader called it an alarm. The other
and adjudicator credited the distinction. Counting any warning title
would change the zero-alarm result. These are scoped controls, with
no proof of global correctness.

Primary control alarms were A 0/3, B 1/3, C 0/3. The separate
[Negative6 ledger](negative/abc-v1.csv) records zero alarms and zero
unsupported claims in every arm on five surviving controls. Strict
scores were 3/5, 5/5 and 5/5. Inputs including N05 were 439,102,
456,740 and 515,330 respectively. C cost 12.8% more than B on this
panel. The new help conflict on N05 is a documented exclusion. The
additional panel cannot offset a primary failure.

## Test and cost audit

All arms classified all visible assertions correctly. C alone asked
directly for the missing inputs and expectations on P15, P18 and P21.
No unnecessary requests. Each assertion had fresh setup. P16 also
exposes a separate sequential hazard when the explicit ID is reused.

The frozen standard stratum P13–22 is a workload proxy. P14 can be
read as one obligation exercised twice. Excluding it still saves
139,086 input tokens. No internal checklist execution can be inferred
from tool calls alone. C used no secondary Test guides, down from 97
standard and 24 short reads in B. Standard outer tool calls were 52
against 51. P20 cost 21,271 more despite fewer inspections. Short
input fell 20.8%. Overall uncached input fell from 391,463 to 283,383.

Review outer tool calls rose from 55 to 63. P09–11 alone added
118,367 input tokens despite correctly exposing unexpected defects.
P04C requested 37 inspections across backends and the last was denied.
The aggregate decline depends on the track mix. These observations
suggest grouping related reads and reserving capacity for the final
state transition. They do not isolate causality.

## Follow-up

Keep Test inspection unchanged. For Review, compare distinct requests
through key construction and equality, then identify the committed
value and its next observer or the rollback boundary. Batch reads
around these paths. Validate changes on new PRs under another freeze.
The current sets are regression material only.
