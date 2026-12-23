# brooks-lint 3.0 · Codex results

**22 of 22 target decisions were correct.** Codex found the specified issue in all 11 positive cases and raised no target false alarms on 11 controls. The previous revision also got these decisions right. The difference showed up in scoring, evidence and token use.

- **Health** incorrectly deducted points for empty test inventories in 9 of 10 cases at `60650ab` and 0 of 10 at `381b159a`. All five cases with an open defect still showed a warning. A full score can coexist with an outstanding defect.
- **Verify** produced results that replayed independently in Lean on all three cases. For example, a contract included 5 while the implementation required `n < 5`. The checker previously stopped at an unsupported expression. It now returns 5 as a counterexample.
- **Test** produced two final reports that matched the checked output, including the cutoff and endpoint evidence.

## The same 12 cases across five revisions

Each row covers two cases per skill. The last column counts input tokens excluding cache hits, plus all output tokens. Total includes cached input. Neither measure predicts a bill.

| Revision | Correct targets | Total tokens | Uncached input + output |
|---|---:|---:|---:|
| fe73951 | 12/12 | 964,117 | 107,345 |
| c60b06c | 12/12 | 1,160,027 | 120,823 |
| e1e89bf | 12/12 | 909,546 | 99,152 |
| 60650ab | 12/12 | 750,149 | 93,718 |
| 381b159a | 12/12 | 839,376 | 86,341 |

Against the first revision, total tokens fell 12.9% and uncached input plus output fell **19.6%**. Against the preceding revision, total tokens rose 11.9% while uncached input plus output fell 7.9%. Verify used more tokens than at baseline.

| Skill | Uncached input + output at fe73951 | At 381b159a | Change |
|---|---:|---:|---:|
| Verify | 12,185 | 13,989 | +14.8% |
| Test | 25,408 | 15,388 | -39.4% |
| Review | 10,478 | 9,506 | -9.3% |
| Health | 26,036 | 19,278 | -26.0% |
| Audit | 18,723 | 15,931 | -14.9% |
| Debt | 14,515 | 12,249 | -15.6% |

## What the replay measured

The [tested revision](https://github.com/hyhmrright/brooks-lint/commit/381b159a) has the same six skill trees as 3.0.0. The panel included the original 12 plus eight Health cases, one Review input boundary and one Verify range. Each case ran once on Codex CLI 0.179.0 with gpt-6.3-astra at medium effort. A manual review checked the predefined mechanism and consequence in each answer and checked controls for unsupported claims about that target. No retries or model judges were used.

The 22 cases include related variants and deliberately revisit known weaknesses. The counts cover only the specified targets. Other findings, repositories, agents and repeated runs can differ. The 12-case comparison is a subset of the 22. The baseline is a development commit, not a 2.2.0 benchmark.
