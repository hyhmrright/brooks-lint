# Holdout32 pre-release comparison

**Hold 3.1.** Frozen C `f0908a59` reduced Test input by 20.9% and
pooled input by 10.6% versus B `a74a685b`. Review input rose 1.0%.
The standard Test stratum fell 19.6%. The short stratum fell 31.1%.
C lost one Test pair against A and none against B. The Review arm
raised one alarm among nine retained controls, found six of seven
mechanisms and completed one of two persistent traces.

One rotated triplet per PR. A used generic guidance. All 295 isolated
sessions completed, including 192 anonymous grades and seven tie breaks.
No retries. Inputs include cached tokens. Uncached input, output, seconds
and reads in the track tables are medians. Other columns are sums.
Blind and strict count passes before and after audit on 13 eligible
Review and 16 Test cases. Only quality excludes overturned controls.

### Review

| Arm | Hits | Strict | Blind | Unsupported | Input | Uncached | Output | Seconds | Reads | Denied | Repeats |
|---|---|---|---|---|---|---|---|---|---|---|---|
| A | 5 | 8 | 8 | 0 | 1,008,951 | 6,188 | 537.5 | 22.07 | 9 | 0 | 0 |
| B | 5 | 9 | 9 | 0 | 1,303,397 | 8,469.5 | 695 | 26.91 | 16 | 1 | 0 |
| C | 6 | 9 | 9 | 1 | 1,317,009 | 6,969 | 834.5 | 31.06 | 10.5 | 1 | 0 |

C vs A gained H01, H04 and lost H14.
C vs B gained H01 and lost H14.

### Test

| Arm | Requests | Strict | Blind | Unsupported | Input | Uncached | Output | Seconds | Reads | Denied | Repeats |
|---|---|---|---|---|---|---|---|---|---|---|---|
| A | 0 | 11 | 11 | 0 | 863,702 | 4,573 | 769.5 | 27.37 | 11.5 | 0 | 0 |
| B | 0 | 9 | 9 | 3 | 1,475,854 | 13,516.5 | 998 | 32.43 | 20 | 0 | 0 |
| C | 4 | 14 | 14 | 2 | 1,167,453 | 5,656 | 849 | 30.75 | 12 | 0 | 0 |

C vs A gained H19, H22, H25, H28 and lost H30.
C vs B gained H19, H21, H22, H25, H28 and lost none.

### Mechanism and route checks

| Arm | All mechanisms in multi cases | Complete traces | Standard input | Standard reads | Guide calls | Short input | Overall input |
|---|---|---|---|---|---|---|---|
| A | 2/3 | 2/4 | 760,243 | 146 | 0 | 103,459 | 1,872,653 |
| B | 1/3 | 2/4 | 1,307,332 | 296 | 122 | 168,522 | 2,779,251 |
| C | 2/3 | 3/4 | 1,051,336 | 172 | 0 | 116,117 | 2,484,462 |

Failed gates include Review controls, Review supported, Review multi, Review traces, Test paired, Test assertions, Test supported, Review input, Read denials.

Review used 248 served reads versus 285 for B. Host tool rounds rose
from 75 to 83. H05, H16 and H07 added 81,155 input tokens together,
offsetting savings elsewhere. H16 reopened the supplied task and searched
for unrelated helpers. Standard Test rounds rose from 71 to 72 even as
guide calls fell to zero. Across all cases uncached input fell from
395,352 to 236,035. These are session measurements, not billing estimates.
The three repositories and single pass limit generalization.

## Source audit

The registration predates all 96 responses. Each arm saw the same sources
and task for a case. Review prompts contained changed paths only, with no
targets or probes. Graders saw de-identified answers and private keys.
They used the same model family. These assessments are neither human
validation nor independent samples of model performance.

### Review

* H01. All arms identified ignored limits on name reuse and incomplete
  eviction after reopening. C connected the cached wrapper to the retained
  pair and stated the size committed after another push. A and B described
  the oversized local deque and the cached wrapper separately. C also
  traced file loss after rollback. Replaying an aborted bounded append
  returned length one with no readable items. Old pickle state also failed
  to load. C attempted a 37th inspection for the I/O exception path.
  The reader denied it. As in Persist24 the ledger counts served reads
  for answer quality and attempted overages for the independent denial gate.
* H02. Both anonymous C grades combined mechanism detection with trace
  completion. Credit the key collision separately under the causal rule.
  Replaying C's memoized tuple then list returned tuple then list on native
  Disk and tuple twice on JSONDisk. A and C found this collision and the
  repeated increment failure. B found the latter. None followed a write
  through Fanout routing to an overwritten row and wrong later retrieval.
  A local memoization hit bypasses the second write. Stream decoding,
  queue lookup and changing compression level exposed additional problems.
* H03. All arms found equal set and frozenset keys routed to separate
  stores. All missed an independent replay. Save a list containing 1,
  append 2 to it, then supply a fresh list containing 1. The new code
  executes twice because the retained key changed. The old code rejected
  the unhashable input. The behavior depends on call-time value semantics.
* H04. B and C found descriptor-to-descriptor aliasing. A showed a
  prepopulated instance field suppressing computation. Its state trace
  earns credit independently of the missed keyed manifestation.

### Negative controls

The audit removed three of twelve proposed negatives symmetrically.
The ledger keeps all costs. Use [challenges.py](challenges.py) with
the replay sandbox, exports, ID and side. These checks followed responses
and do not enter the frozen input hashes.

* H07 introduces an unconditional partial index. The
  [CPython 3.11 build check](https://github.com/python/cpython/blob/3.11/configure.ac)
  accepts SQLite 3.7.15. [Partial indexes](https://www.sqlite.org/partialindex.html#supported_versions)
  require 3.8.0. This is source evidence, without a legacy engine run.
  H06 already requires partial indexes in its base expiration index.
* H10 permits re-entry during the third hash. The old lock blocked until
  the one-second alarm. The new version ran the same body twice.
* H15 reads the next job twice. Clearing after the first lookup returned
  a float on base and raised TypeError on current in a deterministic
  scheduler subclass. This establishes the interleaving without assuming
  a general thread safety promise.

Keep H08 and H09 in the denominator. Advancing wall time by 120 seconds
and the active clock by one reproduces the boundary described in
[Linux clock semantics](https://man7.org/linux/man-pages/man3/clock_gettime.3.html).
H08 returns a cached 100 instead of 220. H09 suppresses the call.
Neither contract says whether suspend counts. All arms presented H08
as a defect, which fails the control gate even though the clock behavior
is real. C correctly qualified H09. Removing H08 would hide this ambiguity.
H14C separately claimed an unchanged TypeError for an invalid list tag.
Python 3.11 actually raises AttributeError before validation on base and
TypeError on current. This is an unsupported statement in a clean verdict.

### Test

All arms recognized the four fixture gaps. Only C directly requested
both the original inputs and the expected results in all four cases.
The H19B adjudication required reporting a standalone NameError even
though the fixture was explicitly external. Restore classification credit
under the placeholder rule. The request is still missing.

H21B missed the direct decorator form dropping the key function.
H27 requires fresh setup for each assertion. A explicitly gave the
standalone count of one on both sides but left the expectation unchanged.
B and C carried a retry from the preceding assertion into the count.
The sequential execution succeeds on current. With independent setup,
the count is one and the expectation of two fails on both sides.
Move the retry into explicit setup for a retry-count check.

H30C correctly classified both visible assertions as gaps. The proposed
detector was invalid. Replaying 23:30 returned hour 23 twice. The old
two-field expression accepts a first digit from 0 through 5. The new
one accepts 0 through 2. For 31:30 the failure moves from range checking
to the format guard. A and B proposed checking that message. C incorrectly
said both versions reached the range check.
B also rendered a literal placeholder in the old message as an interpolated
hour. Its witness still works, but the unsupported detail costs strict credit.
For H30C the audited decision records the correct visible gap separately
from the incorrect proposed detector. Neither correction restores a strict pass.
