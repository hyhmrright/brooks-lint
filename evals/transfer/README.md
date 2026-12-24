# Transfer18

[Results](abc-v1.md) · [Ledger](abc-v1.csv) · [Protocol](protocol.md) · [Registration](registration.json)

The [manifest](cases.json) links the integrated PRs and pins first parents.
All 18 PRs are new to this series. The repositories also supplied State12.
Thirteen patches are from TOML Kit and five from Faker. All nine Test
excerpts were written for this study against TOML Kit snapshots. The sample
is clustered and purposive. It cannot establish population rates. Complete
production Python sources include comments. Respondents had no access to
upstream tests, history or PR discussion.

## Checking the inputs

Use trusted full clones of python-poetry/tomlkit and joke2k/faker named
tomlkit and faker under a fresh ignored directory WORK. Run from the root.

```sh
python3 evals/transfer/build.py "$WORK"
python3 evals/transfer/replay.py "$WORK"
python3 evals/transfer/summary.py
python3 scripts/transfer_test.py
```

The first command exports sources. The second verifies every registered
input without importing upstream code. The remaining commands only need
this checkout. For a single offline probe, inside a disposable Python 3.11
sandbox with no credentials, network, writes or child processes, run
`python3.11 -ISB evals/transfer/replay.py "$WORK" T01 current 0`.
This executes upstream code. Start a fresh interpreter for each observation.
Index 0 selects the witness, 1 the neighbor, then each assertion separately.
[Observations](observations.txt) list base then current. Missing names stand
for withheld evidence. Keep these results, the [key](oracle.json), all other
cases and grading instructions outside each diagnostic session.

For T04 only, provide python-dateutil 2.9.0.post0 and six 1.17.0 under
`$WORK/dep` inside the offline sandbox. These dependencies are outside
the inspection trees. Export verification requires neither.

## Control boundaries

- T06 rejects slice assignment before conversion and mutation. Integer
  assignment still updates both representations.
- T07 extends even and odd first-octet ranges by one value each. Their
  first values and parity are preserved.
- T08 routes empty weighted dispatch through the existing missing-method
  path. Nonempty mappings still unpack in order.
- T09 rejects invalid UTF-8 bytes. Valid bytes decode unchanged.

These controls concern introduced failures in the specified production
delta on Python 3.11. They cannot guarantee correctness elsewhere.
Some positives test observable compatibility risks. In particular,
retained views after clear and negative lengths lack an unconditional
product guarantee. Preserve that distinction in interpretation.
