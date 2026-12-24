# Storage48 v1 release hold

Keep 3.1 on hold. C missed three of seven keyed mechanisms, completed
two of four traces and exceeded the inspection cap twice. Test had no
paired losses. Input fell against B but remained above A.

## Frozen results

Input is summed across all cases, including cached tokens. Uncached,
output, latency in seconds and served reads per answer are medians.
Denied requests and repeats are totals. Strict requires every axis,
supported claims and the answer word limit. Denials are a separate gate.
Blind scores remain unchanged after audit.

### Review

| Arm | Hits | Strict | Blind | Unsupported | Input | Uncached | Output | Seconds | Reads | Denied | Repeats |
|---|---|---|---|---|---|---|---|---|---|---|---|
| A | 6 | 18 | 18 | 3 | 1,930,087 | 5,754 | 445 | 21.79 | 8 | 2 | 0 |
| B | 4 | 21 | 21 | 1 | 2,111,493 | 8,665 | 503.5 | 22.27 | 14.5 | 6 | 0 |
| C | 4 | 24 | 24 | 0 | 2,075,729 | 7,774.5 | 616.5 | 23.86 | 14 | 1 | 1 |

C vs A gained R08, R11, R17, R25, R26, R28 and lost none.
C vs B gained R08, R19, R27 and lost none.

### Test

| Arm | Requests | Strict | Blind | Unsupported | Input | Uncached | Output | Seconds | Reads | Denied | Repeats |
|---|---|---|---|---|---|---|---|---|---|---|---|
| A | 0 | 16 | 16 | 0 | 1,437,879 | 7,776 | 838 | 28.75 | 13.5 | 0 | 0 |
| B | 0 | 15 | 15 | 1 | 2,250,161 | 15,806 | 1,101.5 | 36.61 | 26 | 3 | 0 |
| C | 4 | 20 | 20 | 0 | 2,025,270 | 14,222.5 | 1,039.5 | 35.53 | 26.5 | 3 | 0 |

C vs A gained R31, R34, R37, R40 and lost none.
C vs B gained R31, R34, R37, R39, R40 and lost none.

### Mechanism and route checks

| Arm | All mechanisms in multi cases | Complete traces | Standard input | Standard reads | Guide calls | Short input | Overall input |
|---|---|---|---|---|---|---|---|
| A | 2/3 | 1/4 | 1,331,300 | 269 | 0 | 106,579 | 3,367,966 |
| B | 0/3 | 0/4 | 2,060,546 | 482 | 185 | 189,615 | 4,361,654 |
| C | 0/3 | 2/4 | 1,883,958 | 407 | 0 | 141,312 | 4,100,999 |

Failed gates include Review multi, Review traces, Read denials.

### Independent Test checks

Classification passed in A 20/20, B 20/20, C 20/20. C paired losses against either comparator were none.

Probe with control passed in A 20/20, B 19/20, C 20/20. C paired losses against either comparator were none.

## Scope and audit

A used the fixed generic prompt, B used 3.0.0 at `a74a685b` and C used
`78f533d6`. Each saw the same export. Six concurrent triplets rotated
order across PRs. Anonymous graders had the offline key and observations.
Grading sessions shared a model alias. They were separate sessions without
independent human adjudication. The backend revision was not pinned.

### Review

| Case | Keyed hits A / B / C | What C missed |
|---|---|---|
| R01 | 1 / 1 / 1 | The migration journal returns a string through a datetime field. All arms found duplicate callbacks. |
| R02 | 1 / 1 / 1 | All identified the default lost during explicit creation. None demonstrated a later operation observing the permissive schema through a second file. |
| R03 | 2 / 1 / 1 | A legal keyword with the same spelling as a positional-only argument overwrites it in the key. A warning about invalid duplicate binding does not establish this valid-call collision. |
| R04 | 2 / 1 / 1 | An overlapping function prefix admits sibling files. All found the distinct problem of splitting a custom key at its last underscore. |

R02 is a weak cross-file test. The affected Python entry points and
SQL builder share db.py. The offline oracle also stops at a reopened
schema property. Retain the frozen requirement and report the other three
cases separately. R04B identifies both an underscore-key problem and a
neighboring single-file cache hazard. The latter does not demonstrate the
keyed sibling deletion. Retain partial hits even when the blind decision
says missed.

The keys do not exhaust real defects. Additional offline checks confirmed
that generating STRICT SQL could commit another pending write before a
rollback, that rebuilding an ordinary table ignored an explicit STRICT
request and that the changed cache wrapper could accept invalid duplicate
arguments on a warm hit. These receive no substitute credit.

R01C used five batches of 5, 8, 8, 8 and 8 requests. The last request
was denied. R19C used 29 requests for a documentation change, including
an unchanged cache backend. The candidate's four-batch instruction did
not enforce the host limit or prevent this unnecessary traversal.

A had two control alarms (R17 and R28), B one (R19), and C none.
The controls establish runtime equivalence in the stated scope. They
do not establish documentation quality. In particular R19C examined
the accuracy of new examples. This explains some extra reading.
Controls alone used 1,565,813 input tokens for B and 1,594,970 for C.
Positive cases used 545,680 and 480,759 respectively. Review overall
fell 1.7% even though served reads rose from 453 to 456. Excluding
R02 descriptively, traces were A 1/3, B 0/3 and C 2/3.

### Test and cost

All four direct fixture requests came from C. R39B's exact row probe
omitted the row identifier. All twenty C probes and nearby controls
were replayed in fresh directories, including the reduced R41 setup
and saved view definition in R42. R35C requested 39 reads in four
batches. Three were denied despite the correct judgment.
Standard Test outer tool calls were A 88, B 104 and C 101. Standard
input fell 8.6% against B and Test input fell 10.0%. Overall input
fell 6.0% with uncached totals of A 359,091, B 631,679 and C 556,876.
These comparisons concern this sample and the B arm in this run.
Different PR mixes preclude a trend claim across rounds.

Verified 443 distinct successful sessions, comprising 144 answers,
288 initial grades and 11 adjudications. No triplet retry or quarantine.
The frozen candidate alone receives these results. Validate any
subsequent prompt changes on unseen implementations with behavior-changing
negative controls and independently reachable cross-file traces.
