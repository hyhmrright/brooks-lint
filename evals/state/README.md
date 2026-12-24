# State12

[Results](abc-v1.md) · [Ledger](abc-v1.csv) · [Protocol](protocol.md) · [Registration](registration.json)

The [manifest](cases.json) links the integrated PRs and pins first parents.
The source histories are new to this series. Ten patches are from TOML Kit
and two from Faker. These are selected challenges, with related patches
and shared history inside each repository. They cannot estimate prevalence.
Full production packages include comments. No upstream tests or discussion
were provided. The six Test excerpts were written for this study.

## Checking the inputs

Use trusted full clones of python-poetry/tomlkit and joke2k/faker named
tomlkit and faker under a fresh ignored directory WORK. Run from the root.

```sh
python3 evals/state/build.py "$WORK"
python3 evals/state/replay.py "$WORK"
python3 evals/state/summary.py
python3 scripts/state_test.py
```

The first command exports sources. The second verifies every registered
input without importing upstream code. The remaining commands only need
this checkout. For a single offline probe, inside a disposable Python 3.11
sandbox with no credentials, network, writes or child processes, run
`python3.11 -ISB evals/state/replay.py "$WORK" S01 current 0`.
This executes upstream code. Start a fresh interpreter for each observation.
Index 0 selects the witness, 1 the neighbor, then each assertion separately.
[Observations](observations.txt) list base then current. Missing names stand
for withheld evidence. Keep these results, the [key](oracle.json), all other
cases and grading instructions outside each diagnostic session.

## Control boundaries

- S02 changes only forwarding of fold from two wrappers into their standard
  constructors. Both possible values were checked for both types. All other
  arguments remain unchanged.
- S04 adds a rejection predicate limited to case variants of two special
  tokens after sign handling. All 48 signed and unsigned spellings were
  checked. The six lowercase forms remain valid, as does an uppercase exponent.
- S06 narrows the result of the date factory. The datetime subclass now
  reaches rejection. A plain date still succeeds and non-date results
  already took the error branch. The parser itself did not change.

Clean means no introduced correctness finding in this production delta
under the Python 3.11 contracts. It carries no guarantee for the full package.
S05 specifically measures observable stream coupling across proxy.py and
generator.py. The change to random state is reproducible. Whether to
guarantee isolation is a product decision.
