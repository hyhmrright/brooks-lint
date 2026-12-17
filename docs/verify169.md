# Verify 169 — probe before drafting

This opt-in experiment changes no shipped skill, score, weight or release setting.
It tests a host with an inventory of direct assertions. The inventory is manual.
The host runs the frozen extended and checksum probes before the first prompt,
drops caught edits, sends only supplemental tuples as classified history and
locks the replay including those tuples. Empty evidence stops this workflow for
manual review. That outcome earns neither a score nor a successful receipt.

## Design

The discovery and adjudication modules were unchanged from Verify 168.
Before selecting projects the SHA-256 values for verify166-probes and
verify168-review were respectively
`b509ada67a19a545a3c5afaf92b8496d021df08d6c8f6d4e6a79f28968a7410a` and
`151e56ce9167cfac6e5cc9fda26089998a65b4d04e0ed56c8c7f08eb0de74333`.
The original preflight hash was
`1ef9256c015364fa263f51d81fdf0386ee7573c20b9dfb9727e6eeca093af28d`.
The block follow-up changed serialization and prompting after observing
calculator errors. It reuses the same locks. Treat it as development evidence.

[Panel](../scripts/verify169-panel.mjs) pins upstream commits and SHA-256
for every original file. Each reviewer received unchanged blobs in an
isolated read-only session. No project code was executed. The two new live
cases were selected for compatibility with single-integer Boolean replay.

- Braintree card-validator covers the final Luhn sum decision through the
  entire supplied card-number test file. Normalization, invalid lengths,
  skip flags and default UnionPay can mask the decision. Fourteen distinct
  observable sums constrain the predicate. The 1–171 interval bounds weighted
  sums and does not prove reachability of every sum through every card type.
- SymPy covers both direct parity assertions in test_diophantine.py for
  nonnegative inputs through 32. Indirect solver tests could catch changes.
- Moment repeats the known failure with both original test files from the
  start. Out-of-range integer controls also veto edits. This is a regression.
- Undici is a new offline negative control. The original WebSocket tests cover
  every legal window size, adjacent failures and larger invalid values.
  No edit survives. The hold is excluded from live denominators.

Brief independently uses generated paths. Early receives preflight evidence
before drafting. Block supplies the same evidence as a JSON header followed
by literal source, matching the calculator CLI. Only Brief is unseeded.
The assisted arms test independent verification of supplied evidence.
The reference is the frozen probe set, not exhaustive defect ground truth.

## Three rounds per case

| Arm | Strict | Probe vectors in body | Scores by case, identical each round | Total tokens | Uncached |
| --- | ---: | ---: | --- | ---: | ---: |
| Brief | 6/9 | 3/21 | 99, 95, 100 (last rejected) | 1,244,655 | 161,083 |
| Early | 9/9 | 21/21 | 89, 85, 90 | 1,661,978 | 172,264 |
| Block | 9/9 | 21/21 | 89, 85, 90 | 803,105 | 182,219 |

On the two new projects alone Brief passed 6/6 but retained only 3/15.
Early and Block each passed 6/6 and retained 15/15. Block used 532,023
tokens against 767,726 for Brief. Every submitted example survived scoped
replay. This says little about indirect coverage or qualitative false positives.

Total counts include cached inputs, output, rejected answers and repeated
calculator calls. No session was retried. Early's JSON-only input led to 12
failed calls expecting literal source. Block had zero such failures. Block
reduced total tokens by 35.5% against Brief while uncached tokens rose 13.1%.
All 27 sessions cost 3,709,738 tokens together, including both assisted arms
(2,465,083). The follow-up cannot retroactively lower the first run's cost.

[Tests](../scripts/verify169.test.mjs) compare pre-draft groups with full
supplemental discovery across the historical Verify 166 panels. Historical
62/62, 58/58 and 111/111 are offline regressions, separate from live recall.
Run `node scripts/verify169-results.mjs` to replay the pinned receipts.
Collection uses the opt-in Verify 162 runner with suite `trial`, separate
roots under `_workspace/verify169/<arm>`, original checkouts and locks from
`trial(arm).map(p=>freezeReplay(p.config))`. Collect all arms with
`node scripts/verify169-results.mjs collect` only after preserving raw traces.

Keep the PR in draft. In each new project only one obligation has isolated
evidence. A mixed edit leaves a second obligation unresolved every round.
Group scores remain provisional. Freeze Block before a new independent panel,
check indirect caller coverage and independently adjudicate mixed edits before
considering any scoring change.
