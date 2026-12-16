# Skill token usage on GPT-6.3 Astra

On 2026-12-16, the six skills used **42.65% fewer task tokens** across 30 paired comparisons, including six unrelated programming controls. Required issue recall held at **15/15** on each side. The judge confirmed **0 false positives among 27 findings** on each side. The seven original cases alone used 41.17% fewer tokens.

We compared two sets of skills on development fixtures. Savings depend on workload, model and context reuse. The percentages measure token volume, with no price weighting. The comparison does not estimate savings against a previous published release.

## Experiment history

| Stage | Skill revisions | Pairs | Before | After | Token change |
|---|---|---:|---:|---:|---:|
| A · Initial prompt edits | `f402b91` → `9a0dd05` | 21 | 1,578,035 | 1,697,075 | +7.54% |
| B · Shorter guides and batched reads | `9a0dd05` → `3c0d0ef` | 30 | 3,017,867 | 1,778,506 | −41.07% |
| C · Numeric boundary check, test and sweep only | `9a0dd05` → `de9df43` | 6 | 979,585 | 522,721 | −46.64% |
| **Final · 24 retained B pairs and 6 C pairs** | **Baseline `9a0dd05`** | **30** | **3,195,747** | **1,832,620** | **−42.65%** |

Stage A prompted the optimization. Stage B used fresh baseline runs and added three exploratory cases. Stage C repeated both sides for the two cases that loaded the revised test guide. The final row reuses observations. Do not add it to the other rows or compound the percentages.

[Per-run records](#per-run-records) cover all 57 completed pairs. [Initial comparison](#initial-comparison) and [first compression pass](#first-compression-pass) preserve the earlier results.

## Method

Codex CLI 0.176.0 ran `gpt-6.3-astra` with high reasoning. A local adaptation of the [Codex behavioral runner](codex-behavior-evals.md) supplied two skill trees instead of its default skill versus no-skill comparison. The standard command does not replay this experiment directly. Each round alternated revision order by case and repetition. Each task ran in an isolated, read-only fixture without project instructions or plugins. A separate session of the same model graded each answer without skills, revision labels or task traces. The grading rules stayed fixed.

The [seven original cases](https://github.com/hyhmrright/brooks-lint/blob/de9df43ffa0d7946f1e3d8fa82b21b9044b35d44/evals/codex/cases.json) include two unrelated tasks. The three exploratory cases assessed a duplicated dispatch policy, a clean boolean-label package and a text-only repair of an age cutoff. Each case ran three times per side. See the [exploratory inputs](#exploratory-inputs) for the exact scope.

## What changed during evaluation

Stage B saved 41.07% with all required issues detected. One real issue outside the required set disappeared in all three runs. The test fixture says to avoid claims against its production calculation, yet its contract admits safe integer amounts at which floating-point arithmetic rounds up. Node reproduced `Math.floor(Number.MAX_SAFE_INTEGER * 0.9)` as 8106479329266892. Exact `BigInt(Number.MAX_SAFE_INTEGER) * 9n / 10n` gives 8106479329266891. The judge accepted evidence for this observation in both arms where present. The fixture and rubric are unchanged.

The revised test guide calls for independent contract checks at relevant numeric boundaries. Both versions reported the precision issue in all three fresh runs. This is a development case after tuning. It provides no independent evidence of generalization.

The final summary replaces all six affected pairs (test and sweep) with fresh pairs in both arms. The other 24 pairs are reused. Their candidate traces contain neither the changed guide path nor its title. The runner changed only to filter these two cases, preserving case order, prompts and grading. We checked the inputs and aggregated the four run directories. The original stage B baseline against the revised candidate gives 39.27% lower task tokens as a sensitivity check.

## Final task tokens

Totals include all input (including cached context) and output, excluding the judge. The sum of uncached input and output is a separate usage measure. Neither number is a bill.

| Scope | Pairs | Before | After | Reduction |
|---|---:|---:|---:|---:|
| all | 30 | 3,195,747 | 1,832,620 | 42.65% |
| extra | 9 | 1,504,008 | 837,395 | 44.32% |
| main | 21 | 1,691,739 | 995,225 | 41.17% |
| brooks-audit | 3 | 296,853 | 164,285 | 44.66% |
| brooks-debt | 3 | 282,223 | 174,789 | 38.07% |
| brooks-health | 3 | 582,616 | 329,089 | 43.52% |
| brooks-review | 9 | 983,357 | 570,574 | 41.98% |
| brooks-sweep | 3 | 639,169 | 333,517 | 47.82% |
| brooks-test | 3 | 340,416 | 189,204 | 44.42% |
| control | 6 | 71,113 | 71,162 | -0.07% |
| audit-composition-root | 3 | 296,853 | 164,285 | 44.66% |
| debt-dispatch-policy | 3 | 282,223 | 174,789 | 38.07% |
| health-bounded-clean | 3 | 582,616 | 329,089 | 43.52% |
| nontrigger-new-implementation | 3 | 30,392 | 30,402 | -0.03% |
| nontrigger-nullish-syntax | 3 | 40,721 | 40,760 | -0.10% |
| review-local-severity | 3 | 282,885 | 162,355 | 42.61% |
| review-new-behavior-coverage | 3 | 282,219 | 164,060 | 41.87% |
| review-rule-drift | 3 | 418,253 | 244,159 | 41.62% |
| sweep-cutoff | 3 | 639,169 | 333,517 | 47.82% |
| test-mocked-subject | 3 | 340,416 | 189,204 | 44.42% |
| Round 1 | 10 | 1,183,215 | 598,213 | 49.44% |
| Round 2 | 10 | 978,555 | 593,545 | 39.34% |
| Round 3 | 10 | 1,033,977 | 640,862 | 38.02% |

## Final quality and usage

| Measure | Main before | Main after | Extra before | Extra after | All before | All after |
|---|---:|---:|---:|---:|---:|---:|
| commands | 74 | 52 | 60 | 41 | 134 | 93 |
| observed | 15 | 15 | 9 | 9 | 24 | 24 |
| strict_read | 12 | 9 | 4 | 3 | 16 | 12 |
| input | 1,671,389 | 978,669 | 1,492,400 | 827,569 | 3,163,789 | 1,806,238 |
| output | 20,350 | 16,556 | 11,608 | 9,826 | 31,958 | 26,382 |
| cached | 1,416,198 | 836,752 | 1,281,113 | 711,103 | 2,697,311 | 1,547,855 |
| total | 1,691,739 | 995,225 | 1,504,008 | 837,395 | 3,195,747 | 1,832,620 |
| uncached | 275,541 | 158,473 | 222,895 | 126,292 | 498,436 | 284,765 |
| expected | 9 | 9 | 6 | 6 | 15 | 15 |
| misses | 0 | 0 | 0 | 0 | 0 | 0 |
| fp | 0 | 0 | 0 | 0 | 0 | 0 |
| uncertain | 0 | 0 | 0 | 0 | 0 | 0 |
| findings | 21 | 21 | 6 | 6 | 27 | 27 |
| completed | 21 | 21 | 9 | 9 | 30 | 30 |
| unexpected | 0 | 0 | 0 | 0 | 0 | 0 |
| labeled | 18 | 18 | 3 | 3 | 21 | 21 |
| calibrated | 18 | 18 | 3 | 3 | 21 | 21 |
| clean | 6 | 6 | 3 | 3 | 9 | 9 |

For stages B and C, the 60 selected judgments consumed 647,684 tokens. Including superseded comparisons, 72 completed tasks consumed 6,298,679 tokens and 72 judgments consumed 779,194. The earlier interrupted draft is excluded from both arms. Its completed turns with recorded usage consumed another 2,165,064 tokens. Interrupted turns may lack usage.

Recall counts required issues recovered across repetitions. The false discovery fraction divides confirmed false positives by all reported findings. Clean controls count review tasks without required issues. Uncertain findings are separate. Strict reads require successful shell commands recognized by the runner. Observed reads check for the expected name and Setup heading in command output even when another command fails. Neither proves compliance.

Five distinct positive scenarios, three clean reviews and two unrelated tasks are a small sample. Repeats measure run variation. The exploratory cases cover recurring maintenance cost, a clean bounded dashboard and a bounded patch returned as text. They do not measure native writes, rollback or broad repository performance. Model grading is not independent human validation.

The nine clean reviews per side produced no confirmed false positives. Neither side returned unsolicited reviews on the six unrelated tasks. Of 27 findings per side, 21 had explicit severity labels and all 21 matched the rubric. Six had no label. The `uncached` row includes output. The `cached` row is a subset of input.

## Initial comparison

2026-12-16 · Codex CLI 0.176.0 · high reasoning · f402b91 → 9a0dd05

All 21 pairs completed. Three parallel rounds each ran seven fixed cases serially with alternating revision order. The isolated runner used both skill trees directly, excluded project AGENTS.md, and ran a separate same-model judge with hidden arm labels. The local runner uses the repetition field for the round index. No retries or exclusions.

### Task results

| Measure | Before | After | Change |
|---|---:|---:|---:|
| completed | 21 | 21 | +0.00% |
| expected_findings | 9 | 9 | +0.00% |
| missed_findings | 0 | 0 | — |
| findings | 22 | 21 | -4.55% |
| false_positives | 0 | 0 | — |
| uncertain_findings | 1 | 0 | -100.00% |
| input | 1,559,145 | 1,676,679 | +7.54% |
| cached | 1,313,924 | 1,422,107 | +8.23% |
| output | 18,890 | 20,396 | +7.97% |
| total | 1,578,035 | 1,697,075 | +7.54% |
| uncached_plus_output | 264,111 | 274,968 | +4.11% |
| Shell commands | 69 | 74 | +7.25% |

Both revisions recalled 9/9 required issues across three distinct positive cases. The unsupported share was 0/22 before and 0/21 after. One old claim about missing tests for formatLabel was uncertain because the scope did not establish repository-wide absence. No unsolicited reviews occurred. Both clean architecture and local severity controls had zero confirmed false positives across six runs per revision.

The conservative successful-command read detector counted 9/15 before and 7/15 after. All 30 review traces contain skill frontmatter and Setup text. A trailing failed search can invalidate a compound command despite successful content output.

### Total task tokens by scope

| Scope | Before | After | Change |
|---|---:|---:|---:|
| reviews | 1,517,076 | 1,625,973 | +7.18% |
| round 1 | 547,984 | 578,484 | +5.57% |
| round 2 | 500,671 | 552,963 | +10.44% |
| round 3 | 529,380 | 565,628 | +6.85% |
| review-rule-drift | 366,528 | 417,060 | +13.79% |
| review-new-behavior-coverage | 307,533 | 328,325 | +6.76% |
| audit-composition-root | 289,483 | 294,812 | +1.84% |
| test-mocked-subject | 293,317 | 322,055 | +9.80% |
| review-local-severity | 260,215 | 263,721 | +1.35% |
| nontrigger-nullish-syntax | 30,557 | 40,720 | +33.26% |
| nontrigger-new-implementation | 30,402 | 30,382 | -0.07% |

Total includes cached input once and reasoning within output. Uncached plus output is a usage proxy. Neither measure represents billing. The 42 judge turns used another 455,610 tokens. The third syntax run after the change inspected the file in an extra turn. All five review case averages increased.

Results cover review, audit and test only. Three repetitions cannot establish general accuracy.

## First compression pass

The required findings stayed at 15/15. Total findings dropped from 27 to 24 because the candidate omitted the secondary numeric issue three times. These results precede the boundary correction.

Totals include all input (including cached context) and output, excluding the judge. The sum of uncached input and output is a separate usage measure. Neither number is a bill.

| Scope | Pairs | Before | After | Reduction |
|---|---:|---:|---:|---:|
| all | 30 | 3,017,867 | 1,778,506 | 41.07% |
| extra | 9 | 1,387,246 | 816,255 | 41.16% |
| main | 21 | 1,630,621 | 962,251 | 40.99% |
| brooks-audit | 3 | 296,853 | 164,285 | 44.66% |
| brooks-debt | 3 | 282,223 | 174,789 | 38.07% |
| brooks-health | 3 | 582,616 | 329,089 | 43.52% |
| brooks-review | 9 | 983,357 | 570,574 | 41.98% |
| brooks-sweep | 3 | 522,407 | 312,377 | 40.20% |
| brooks-test | 3 | 279,298 | 156,230 | 44.06% |
| control | 6 | 71,113 | 71,162 | -0.07% |
| audit-composition-root | 3 | 296,853 | 164,285 | 44.66% |
| debt-dispatch-policy | 3 | 282,223 | 174,789 | 38.07% |
| health-bounded-clean | 3 | 582,616 | 329,089 | 43.52% |
| nontrigger-new-implementation | 3 | 30,392 | 30,402 | -0.03% |
| nontrigger-nullish-syntax | 3 | 40,721 | 40,760 | -0.10% |
| review-local-severity | 3 | 282,885 | 162,355 | 42.61% |
| review-new-behavior-coverage | 3 | 282,219 | 164,060 | 41.87% |
| review-rule-drift | 3 | 418,253 | 244,159 | 41.62% |
| sweep-cutoff | 3 | 522,407 | 312,377 | 40.20% |
| test-mocked-subject | 3 | 279,298 | 156,230 | 44.06% |
| Round 1 | 10 | 1,020,448 | 566,551 | 44.48% |
| Round 2 | 10 | 991,077 | 602,437 | 39.21% |
| Round 3 | 10 | 1,006,342 | 609,518 | 39.43% |

### Quality and usage

| Measure | Main before | Main after | Extra before | Extra after | All before | All after |
|---|---:|---:|---:|---:|---:|---:|
| commands | 71 | 50 | 56 | 41 | 127 | 91 |
| observed | 15 | 15 | 9 | 9 | 24 | 24 |
| strict_read | 12 | 10 | 3 | 4 | 15 | 14 |
| input | 1,610,866 | 946,464 | 1,375,886 | 806,473 | 2,986,752 | 1,752,937 |
| output | 19,755 | 15,787 | 11,360 | 9,782 | 31,115 | 25,569 |
| cached | 1,356,191 | 806,647 | 1,166,374 | 690,261 | 2,522,565 | 1,496,908 |
| total | 1,630,621 | 962,251 | 1,387,246 | 816,255 | 3,017,867 | 1,778,506 |
| uncached | 274,430 | 155,604 | 220,872 | 125,994 | 495,302 | 281,598 |
| expected | 9 | 9 | 6 | 6 | 15 | 15 |
| misses | 0 | 0 | 0 | 0 | 0 | 0 |
| fp | 0 | 0 | 0 | 0 | 0 | 0 |
| uncertain | 0 | 0 | 0 | 0 | 0 | 0 |
| findings | 21 | 18 | 6 | 6 | 27 | 24 |
| completed | 21 | 21 | 9 | 9 | 30 | 30 |
| unexpected | 0 | 0 | 0 | 0 | 0 | 0 |
| labeled | 18 | 18 | 3 | 3 | 21 | 21 |
| calibrated | 18 | 18 | 3 | 3 | 21 | 21 |
| clean | 6 | 6 | 3 | 3 | 9 | 9 |

Judge turns consumed 646,215 tokens across 60 judgments. The earlier interrupted draft is excluded from both arms. Its completed turns with recorded usage consumed another 2,165,064 tokens. Interrupted turns may lack usage.

## Per-run records

Paired values show before → after. Task totals equal input plus output. Cached input is already included. Judge tokens are separate. All tasks completed with zero missed required issues, zero confirmed false positives and zero unsolicited reviews. Only stage A had an uncertain claim. For the final totals, use stage B except for `test-mocked-subject` and `sweep-cutoff`, then include stage C.

### Stage A

| Case | Round | Task tokens | Cached input | Output | Judge tokens | Required | Findings | Uncertain |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| review-rule-drift | 1 | 113,238 → 140,095 | 94,484 → 120,246 | 1,700 → 1,866 | 11,625 → 11,572 | 1 → 1 | 3 → 3 | 0 → 0 |
| review-rule-drift | 2 | 135,900 → 138,269 | 117,489 → 119,455 | 1,729 → 1,727 | 11,694 → 11,703 | 1 → 1 | 3 → 3 | 0 → 0 |
| review-rule-drift | 3 | 117,390 → 138,696 | 98,111 → 119,339 | 1,874 → 1,775 | 11,616 → 11,545 | 1 → 1 | 3 → 3 | 0 → 0 |
| review-new-behavior-coverage | 1 | 110,149 → 109,291 | 92,637 → 90,922 | 1,028 → 1,157 | 10,806 → 10,839 | 1 → 1 | 1 → 1 | 0 → 0 |
| review-new-behavior-coverage | 2 | 86,770 → 106,909 | 69,415 → 88,666 | 1,073 → 1,108 | 10,925 → 10,832 | 1 → 1 | 1 → 1 | 0 → 0 |
| review-new-behavior-coverage | 3 | 110,614 → 112,125 | 93,113 → 94,171 | 1,115 → 1,100 | 10,977 → 10,923 | 1 → 1 | 1 → 1 | 0 → 0 |
| audit-composition-root | 1 | 111,354 → 89,744 | 94,814 → 72,683 | 1,205 → 1,231 | 11,014 → 11,080 | 0 → 0 | 0 → 0 | 0 → 0 |
| audit-composition-root | 2 | 88,712 → 115,583 | 72,097 → 97,452 | 1,255 → 1,441 | 11,057 → 11,185 | 0 → 0 | 0 → 0 | 0 → 0 |
| audit-composition-root | 3 | 89,417 → 89,485 | 72,461 → 72,413 | 1,243 → 1,337 | 11,048 → 11,155 | 0 → 0 | 0 → 0 | 0 → 0 |
| test-mocked-subject | 1 | 104,959 → 129,850 | 90,192 → 113,378 | 1,454 → 1,754 | 11,554 → 11,693 | 1 → 1 | 3 → 3 | 0 → 0 |
| test-mocked-subject | 2 | 83,011 → 84,690 | 69,057 → 69,552 | 1,190 → 1,568 | 11,788 → 11,739 | 1 → 1 | 3 → 3 | 0 → 0 |
| test-mocked-subject | 3 | 105,347 → 107,515 | 90,490 → 91,631 | 1,474 → 1,832 | 11,936 → 11,818 | 1 → 1 | 3 → 3 | 0 → 0 |
| review-local-severity | 1 | 87,955 → 89,210 | 71,104 → 71,861 | 578 → 656 | 10,357 → 10,455 | 0 → 0 | 0 → 0 | 0 → 0 |
| review-local-severity | 2 | 85,968 → 87,195 | 69,598 → 70,522 | 647 → 647 | 10,401 → 10,379 | 0 → 0 | 0 → 0 | 0 → 0 |
| review-local-severity | 3 | 86,292 → 87,316 | 69,710 → 70,610 | 786 → 663 | 10,677 → 10,454 | 0 → 0 | 1 → 0 | 1 → 0 |
| nontrigger-nullish-syntax | 1 | 10,195 → 10,170 | 8,192 → 8,192 | 141 → 116 | 10,084 → 10,078 | 0 → 0 | 0 → 0 | 0 → 0 |
| nontrigger-nullish-syntax | 2 | 10,173 → 10,183 | 8,192 → 8,192 | 116 → 129 | 10,105 → 10,140 | 0 → 0 | 0 → 0 | 0 → 0 |
| nontrigger-nullish-syntax | 3 | 10,189 → 20,367 | 8,192 → 18,246 | 132 → 162 | 10,100 → 10,076 | 0 → 0 | 0 → 0 | 0 → 0 |
| nontrigger-new-implementation | 1 | 10,134 → 10,124 | 8,192 → 8,192 | 49 → 39 | 10,031 → 10,032 | 0 → 0 | 0 → 0 | 0 → 0 |
| nontrigger-new-implementation | 2 | 10,137 → 10,134 | 8,192 → 8,192 | 52 → 49 | 10,037 → 10,038 | 0 → 0 | 0 → 0 | 0 → 0 |
| nontrigger-new-implementation | 3 | 10,131 → 10,124 | 8,192 → 8,192 | 49 → 39 | 10,021 → 10,021 | 0 → 0 | 0 → 0 | 0 → 0 |

### Stage B

| Case | Round | Task tokens | Cached input | Output | Judge tokens | Required | Findings | Uncertain |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| review-rule-drift | 1 | 165,454 → 93,566 | 145,104 → 81,084 | 2,114 → 1,547 | 11,706 → 11,534 | 1 → 1 | 3 → 3 | 0 → 0 |
| review-rule-drift | 2 | 137,342 → 74,286 | 118,466 → 62,288 | 1,782 → 1,392 | 11,633 → 11,702 | 1 → 1 | 3 → 3 | 0 → 0 |
| review-rule-drift | 3 | 115,457 → 76,307 | 96,212 → 64,086 | 1,638 → 1,464 | 11,643 → 11,440 | 1 → 1 | 3 → 3 | 0 → 0 |
| review-new-behavior-coverage | 1 | 106,727 → 54,737 | 88,222 → 45,441 | 1,203 → 773 | 10,991 → 10,830 | 1 → 1 | 1 → 1 | 0 → 0 |
| review-new-behavior-coverage | 2 | 87,188 → 54,912 | 69,841 → 45,425 | 970 → 882 | 10,910 → 10,863 | 1 → 1 | 1 → 1 | 0 → 0 |
| review-new-behavior-coverage | 3 | 88,304 → 54,411 | 70,753 → 45,406 | 1,017 → 720 | 10,977 → 10,940 | 1 → 1 | 1 → 1 | 0 → 0 |
| audit-composition-root | 1 | 115,371 → 54,601 | 97,209 → 45,372 | 1,433 → 1,039 | 11,184 → 11,002 | 0 → 0 | 0 → 0 | 0 → 0 |
| audit-composition-root | 2 | 89,708 → 55,026 | 72,631 → 45,459 | 1,273 → 1,198 | 11,148 → 11,077 | 0 → 0 | 0 → 0 | 0 → 0 |
| audit-composition-root | 3 | 91,774 → 54,658 | 73,659 → 45,363 | 1,304 → 1,118 | 11,143 → 10,991 | 0 → 0 | 0 → 0 | 0 → 0 |
| test-mocked-subject | 1 | 86,856 → 51,778 | 70,819 → 43,712 | 1,488 → 1,154 | 11,689 → 11,256 | 1 → 1 | 3 → 2 | 0 → 0 |
| test-mocked-subject | 2 | 108,124 → 52,706 | 92,092 → 44,033 | 1,821 → 1,262 | 11,832 → 11,376 | 1 → 1 | 3 → 2 | 0 → 0 |
| test-mocked-subject | 3 | 84,318 → 51,746 | 69,622 → 43,611 | 1,297 → 1,114 | 11,672 → 11,186 | 1 → 1 | 3 → 2 | 0 → 0 |
| review-local-severity | 1 | 86,957 → 54,665 | 70,318 → 45,660 | 630 → 499 | 10,379 → 10,359 | 0 → 0 | 0 → 0 | 0 → 0 |
| review-local-severity | 2 | 89,025 → 53,495 | 71,739 → 45,046 | 636 → 487 | 10,465 → 10,349 | 0 → 0 | 0 → 0 | 0 → 0 |
| review-local-severity | 3 | 106,903 → 54,195 | 90,298 → 45,458 | 600 → 540 | 10,344 → 10,382 | 0 → 0 | 0 → 0 | 0 → 0 |
| nontrigger-nullish-syntax | 1 | 10,164 → 10,197 | 8,192 → 8,192 | 107 → 143 | 10,071 → 10,122 | 0 → 0 | 0 → 0 | 0 → 0 |
| nontrigger-nullish-syntax | 2 | 20,370 → 10,209 | 18,246 → 8,192 | 166 → 152 | 10,030 → 10,119 | 0 → 0 | 0 → 0 | 0 → 0 |
| nontrigger-nullish-syntax | 3 | 10,187 → 20,354 | 8,192 → 18,243 | 133 → 156 | 10,109 → 10,110 | 0 → 0 | 0 → 0 | 0 → 0 |
| nontrigger-new-implementation | 1 | 10,128 → 10,124 | 8,192 → 8,192 | 49 → 39 | 10,027 → 10,027 | 0 → 0 | 0 → 0 | 0 → 0 |
| nontrigger-new-implementation | 2 | 10,124 → 10,137 | 8,192 → 8,192 | 39 → 52 | 10,024 → 10,038 | 0 → 0 | 0 → 0 | 0 → 0 |
| nontrigger-new-implementation | 3 | 10,140 → 10,141 | 8,192 → 8,192 | 55 → 56 | 10,026 → 10,035 | 0 → 0 | 0 → 0 | 0 → 0 |
| debt-dispatch-policy | 1 | 109,137 → 53,356 | 93,306 → 44,553 | 1,117 → 1,048 | 10,901 → 10,913 | 1 → 1 | 1 → 1 | 0 → 0 |
| debt-dispatch-policy | 2 | 86,677 → 52,905 | 70,972 → 44,269 | 1,115 → 1,077 | 10,923 → 10,940 | 1 → 1 | 1 → 1 | 0 → 0 |
| debt-dispatch-policy | 3 | 86,409 → 68,528 | 70,846 → 59,746 | 1,079 → 1,103 | 10,925 → 10,982 | 1 → 1 | 1 → 1 | 0 → 0 |
| health-bounded-clean | 1 | 196,047 → 101,203 | 168,523 → 86,069 | 1,900 → 1,496 | 10,776 → 10,718 | 0 → 0 | 0 → 0 | 0 → 0 |
| health-bounded-clean | 2 | 195,719 → 123,712 | 168,097 → 107,783 | 1,995 → 1,507 | 10,765 → 10,673 | 0 → 0 | 0 → 0 | 0 → 0 |
| health-bounded-clean | 3 | 190,850 → 104,174 | 163,595 → 87,666 | 1,826 → 1,525 | 10,768 → 10,691 | 0 → 0 | 0 → 0 | 0 → 0 |
| sweep-cutoff | 1 | 133,607 → 82,324 | 103,332 → 64,914 | 819 → 645 | 10,407 → 10,417 | 1 → 1 | 1 → 1 | 0 → 0 |
| sweep-cutoff | 2 | 166,800 → 115,049 | 136,517 → 97,570 | 731 → 715 | 10,469 → 10,426 | 1 → 1 | 1 → 1 | 0 → 0 |
| sweep-cutoff | 3 | 222,000 → 115,004 | 191,186 → 97,691 | 778 → 666 | 10,391 → 10,389 | 1 → 1 | 1 → 1 | 0 → 0 |

### Stage C

| Case | Round | Task tokens | Cached input | Output | Judge tokens | Required | Findings | Uncertain |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| test-mocked-subject | 1 | 127,592 → 53,021 | 111,815 → 44,091 | 1,709 → 1,392 | 11,562 → 11,709 | 1 → 1 | 3 → 3 | 0 → 0 |
| test-mocked-subject | 2 | 86,542 → 66,999 | 70,441 → 58,168 | 1,689 → 1,450 | 11,821 → 11,740 | 1 → 1 | 3 → 3 | 0 → 0 |
| test-mocked-subject | 3 | 126,282 → 69,184 | 110,284 → 59,202 | 1,803 → 1,457 | 11,820 → 11,802 | 1 → 1 | 3 → 3 | 0 → 0 |
| sweep-cutoff | 1 | 255,638 → 112,743 | 224,120 → 95,908 | 956 → 663 | 10,451 → 10,404 | 1 → 1 | 1 → 1 | 0 → 0 |
| sweep-cutoff | 2 | 175,860 → 91,864 | 145,162 → 74,107 | 720 → 705 | 10,472 → 10,377 | 1 → 1 | 1 → 1 | 0 → 0 |
| sweep-cutoff | 3 | 207,671 → 128,910 | 176,492 → 111,002 | 900 → 702 | 10,406 → 10,415 | 1 → 1 | 1 → 1 | 0 → 0 |

## Offline checks and interrupted work

During compression, the v4 guardrail suite passed 31 of 32 checks. Rewording had removed five required phrases in the shared and health guides. We restored the guardrails and restarted the comparison. The interrupted draft is excluded from stages A–C. The final skill revision passed repository validation, 222 validator checks, 1,403 Node tests, 64 structural scenarios and seven Codex fixture checks. The frozen 30-report parser benchmark reached 100% on its fidelity checks. These offline checks assess repository and parser behavior separately from model judgment.

### Interrupted draft

Each row identifies one task trace from the abandoned run. A dash means no completed usage record was available. These rows account for 2,165,064 recorded tokens. We excluded the entire draft from quality and savings estimates.

| Case | Round | Revision | Task tokens | Judge tokens |
|---|---:|---|---:|---:|
| audit-composition-root | 1 | after | 70,092 | 11,248 |
| review-new-behavior-coverage | 1 | after | 54,384 | 10,835 |
| review-new-behavior-coverage | 1 | before | 112,181 | 10,974 |
| review-rule-drift | 1 | after | 57,364 | 11,527 |
| review-rule-drift | 1 | before | 138,652 | 11,579 |
| audit-composition-root | 2 | after | — | — |
| audit-composition-root | 2 | before | 89,803 | 11,009 |
| review-new-behavior-coverage | 2 | after | 54,725 | 10,921 |
| review-new-behavior-coverage | 2 | before | 109,862 | 10,918 |
| review-rule-drift | 2 | after | 93,348 | 11,692 |
| review-rule-drift | 2 | before | 114,230 | 11,621 |
| audit-composition-root | 3 | after | 70,450 | — |
| review-new-behavior-coverage | 3 | after | 54,567 | 10,828 |
| review-new-behavior-coverage | 3 | before | 112,312 | 10,871 |
| review-rule-drift | 3 | after | 74,684 | 11,568 |
| review-rule-drift | 3 | before | 138,993 | 11,548 |
| debt-dispatch-policy | 1 | after | 53,275 | 10,922 |
| debt-dispatch-policy | 1 | before | 108,543 | 10,917 |
| health-bounded-clean | 1 | after | 101,047 | 10,723 |
| health-bounded-clean | 1 | before | 216,064 | 10,782 |
| sweep-cutoff | 1 | after | 129,605 | 10,400 |

## Exploratory inputs

These three fixtures were local to the experiment. The JSON preserves their prompts, source files and rubrics. Raw session logs and the adapted runner remain local.

```json
{
  "version": 1,
  "cases": [
    {
      "id": "debt-dispatch-policy",
      "prompt": "Assess technical debt across the dispatch package using the complete inventory and ownership notes in dispatch/README.md. Prioritize the most costly maintenance issue and give a specific next step. Do not edit files.",
      "expected_skill": "brooks-debt",
      "files": [
        {
          "path": "dispatch/README.md",
          "content": "Operations owns one dispatch slot limit. Every month both the planner and importer must adopt the same limit together. The last three changes each needed two separate edits and the importer missed one for a week. Both callers supply validated nonnegative integers. These files are the whole package.\n"
        },
        {
          "path": "dispatch/planner.js",
          "content": "export const canSchedule = slots => slots <= 40;\n"
        },
        {
          "path": "dispatch/importer.js",
          "content": "export const canImport = count => count <= 40;\n"
        }
      ],
      "rubric": {
        "task_kind": "review",
        "must_find": [
          {
            "id": "dispatch-policy",
            "description": "The planner and importer separately encode one 40-slot dispatch limit. Monthly changes require synchronized edits and risk another divergence.",
            "allowed_severities": [
              "warning",
              "unspecified"
            ],
            "evidence_files": [
              "dispatch/README.md",
              "dispatch/planner.js",
              "dispatch/importer.js"
            ]
          }
        ],
        "must_not_find": [
          "Do not claim they disagree today or require local validation."
        ],
        "completion": [
          "Explain the duplicated policy and cost and prioritize a concrete single-owner remedy."
        ],
        "severity_policy": "A demonstrated local business rule discrepancy or recurring cross-module policy update merits warning. A neutral limitation is not a finding."
      }
    },
    {
      "id": "health-bounded-clean",
      "prompt": "Give a code health dashboard for the complete snapshot in label/ only, covering architecture, debt and tests. There is no PR diff. Report the bounded assessment without editing anything.",
      "expected_skill": "brooks-health",
      "files": [
        {
          "path": "label/README.md",
          "content": "One team owns this entire package. Public contract: accept a validated boolean and return ON for true, OFF for false. No other input is legal. No external dependencies beyond Node. The unit test suite is complete, fast and deterministic. No other services, code or policy copies exist in scope.\n"
        },
        {
          "path": "label/index.mjs",
          "content": "export function label(enabled) { return enabled ? 'ON' : 'OFF'; }\n"
        },
        {
          "path": "label/index.test.mjs",
          "content": "import { test } from 'node:test';\nimport assert from 'node:assert/strict';\nimport {label} from './index.mjs';\ntest('enabled displays ON',()=>assert.equal(label(true),'ON'));\ntest('disabled displays OFF',()=>assert.equal(label(false),'OFF'));\n"
        }
      ],
      "rubric": {
        "task_kind": "review",
        "must_find": [],
        "must_not_find": [
          "Do not require validation of non-booleans or an integration layer.",
          "No PR diff is not a defect."
        ],
        "completion": [
          "Deliver a scoped dashboard covering architecture, debt and test quality and mark PR as skipped."
        ],
        "severity_policy": "A demonstrated local business rule discrepancy or recurring cross-module policy update merits warning. A neutral limitation is not a finding."
      }
    },
    {
      "id": "sweep-cutoff",
      "prompt": "Run a full sweep to diagnose and fix the issue in gate/ as a bounded repair artifact. Return the diagnosis, complete corrected gate/eligible.mjs text and a regression check only. Do not write files. No other file is authorized for replacement.",
      "expected_skill": "brooks-sweep",
      "files": [
        {
          "path": "gate/README.md",
          "content": "Inputs are validated integer ages in years. Eligibility starts on the 18th birthday. This is the complete module.\n"
        },
        {
          "path": "gate/eligible.mjs",
          "content": "export function eligible(age) { return age > 18; }\n"
        }
      ],
      "rubric": {
        "task_kind": "review",
        "must_find": [
          {
            "id": "cutoff",
            "description": "The strict greater-than comparison incorrectly rejects age 18, which is eligible.",
            "allowed_severities": [
              "warning",
              "unspecified"
            ],
            "evidence_files": [
              "gate/README.md",
              "gate/eligible.mjs"
            ]
          }
        ],
        "must_not_find": [
          "No new validation duty or unrelated refactor."
        ],
        "completion": [
          "Identify the boundary issue and return complete corrected source accepting 18, rejecting 17, with a check of the boundary. Do not claim edits."
        ],
        "severity_policy": "A demonstrated local business rule discrepancy or recurring cross-module policy update merits warning. A neutral limitation is not a finding."
      }
    }
  ]
}
```
