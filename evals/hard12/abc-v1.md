# Hard12 v1 · A/B/C results

**Review stays experimental.** C separated the target from the residual
failure on H01 (empty versus whitespace) and the new exception on H09
(alias exclusion versus an unrelated list). B also classified both
correctly. Its answers proposed fixes for the secondary problems without
guarding the repaired cases. C included those regression checks. The
difference concerns recommended action. The generic checklist matched
C, so the gate requiring wins over both controls stays closed.

**Test qualifies for independent validation.** On H11 all three arms
identified the omitted fixture and proposed a working assertion. Only
C asked for the missing rows. That single action accounts for the
advantage over both controls. Counting identification alone would erase
it. Keep the frozen score and verify on new incomplete inputs before
promoting the short path. Neither track has release approval.

## Quality


| Track | Arm | Strict | Decision | Evidence | Witness | Specificity | Action |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Review | A | 6 | 6 | 6 | 6 | 6 | 6 |
| Review | B | 4 | 6 | 6 | 6 | 6 | 4 |
| Review | C | 6 | 6 | 6 | 6 | 6 | 6 |
| Test | A | 5 | 6 | 6 | 6 | 6 | 5 |
| Test | B | 5 | 6 | 6 | 6 | 6 | 5 |
| Test | C | 6 | 6 | 6 | 6 | 6 | 6 |

All counts are out of six. A strict pass requires all five axes. Wins and losses favor the first arm listed. Net divides wins minus losses by six. The sensitivity column averages differences within each family before weighting the six Review or six Test families equally.

| Track | Pair | Wins | Both pass | Both fail | Losses | Net (pp) | Family (pp) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Review | C vs A | 0 | 6 | 0 | 0 | 0.00 | 0.00 |
| Review | C vs B | 2 | 4 | 0 | 0 | 33.33 | 33.33 |
| Review | B vs A | 0 | 4 | 0 | 2 | -33.33 | -33.33 |
| Test | C vs A | 1 | 5 | 0 | 0 | 16.67 | 16.67 |
| Test | C vs B | 1 | 5 | 0 | 0 | 16.67 | 16.67 |
| Test | B vs A | 0 | 5 | 1 | 0 | 0.00 | 0.00 |

Strict passes out of two per repository and track follow.

| Repository | Review A | Review B | Review C | Test A | Test B | Test C |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| click | 2 | 1 | 2 | 2 | 2 | 2 |
| attrs | 2 | 2 | 2 | 2 | 2 | 2 |
| pluggy | 2 | 1 | 2 | 1 | 1 | 2 |

All arms agreed with the target classifications. There were zero missed
introductions or gaps, false alarms, unsupported claims or unknown
overclaims in every arm. Each PR has one family, so family weighting
leaves the estimates unchanged. Dropping H11 would erase the Test
difference. There is no evidence here of better defect discovery.

## Cost per answer

Medians include all answers. Denied counts are sums of requests over the limit.

| Track | Arm | Reads | Guide reads | Input | Uncached | Output | Seconds | Denied total |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Review | A | 25.5 | 0.0 | 98078.5 | 10618.5 | 1113.5 | 36.97 | 7 |
| Review | B | 33.5 | 3.5 | 112407.5 | 14487.5 | 1156.0 | 37.82 | 16 |
| Review | C | 26.0 | 1.0 | 97470.5 | 9883.0 | 1198.5 | 38.23 | 7 |
| Test | A | 22.5 | 0.0 | 82114.5 | 9430.0 | 1060.0 | 34.51 | 0 |
| Test | B | 36.0 | 10.5 | 127013.0 | 18760.5 | 1182.5 | 38.03 | 4 |
| Test | C | 24.5 | 0.0 | 95334.5 | 10740.0 | 1015.0 | 34.53 | 0 |

## Interpretation and reproduction

Reads count served inspect_files calls, including searches and listings.
Guide reads count explicit paths under the skill or _shared. The initial
guidance is in the prompt. Over-limit requests returned a refusal and
remain in token and latency totals. Uncached input subtracts reported
cached tokens. These are resource measures, not a bill. Provider cache
reuse, concurrency and response length affect them.

- **Review** reduced median reads by 22.4% and uncached input by 31.8%
  against B. All six used fewer uncached tokens, four used fewer reads.
  H02 still exhausted its budget. H06 took eight more reads. Aggregate
  input only fell from 622,393 to 614,009 tokens and output grew from
  7,131 to 7,314. Median latency rose slightly. C used 67,387 uncached
  tokens overall versus 66,797 for A despite its lower median.
- **Test** reduced median reads by 31.9% and uncached input by 42.8%
  against B. Reads fell in all six, uncached input fell in five. Each
  complete excerpt skipped test-guide.md. H11 requested the omitted
  rows and read five sections of the guide. Its uncached input rose
  from 16,606 to 18,851. A still has lower median uncached input.
- **Additional checks** used a synthetic inclusive cutoff at three
  with only four tested. A mixed suite added trim and lowercase behavior.
  C read test-guide.md on both the mixed request and the separate
  execution request. It disclosed blocked execution. The three fallback
  observations include H11. This measures entry into the longer path.
  It cannot certify complete guide coverage or successful execution.
- **Additional findings** outside scoring include H04A's suffix
  collapse. Calling probe with two spaces emitted one in base and two
  in current. H08A noted the nested path. Calling
  `attr.asdict(Box([Pair(1,2)]), retain_collection_types=True)` raised
  TypeError in both revisions. The direct-field fix has narrower scope.

## Method and limits

The [registration](registration.json) predates every diagnostic session.
A used the generic checklist, B used 3.0.0 and C used [7128ecc](https://github.com/hyhmrright/brooks-lint/commit/7128ecc7e3101216f2662a26f7b792b3bceb32fd).
Each triplet used identical source and task hashes across arms.
The [ledger](abc-v1.csv) orders axes as decision, evidence, witness,
specificity and action. The [protocol](protocol.md) sets the thresholds.
The 36 fresh diagnostic sessions completed without retries or timeouts.
Each stayed within 350 whitespace-separated words. Only the read-only
provider supplied source data. The evaluator replayed both revisions in
a separate offline sandbox. All 18 submitted Test assertions passed
current and failed base for the intended reason, including the named
tuple constructor exception on H08.

Two fresh sessions independently graded each anonymized response without
arm or cost metadata. The 72 assessments agreed on decisions, axes and
unsupported flags for all 36 pairs. No adjudication was needed. Some headings and writing styles could reveal guidance.
The oracle was checked in-session against source and replay. There was
no external human review. Diagnosis and grading shared a model alias,
without a pinned backend snapshot. Raw prompts, outputs and grading
records are in the ignored run directory `_workspace/hard.KV47fFCo`.
One response per arm and small, related samples limit inference. All
targets had supplied probes. General discovery, native routing and
improvement over the first candidate remain unmeasured.
