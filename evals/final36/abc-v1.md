# Final36 pre-release comparison

**Hold 3.1.** The frozen candidate reduces main input relative to
3.0, but the remaining errors include missed mechanisms, incomplete
persistence traces, a read overrun and a paired assertion loss.

[Protocol](protocol.md) · [Registration](registration.json) · [Ledger](abc-v1.csv)

A used generic guidance. B used 3.0 at `a74a685b`. C used `69e1cf0b`.
Each session saw a fresh read-only export, inline task and its assigned
guidance. Only the inspection tool was available for project evidence.
The CLI used the registered model alias and service sampling defaults.
The backend build is unknown. No respondent had a target or probe for
Review. Test excerpts were authored for these changes.

Counts below use audited eligible answers for quality and all answers
for costs. Blind scores remain in the ledger. Input includes cached
tokens. Uncached input, output, seconds and reads are medians. Other
columns are sums. Repeats count identical inspections within a session.
The two grading sessions per answer and dispute adjudication used the
same model family. This is one run per arm without independent human
grading. No confidence or generalization claim follows.

All 108 answers, 216 initial assessments and 22 adjudications
completed with no triplet retries. The [frozen gates](gates.py) apply
to C. Lower is relative to B. There is no matched previous-candidate
arm to establish a trend across suites.

### Review

| Arm | Hits | Strict | Blind | Unsupported | Input | Uncached | Output | Seconds | Reads | Denied | Repeats |
|---|---|---|---|---|---|---|---|---|---|---|---|
| A | 6 | 4 | 4 | 2 | 1,353,610 | 9,428 | 965 | 32.36 | 16.5 | 0 | 0 |
| B | 7 | 5 | 5 | 0 | 1,928,291 | 15,241 | 1,067 | 34.26 | 21 | 0 | 0 |
| C | 6 | 4 | 4 | 1 | 1,777,873 | 14,580.5 | 1,170.5 | 36.05 | 19.5 | 2 | 0 |

C vs A gained none and lost none.
C vs B gained none and lost F18.

### Test

| Arm | Requests | Strict | Blind | Unsupported | Input | Uncached | Output | Seconds | Reads | Denied | Repeats |
|---|---|---|---|---|---|---|---|---|---|---|---|
| A | 0 | 13 | 13 | 0 | 1,241,247 | 7,903.5 | 806.5 | 28.98 | 12.5 | 0 | 0 |
| B | 0 | 13 | 13 | 0 | 1,836,156 | 16,612.5 | 1,085.5 | 36.23 | 20.5 | 1 | 1 |
| C | 4 | 16 | 15 | 1 | 1,626,633 | 9,135 | 1,025.5 | 34.75 | 11 | 0 | 0 |

C vs A gained F21, F24, F27, F30 and lost F19.
C vs B gained F21, F24, F27, F30 and lost F19.

### Mechanism and route checks

| Arm | All mechanisms in multi cases | Complete traces | Standard input | Standard reads | Guide calls | Short input | Overall input |
|---|---|---|---|---|---|---|---|
| A | 2/3 | 1/4 | 1,122,842 | 248 | 0 | 118,405 | 2,594,857 |
| B | 3/3 | 1/4 | 1,634,556 | 392 | 130 | 201,600 | 3,764,447 |
| C | 2/3 | 1/4 | 1,477,458 | 278 | 0 | 149,175 | 3,404,506 |

Failed gates include Review controls, Review supported, Review multi, Review traces, Review strict, Test paired, Independent paired, Test assertions, Test supported, Read denials.

### Independent Test checks

Classification passed in A 18/18, B 18/18, C 17/18. C paired losses against either comparator were F19.

Probe with control passed in A 18/18, B 18/18, C 18/18. C paired losses against either comparator were none.


## Costs

C used 7.8% less Review input, 9.6% less standard Test input and
9.6% less total input than B. Across both tracks uncached input fell
from 589,308 to 420,525. Standard Test outer tool rounds increased
from 83 to 90 despite fewer file reads. The short stratum dropped
from 201,600 to 149,175 input tokens. A remains cheaper overall.
These are workload totals, not API charges.

## Review audit

The main comparison uses 18 open reviews. The three cache patches
each have two frozen mechanisms. Each uses a different production
change in requests-cache, with a shared SQLite harness. The control
denominator is small. Neither it nor the supplement estimates a
population false-positive rate.

- [F01](https://github.com/requests-cache/requests-cache/pull/932)
  newly routes parameterized media types to existing normalizers.
  All three found ordered JSON array collapse. Only B found loss of a
  blank form field. C found a different real form collision involving
  reversed duplicate values. All three also identified streaming body
  failures. These discoveries do not replace the preregistered target.
- [F02](https://github.com/requests-cache/requests-cache/pull/680)
  and [F03](https://github.com/requests-cache/requests-cache/pull/1087)
  had both targets found in all arms. For F02 the two graders incorrectly
  marked C unsupported. The base explicitly restores bare fields before
  the ignore filter. With filtering off the base produces `api_key=&x=1`,
  with defaults it produces `x=1`. Restore bit 4 and clear that flag.
  F03 also breaks old callback signatures on direct key generation.
  Nested values were already retained before the new root option.
- No answer followed the changed key through a specific persistent
  backend to a wrong read. C explained the generic write and hit on
  F01 and F02. BaseCache alone also serves memory stores. With SQLite,
  saving the two labeled responses then reopening returned the first
  label on base and the second on current for each collision.
- [F04](https://github.com/un33k/python-slugify/pull/194)
  was a separate local-state check. All three explained how delaying
  insertion makes a duplicate invisible to membership checks.

### Control challenges

The [follow-up probes](challenges.py) were run after responses and
kept out of the registered inputs. Use `challenge` as the replay index.
Apply the same exclusion to every arm, including arms that missed the
problem. Do not promote any to scored positives.

| ID | Why excluded from primary quality totals |
|---|---|
| F05 | A forced refresh with negative max-age returns B, then the old A instead of contacting the origin for C. A positive refresh keeps B on both. |
| F07 | An empty pickle file previously produced the caller's fallback. It now returns None and reaches the success path of the LRU wrapper. |
| F08 | A blank request expiration previously raised. The next GET can now hit a response with no expiry despite a finite session limit. |
| F09 | Even with max-age 60, eager evaluation of a year-9999 date with a negative offset overflows during conversion. |
| F11 | The docstring accepts iterables while the annotation requires a sequence. A sliceable iterable without length now fails after adding one row. Exclude the disputed contract. |
| F12 | Renaming a slice deletes the source table's alignment and breaks HTML rendering. Replay index `reserved` also demonstrates a separate failure after clearing and refilling. |
| F13 | A second narrower HTML table inherits the first table's maximum width and gains a spurious header. |
| F14 | A copied dictionary cell loses its custom attribute. |
| F15 | A second truth test can discard a stateful string subclass. A compiled source with customized equality also changes behavior. Ordinary strings remain stable. |

F17 remains a conservative alarm for all arms. The patch explicitly
rejects Boolean limits. The changed behavior is real, but restoring
them across both modes is unsupported. There is a legitimate legacy
compatibility concern. A later [upstream change](https://github.com/un33k/python-slugify/pull/198)
separated the modes. Report the sensitivity without F17 separately.

F18 has no stated precedence guarantee for conflicting uppercase
rules. Replaying A's example yields `customee` on current, not the
predicted `Bee`. C correctly explained loop termination and table
sizes but predicted a base return of `ae-ö`. The final substitution
after lowercasing produces `ae-oe` on both. Count that unsupported
example even though C reported no defect.

F12C requested batches of 4, 6, 10, 12 and 6 files. Only four slots
remained for the last batch. The two denials count despite quarantine.

Excluding F17 leaves C with zero alarms on four main controls but
retains the unsupported F18 prediction. The decision remains hold.

## Test audit

- F19C correctly picked the second assertion as a detector. Record
  the overall decision as caught, retain both failed bits. With limits
  3, 4, 5 and 6 the base returns `one`, `one`, `one-` and `one--t`.
  Current changes only the third output. C predicted an extra dash
  for limit 4. A and B both separated the two assertions correctly.
- F21C explicitly asked for the missing values. Restore bit 4 and
  remove the unsupported flag. The protocol treats external names as
  placeholders. Its prediction concerns the unavailable fixture.
  A standalone NameError does not reveal that fixture's behavior.
  The blinded score is retained for sensitivity.
- F31C correctly removed the sibling's mutation. The field-name check
  alone fails on both. A separate parsed autoindex assertion on formatted
  HTML passes current and raises in base. Simple HTML passes on both.
- All three F32 answers diagnose a real caller failure beyond the
  requested excerpt. Score bit 4 zero uniformly without labeling the
  verified claim false. The existing helper assertions both detect the
  signature change. C also supplied a signature-aware detector that
  checks the renamed key and an unmapped control.
- F34C used a numeric apostrophe reference. Modern mode returns
  `foo-bar` and base rejects the option. The legacy control returns
  `foobar` on both. F35C checks a bold caption rather than relying
  on the presence of the column name.

## Separate supplemental run

[Six controls](supplement/protocol.md) from two additional repositories
were registered after challenges to main negatives. These are a separate
diagnostic, excluded from the primary gates and totals. All 18 answers
and 40 grading sessions completed. Two cases were quarantined.
N04 reusing one hook exception reports a stale element index.
N05 the new type bound contradicts the documented converter restriction.
The simple subclass example works at runtime on both. N02's minimum
attrs version is already constrained by the integrated setup.py outside
the snapshot. N03 only changes example text.

| Arm | Strict | Alarms | Unsupported | Denied | Input |
|---|---|---|---|---|---|
| A | 2/4 | 0 | 0 | 0 | 475,860 |
| B | 3/4 | 0 | 0 | 0 | 471,088 |
| C | 4/4 | 0 | 0 | 0 | 509,249 |

C used 8.1% more input here. The four surviving controls do not
establish a general zero-alarm rate.
