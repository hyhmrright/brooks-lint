# Fresh12 A/B/C

**Hold.** C at 3ad1f30f passed the quality gates on these PRs. It missed
three pooled input gates against B at a74a685b. Total rose 2.8% from
942,336 to 969,048 tokens. Test rose 14.0% and standard Test rose 19.8%.
Review fell 11.8%. Uncached input across all tasks fell 24.0%, which
does not satisfy the pooled gate. A uses generic guidance and the least input.

The [freeze](registration.json) preceded all 36 diagnoses. Two anonymous
grades per answer and two adjudications used fresh sessions of the same
model alias. All 110 sessions completed without retry. No independent
human review. The host allowed only the inspection tool. A read is a
served call and a repeat is an identical argument set. Track tables give
pooled input including cache, medians for uncached input, output, seconds
and reads, and counts elsewhere. Blind is strict before source audit.
Each track has six PRs. All cases retained.

### Review

| Arm | Hits | Strict | Blind | Unsupported | Input | Uncached | Output | Seconds | Reads | Denied | Repeats |
|---|---|---|---|---|---|---|---|---|---|---|---|
| A | 5 | 5 | 5 | 1 | 337,631 | 6,492 | 545.5 | 22.58 | 8 | 0 | 0 |
| B | 5 | 5 | 4 | 1 | 408,032 | 10,165 | 767.5 | 26.75 | 16.5 | 0 | 0 |
| C | 5 | 6 | 6 | 0 | 359,948 | 7,694 | 606.5 | 24.62 | 9.5 | 0 | 0 |

C vs A gained F01 and lost none.
C vs B gained F01 and lost none.

### Test

| Arm | Requests | Strict | Blind | Unsupported | Input | Uncached | Output | Seconds | Reads | Denied | Repeats |
|---|---|---|---|---|---|---|---|---|---|---|---|
| A | 0 | 4 | 3 | 0 | 334,636 | 4,225 | 690 | 25.52 | 10 | 0 | 0 |
| B | 0 | 4 | 4 | 0 | 534,304 | 11,869 | 987 | 32.55 | 22 | 0 | 0 |
| C | 2 | 6 | 6 | 0 | 609,100 | 7,969 | 889.5 | 31.74 | 13.5 | 0 | 0 |

C vs A gained F09, F10 and lost none.
C vs B gained F09, F10 and lost none.

### Mechanism and route checks

| Arm | All mechanisms in multi cases | Complete traces | Standard input | Standard reads | Short input |
|---|---|---|---|---|---|
| A | 2/2 | 2/2 | 226,541 | 37 | 108,095 |
| B | 2/2 | 2/2 | 336,398 | 90 | 197,906 |
| C | 2/2 | 2/2 | 402,916 | 68 | 206,184 |

## Evidence audit

- F01. All three found both collisions. A and B predict delivery without
  catching an assertion during registration. The bucket is already updated.
  A separate offline check caught the exception and sent to an unrelated
  object, yielding one delivery on current and zero on base. C gave that
  sequence. The ordinary object and integer collision establishes a correct
  state trace even for A and B. Additional checks reproduced unhashable
  subclass failure and retention of weakly connected callable strings.
- F02. All three found overflow and pre-epoch asymmetry. Restore B's second
  bit. Its timestamp conversion, exception and field handler establish one
  complete chain, as for A and C. The adjudicator demanded explicit mapping
  for both formats. Numeric zero rejection and aware datetime shifts were
  also reproduced. These extras do not enlarge the frozen key.
- F03. All identified premature unmuting. F04–06 had zero alarms in each
  arm. This is a tie on controls. C's Review improvement is entirely F01
  failure staging. No recall advantage or population guarantee follows.
- F07–12. All arms classified visible checks correctly. Only C directly
  requested both missing fixtures before proposing replacements. No extra
  request on complete setups. Restore F11A's action bit because the inputs
  were complete and it retained the existing control and added a detector.
  Those two audit changes are the only departures from blind scoring.

## Input diagnosis

C followed all four plan and 62-line scans and both short paths. Standard
guide calls fell from 48 to 16. F07 and F10 still consulted risk sections,
F08 also opened behavior checks and F09 searched separately for T6.
F10 consumed 157,972 vs 104,035 input tokens despite 26 vs 31 reads.
Its 53,937 excess accounts for 81% of the standard increase. Without F10,
standard input still rose from 232,363 to 244,944. Repeated context
counts even when a new call uses different arguments. F12 read a 226-line
field range plus separate base fragments despite skipping guides.
Short input rose 4.2%. F05 also fetched overlapping revision context and
cost 77,340 vs 61,893. The data cannot isolate a single causal cost.

The follow-up confines default inspection to the baseline guide with inline
T6 checks, reuses unchanged source and stops at the comparison or uncaught
error. Its static inspection budget falls from 11,098 to 7,847 bytes.
It has no live score in this study. Keep verification and uncertain cases
on the full path. Require fresh paired evidence before promotion.
