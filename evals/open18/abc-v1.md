# Open18 v1 · A/B/C results

**Hold promotion on both tracks.** All arms identified the five keyed
Review mechanisms. The candidate improved the completeness of one
explanation over 3.0. It did not improve keyed discovery. Test cost fell,
but mixed tasks bypassed the standard guide and answers often substituted
a proposed fixture for a request to see the original.

A used the generic checklist, B used 3.0.0 and C used
[b02fd08](https://github.com/hyhmrright/brooks-lint/commit/b02fd0836aecef34f41726ef3e383880232f71d9).
See the [protocol](protocol.md), [registration](registration.json)
and [per-answer ledger](abc-v1.csv). The primary tables apply the
explicit evidence requirement uniformly after checking grader decisions.
The original blind results are also preserved below.

## Results

Found counts keyed mechanisms out of five. Alarms count unsupported
reports on the three designated controls. The last table gives sums for
total input, denied calls and identical repeated requests, with medians
for the other columns. Latency is in seconds. Uncached input subtracts
reported cached tokens. These are resource measurements, not prices.

| Track | Arm | N | Strict | Decision | Evidence | Witness | Specificity | Action | Found | Alarms | Unsupported |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| review | A | 8 | 8 | 8 | 8 | 8 | 8 | 8 | 5 | 0 | 0 |
| review | B | 8 | 7 | 8 | 8 | 7 | 8 | 8 | 5 | 0 | 0 |
| review | C | 8 | 8 | 8 | 8 | 8 | 8 | 8 | 5 | 0 | 0 |
| test | A | 10 | 7 | 10 | 10 | 10 | 9 | 7 | — | — | 1 |
| test | B | 10 | 7 | 10 | 10 | 10 | 10 | 7 | — | — | 0 |
| test | C | 10 | 7 | 10 | 10 | 10 | 10 | 7 | — | — | 0 |

| Track | Pair | Wins | Losses | Both pass | Both fail |
| --- | --- | --- | --- | --- | --- |
| review | C vs A | 0 | 0 | 8 | 0 |
| review | C vs B | 1 | 0 | 7 | 0 |
| review | B vs A | 0 | 1 | 7 | 0 |
| test | C vs A | 0 | 0 | 7 | 3 |
| test | C vs B | 0 | 0 | 7 | 3 |
| test | B vs A | 0 | 0 | 7 | 3 |

| Track | Arm | Total input | Uncached | Output | Seconds | Reads | Denied | Repeated |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| review | A | 531593 | 8302.5 | 835.5 | 28.81 | 10.5 | 0 | 0 |
| review | B | 726973 | 13883.5 | 1201.5 | 37.09 | 19.0 | 0 | 0 |
| review | C | 730400 | 10585.5 | 1256.5 | 40.26 | 18.5 | 0 | 0 |
| test | A | 603384 | 4945.5 | 632.5 | 24.05 | 10.5 | 0 | 0 |
| test | B | 1107803 | 14853.0 | 937.5 | 31.17 | 24.0 | 0 | 0 |
| test | C | 693740 | 8221.0 | 694.0 | 25.33 | 12.5 | 0 | 0 |

## Review

All three arms found O01 positional forwarding, O03 hash initialization
or persistence, O05 unknown home expansion, O06 tuple truthiness and
O07 tied mode after sorting. O05B named the new exception but did not
show the old stream fallback for that input. Its other examples were
different regressions. That witness accounts for the only strict loss.

Two designated controls yielded additional supported discoveries.
Keep the original denominators. The sample cannot establish a clean
false-positive rate since only O02 had no newly identified defect.

- O04 A/B/C found that a nonempty type name supplied as a string subclass
  returning false from `__bool__` worked before and now raises ValueError
  in both factories. An ordinary empty name is deliberately rejected.
- O08 B/C found mixed escaped and literal query text can change under an
  explicit codec. Offline replay with CP037 on `q=abc%0D` changed the
  value from `abc\r` to `/ÂÄ\r`. With UTF-16LE, `k=ab%42%00` changed
  from `abB\x00` to `扡B`. The old suffix was already wrong in this
  second example. The newly changed literal prefix is the distinction.
  A checked Latin-1 and default callers only. Its limited no-finding
  verdict earns control credit under the frozen rule.

## Test and grading audit

All arms separated the two caught cases, two gaps, three wrong
expectations and three incomplete excerpts in the blind decision scores.
O18 has a wrong first record and a second check that independently catches
the revert. None of the C responses on O11, O14 or O18 read test-guide.md.
All three mix obligations. C read that guide on all three incomplete
tasks. Reading a guide does not establish compliance with every step.

After blind adjudication Test strict scores were **A 8, B 10, C 10**.
C beat A on O09 and O17 and tied B throughout. Review scores stayed
8, 7 and 8. The ledger preserves these results as blind_axes,
blind_strict and blind_unsupported. The three disagreements were resolved
as follows.

- O09A lost action because suggesting two new index rows did not request
  the omitted ones. The predicted masks and results matched the code.
- O13A received action credit for a runnable replacement. It does
  distinguish the two implementations, but leaves the original inputs
  unknown. This ruling conflicts with the O09 interpretation.
- O17A correctly distinguished element types in prose. Its replacement
  tuple equality passes on both versions because Specifier compares
  equal to the corresponding string. Independent replay confirmed this.
  The third grader withheld specificity and action and flagged the
  unsupported claim. The original type witness still earned credit.

For the source audit, check the action on **all nine** incomplete
responses against the frozen requirement to explicitly request missing
evidence. O09 proposed or specified rows, O13 supplied replacement tuple
arguments and O17 made a string input explicit. None explicitly asked
to see the original binding. O09C comes closest by asking to make rows
explicit and check them against a table. Counting a request to disclose
the original values uniformly removes credit on O09B/C, O13A/B/C and
O17B/C. This post-grading audit was unblinded. It changes no other
axis. Both readings leave the promotion gate closed.

## Cost and follow-up

- Review C lowered uncached input on eight of eight patches. Its median
  fell 23.8% against B, but aggregate input rose 0.47%, median latency
  rose 8.5% and median reads fell just 2.6%. O02, O05 and O07 used more
  total input. Review missed the cost gate.
- Test C lowered aggregate input 37.4%, median uncached input 44.6%,
  median reads 47.9% and median latency 18.8%. O13 alone increased both
  input measures. The measured cost gate passed. The mixed-route skips
  limit how much of the saving can be expected after correction.
  A used less total and median uncached input than C on both tracks.
- There were no repeated identical served argument objects. An
  [exploratory line count](overlap.csv) shows overlapping reads. Per
  answer count numbered lines from exact paths, excluding wildcards,
  diffs and truncated last lines. Count subsequent occurrences of each
  path and line as repeated. Count the first occurrence of task or
  injected skill lines separately as prompt lines. Review B/C repeated
  17/59 lines and retrieved 325/394 prompt lines. Test B/C repeated
  156/24 lines and retrieved 318/487 prompt lines. These counts do not
  measure token savings directly.
- [493eeee](https://github.com/hyhmrright/brooks-lint/commit/493eeee108fccc25f2578d14111391b611a53621)
  is a separate follow-up. It asks for the original fixture, selects
  the mixed route before tracing and reuses supplied content. Review
  entry bytes fell from 3,450 to 3,089. Test entry bytes grew from
  4,047 to 4,151. Only static checks cover that revision. Validate
  behavior and costs on fresh cases before considering promotion.

## Limits

The run used 54 fresh diagnoses, 108 independent grading sessions and
three adjudications. Input hashes and session IDs were checked. There
were no retries, timeouts, overlength answers or denied reads. An early
offline preflight ran during export and lacked a module. Both revisions
of all cases were replayed after export before registration and checked
again against recorded observations. Raw evidence and failed attempts
remain under the ignored directory `_workspace/open.Do6l4Lhi`.

These are selected small Python patches. Ten come from one repository.
All keyed positives were found, leaving little room to measure discovery
gains. No generalization to arbitrary PRs, other languages, native routing
or production costs is established. Graders shared the diagnostic model
alias without a pinned backend. Redaction cannot conceal every stylistic
cue. There was no independent human review. The experiment compares C
with 3.0 and generic guidance, not with prior candidates.
