# Integration holdout at a336f42

Both previously untested wheels received `unverified`. Version-mismatch
coverage was 0/1 (repren 2.0.0), missing-input coverage 0/1 (autopep8 2.3.2).
Zero tools were verified and zero observed partial updates received approval.
The precision of a positive verdict cannot be estimated. No Lean certificate
was produced. The [protocol](protocol.md), [wheel hashes](lock.json) and
[predictions](predictions.json) were pushed in 1d3f9a0 before native execution.

| Native CLI profile | Invalid first / middle / last: exit code (named target events) | Valid control |
|---|---|---|
| repren, sealed bare paths | 1 (0), 1 (0), 1 (0) | Failed, exit 1 and unchanged bytes |
| autopep8, sealed paths | 1 (2), 1 (1), 1 (0) | Exit 0, all three formatted |
| repren, exploratory subdirectory paths | 0 (4), 0 (4), 0 (4) | Exit 0, all three replaced |

repren tried to create an empty parent directory in the sealed profile. Its
failure runs are inconclusive for mismatch handling. Prefixing targets with
`data/` enabled the success control and exposed two changed targets on
every mismatch. This follow-up adds no blind project. autopep8 deduplicates
paths through a Python set, so real mutation order varied between initial
observations. Replay fixes the child interpreter hash seed at 0, disables
site packages and unsafe path prepending, and checks that specific trace.
Target byte snapshots and ordered mutation events are in [results.json](results.json).
The downstream contracts concern named targets on a stable filesystem.

From a full Git checkout on POSIX with CPython 3.11:

```sh
python3.11 -I -B docs/research/001-blind-integration/replay.py
```

The command checks the sealed inputs and audit hook, extracts the frozen
checker, compares predictions, and compares twelve fresh runs against the
record. The subject wheels and pycodestyle dependency are included for
offline replay.
