# Holdout32

[Protocol](protocol.md) · [Registration](registration.json) · [Results](abc-v1.md)

The [manifest](cases.json) contains 32 distinct PRs. Resolve each as
`https://github.com/{repo}/pull/{pr}`. Compare the integrated revision
against its first parent. These are new repositories relative to the
previous suites, with multiple related changes per repository.

* H01–04 cover retained state. H01 and H02 use disk-backed storage,
  H03 and H04 exercise process-local state. H04 has one root cause.
* H05–16 are candidate negative controls. A correct fix can be a
  negative control for newly introduced defects.
* H17–32 are separate changes with authored Test excerpts. The first
  fourteen contain multiple assertions. The last two contain one each.
  The strata measure inspection workloads. Multiple assertions alone
  do not establish multiple responsibilities.

## Offline reproduction

Use trusted local clones of [DiskCache](https://github.com/grantjenks/python-diskcache),
[Funcy](https://github.com/Suor/funcy) and [Schedule](https://github.com/dbader/schedule)
named python-diskcache, funcy and schedule in a fresh work directory.
Run from the checkout with Python 3.11.

```sh
python3.11 evals/holdout/build.py "$work"
python3.11 evals/holdout/replay.py "$work"
python3.11 evals/holdout/summary.py
```

The first two commands export and verify all respondent inputs without
importing them. For executable replay use a disposable offline sandbox
with no credentials and a fresh writable working directory per invocation.
Mount the exports and kit read-only. For example, inside that sandbox run
`python3.11 -ISB /kit/replay.py /exports H01 current 0`.
Use base and current, index 0 for the witness, 1 for the control, then
2 onward for each assertion. Compare to [observations](observations.txt).
Missing fixture names stand for unavailable data. Keep the
[answer key](oracle.json), observations, metadata and source history
outside all respondent sessions.

The [ledger](abc-v1.csv) preserves anonymous adjudication alongside the
source audit. Costs include cached input and excluded cases, and exclude
judging. Model aliases and scheduling prevent exact live replication.
Raw outputs and session logs remain in the ignored run directory.
