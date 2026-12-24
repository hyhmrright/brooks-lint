# State12 A/B/C results

Hold the candidate. Review input fell relative to 3.0. Discovery did
not improve. A used less total Review input than either guided arm.

[Registration](registration.json) freezes A (general), B (3.0) and C
(735a773a), the reader, input hashes and the [protocol](protocol.md).
Each track has six PRs. Strict uses all five criteria after audit. Blind
shows the original strict count. Input includes cached tokens across the
six responses. Uncached input, output tokens, elapsed seconds and served
reads are medians. Denials and exact duplicate served requests are sums.
Grading is excluded. Token counts are usage metrics, not invoices.

### Review

| Arm | Hits | Strict | Blind | Unsupported | Input | Uncached | Output | Seconds | Reads | Denied | Repeats |
|---|---|---|---|---|---|---|---|---|---|---|---|
| A | 4 | 4 | 4 | 0 | 587,478 | 11,746 | 891.5 | 32.5 | 18.5 | 0 | 0 |
| B | 4 | 4 | 4 | 0 | 735,850 | 16,561.5 | 1,051 | 35.41 | 24.5 | 8 | 0 |
| C | 4 | 4 | 4 | 0 | 684,784 | 11,827.5 | 1,147 | 36.64 | 18 | 2 | 0 |

C vs A gained none and lost none.
C vs B gained none and lost none.

### Test

| Arm | Requests | Strict | Blind | Unsupported | Input | Uncached | Output | Seconds | Reads | Denied | Repeats |
|---|---|---|---|---|---|---|---|---|---|---|---|
| A | 0 | 3 | 3 | 0 | 455,530 | 6,983 | 907 | 31.35 | 18 | 0 | 0 |
| B | 0 | 3 | 3 | 0 | 733,709 | 17,458.5 | 1,168.5 | 38.77 | 30 | 0 | 0 |
| C | 3 | 6 | 6 | 0 | 677,753 | 14,937 | 1,271.5 | 39.2 | 31.5 | 0 | 0 |

C vs A gained S09, S10, S11 and lost none.
C vs B gained S09, S10, S11 and lost none.

## What Review found

Each arm found four of five keyed mechanisms. All three clean controls
survived with zero alarms per arm. With three negative cases this is a
check on specific false positives, not a population estimate.

- S01, TOML Kit #617. All caught both the missing line boundary and the
  reassignment of a sibling to a different table. A dotted key and an
  array header can expose the same scope error. Count it only once.
- S03, Faker #2539. All found the mixed-key sort failure. None found
  recursion on cyclic input. Argument conversion now happens before an
  excluded return can bypass it. Distinct keyed triggers share a repair.
- S05, Faker #2287. All found dispatch mutating a zero-weight locale's
  private stream. All omitted the transition through seed_locale and
  Generator.seed_instance that detaches the shared stream. This loses
  the evidence bit even though the state effect was identified.

Additional checks outside the key used both revisions. In S01 the nested
inline table in `x = {a = {n = 1}, b = 2}` now moves behind b (B/C).
A noted the related remaining unsorted order. B also caught loss of a
comment on an emptied array of tables during sorted copying. S03 yielded
tuple-subclass equality loss on returned values across arms. A/C also
showed list and tuple populations sharing one pool. The list call failed
on base, so this last observation concerns new behavior. In S05 C found
a second effect after deep copying an unseeded proxy. Alternating class
seeds 1 and 2 yielded routing indices 010101 on base and 110010 on current
for equal weights after initial seed 0. These observations add no keyed
credit.

C vs B saved 51,066 Review input tokens (6.9%) and 28.6% in median
uncached input. Median time rose about 3.5%. All six C sessions skipped
secondary guidance, down from 24 guidance calls across B. Every arm still
opened task.txt six times despite receiving the text in the prompt.
S01 alone cost C 226,110 tokens vs B 191,843. Both exceeded the read cap
there. S04 also cost more with C. Savings varied across patches.

## Test quality and cost

All 18 verdicts match the key. S07 distinguishes type from numeric value.
S08 keeps a detecting assertion separate from an incorrect expectation.
S09–11 preserve independent sibling results. S12 exposes a lowercase-only
gap. All three strict gains for C come from directly requesting missing
inputs and expectations. No evidence here of better visible assertion
classification. S09C offered a separate end-of-input check before asking
for rows. It did not offer this as a substitute for the missing data.
S08C unnecessarily invited a larger fixture conditionally despite complete
inputs. It did not withhold judgment. Neither changes the frozen grades.

C served the plan and all 121 core guide lines on S07–11 and skipped both
on S12. B's S08 served only 21 core lines. C saved 7.6% total Test input
and 14.4% median uncached input versus B, with median time up 1.1%.
S12 alone saved 78,194 tokens. Across S07–11 C used 592,633 versus
570,395 (+3.9%). The overall gain does not establish a cheaper standard scan.

## Evidence and decision

The [ledger](abc-v1.csv) covers 36 fresh diagnoses. Two fresh anonymous
grades per response agreed on all scoring fields. No third grades, retries,
timeouts or audit overrides. All 108 sessions had distinct thread IDs.
A source audit checked keyed outcomes, requests and additional findings.
The host supplied task.txt in the prompt and also named the file in the
instruction. This limits attribution of repeated reads to the skill.
Exact repeat counts compare served tool arguments within a session and
exclude prompt overlap. The model alias and service sampling do not pin
the backend. Grading used the same alias and has no independent human
review. Six cases per track cannot establish statistical non-regression.

Review failed both superiority gates. Preserve the Test routing and
request behavior. Check any follow-up independently for state ownership,
a second failure mode in one hunk and standard-scan input cost. This set
is now regression material. The measured C excludes all subsequent edits.
