# Transfer18 A/B/C

**Hold.** C matched A on complete multi-defect discovery. All three arms
traced all three registered state paths. C raised two alarms and lost a
paired Test case to B. Overall accuracy alone would hide these failures.

[Protocol](protocol.md) · [Registration](registration.json) · [Audit](audit.md) · [Ledger](abc-v1.csv)

A used generic guidance, B used 3.0 at `a74a685b` and C used `6f48b08f`.
All 18 first-parent comparisons used the same inline task per triplet.
The task was also readable as a file. Each response had a fresh Codex CLI
0.179.0 session with gpt-6.2-sol at medium effort. Sampling used host
defaults. The alias does not pin a backend. The 54 responses received
108 anonymous grades and 5 third assessments. Model grading
shares potential biases with diagnosis. The source audit is not independent
human review. No execution was available to respondents. All sessions completed without
infrastructure retries. The local run directory was
`_workspace/transfer.gskVXZw3`. The ledger preserves blind labels in
`decision`, including T08. Use `quarantined` for exclusion.

## Results

Quality excludes T08 for every arm. Costs include all nine calls per arm
per track. Input is summed including cache hits. Uncached input, output,
seconds and served reads are medians. Denials and exact repeated requests
are sums. Standard and short subsets use totals. Grading is excluded.
Blind columns retain original grades. Strict uses audited grades.

### Review

| Arm | Hits | Strict | Blind | Unsupported | Input | Uncached | Output | Seconds | Reads | Denied | Repeats |
|---|---|---|---|---|---|---|---|---|---|---|---|
| A | 9 | 6 | 7 | 1 | 769,728 | 11,394 | 960 | 31.35 | 15 | 0 | 0 |
| B | 8 | 5 | 6 | 1 | 966,359 | 14,536 | 1,373 | 41.12 | 25 | 5 | 0 |
| C | 9 | 5 | 6 | 1 | 923,311 | 12,810 | 1,144 | 35.68 | 18 | 1 | 0 |

C vs A gained T03 and lost T07, T09.
C vs B gained T03 and lost T09.

### Test

| Arm | Requests | Strict | Blind | Unsupported | Input | Uncached | Output | Seconds | Reads | Denied | Repeats |
|---|---|---|---|---|---|---|---|---|---|---|---|
| A | 0 | 5 | 5 | 1 | 786,453 | 8,023 | 990 | 32.15 | 21 | 0 | 0 |
| B | 0 | 6 | 6 | 0 | 1,155,726 | 17,724 | 1,237 | 40.44 | 32 | 3 | 0 |
| C | 3 | 8 | 8 | 1 | 1,145,603 | 14,444 | 1,155 | 36.19 | 29 | 1 | 0 |

C vs A gained T12, T13, T14 and lost none.
C vs B gained T12, T13, T14 and lost T15.

### Mechanism and route checks

| Arm | All mechanisms in multi cases | Complete traces | Standard input | Standard reads | Short input |
|---|---|---|---|---|---|
| A | 4/4 | 3/3 | 567,977 | 137 | 218,476 |
| B | 3/4 | 3/3 | 847,915 | 209 | 307,811 |
| C | 4/4 | 3/3 | 892,632 | 207 | 252,971 |

## Review

T01, T03, T04 and T05 each have two mechanisms. B missed detachment of a
retained view on clear in T03. A lost attribution credit for failing to
separate the inherited unchecked final draw from the new retry budget.
T02 tracked weight mutation through cached cumulative totals into the draw.
T04 tracked injected random state through the seed flag into binary output.
T05 tracked aliasing during serialization into a later read of the source.

The [audit](audit.md) distinguishes T01's real signature hazards from a
wrong example in every answer. T08 exposed an additional state defect in
every arm. T06 stayed clean. T07 drew alarms from B and C, T09 from C.
Excluding ambiguous T07 leaves one C alarm and none for A or B.

Review input changed from 966,359 to 923,311 (-4.5%) versus B. Removing T08 also
from cost gives 830,081 to 824,738 (-0.6%). C used no secondary guides.
Combined T01 and T05 input grew from 242,425 to 310,503 (+28.1%).
T05 reached the read limit even without guides. Wide reads of unchanged
code and repeated searches consumed the savings on those cases.

## Test

Test input changed from 1,155,726 to 1,145,603 (-0.9%). The standard subset T10–16
changed from 847,915 to 892,632 (+5.3%), and the short subset T17–18 from
307,811 to 252,971 (-17.8%). Standard secondary reads changed from
60 to 40 (-33.3%). Total input across tracks changed from
2,122,085 to 2,068,914 (-2.5%). These are input counts, not a billing estimate.

All arms classified the visible assertions correctly. C requested the
original inputs and expectations on T12–14. A and B did not. C also
asked for an unnecessary fixture on T16. C read the plan and all 121
core lines on T10–16 and no secondary guides on T17–18. T12C had one
denied read. T16C reread overlapping integer methods and the task.
T17C searched globally for config and expanded overlapping renderer
ranges even after the short route eliminated secondary guides.

T15 required parseability for a subminute offset. A and C proposed
requiring UTC output. That rejects other legal representations of the
same instant. B preserved the protection without imposing this format.
An existing discriminator should be kept if the proposed replacement
would exclude a conforming implementation.

## Decision

Keep the live candidate separate from subsequent revisions. Prioritize
checking contract scope before suggesting changes, separating predicted
runtime details from established evidence, and reducing repeated source
and guide reads. Any follow-up needs fresh validation. This selected
sample cannot establish non-inferiority or justify publication.
