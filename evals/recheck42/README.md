# Recheck42

[Protocol](protocol.md) · [Registration](registration.json) · [Results](abc-v1.md)

Each [case](cases.json) identifies a merged PR at
`https://github.com/{repo}/pull/{pr}`. Use the integrated revision and
its first parent. The six repositories are new to this series. Within
each repository the patches share code.

- R01–04 cover two distinct defects each. The application writes JSON
  and reloads it from disk. Also check old literal records for R01–02.
  R04 compares collection reconstruction with Python pickle semantics.
  These four share one library and exercise wire compatibility and
  restoration. They do not measure database durability or crash recovery.
- R05–06 check one-way JSON export and a default argument respectively.
- R07–24 test specificity. Some changes are low-risk refactors or
  documentation edits in production modules. Others intentionally
  change behavior. Clean means no supported introduced defect in scope.
- R25–42 use distinct PRs with authored test excerpts. R27, R30, R33 and
  R36 omit external data. R41–42 have one assertion each. Strata describe
  supplied workloads. Guide calls show actual secondary reading.

## Reproduction

Place full clones in a new directory named by the shell variable
`work`, using their default directory names. Use
[jsonpickle](https://github.com/jsonpickle/jsonpickle),
[markovify](https://github.com/jsvine/markovify),
[python-frontmatter](https://github.com/eyeseast/python-frontmatter),
[pyflakes](https://github.com/PyCQA/pyflakes),
[wcwidth](https://github.com/jquast/wcwidth) and
[toml](https://github.com/uiri/toml).

```sh
python3.11 evals/recheck42/build.py "$work"
python3.11 evals/recheck42/replay.py "$work"
python3.11 evals/recheck42/summary.py
```

The first two commands export and verify respondent inputs without
importing them. For execution use CPython 3.11.18 with PyYAML 6.0.5,
six 1.17.0, Unidecode 1.4.0 and toml 0.10.2 under `$work/dep`.
Isolate untrusted code from the network, credentials and host files.
Mount kit and exports read-only and use a fresh writable directory
per invocation. Inside that sandbox run
`python3.11 -ISB /kit/replay.py /exports R01 current 0`.
Use base or current, index 0 for witness, 1 for control, then 2 onward
for each separate assertion. Compare [observations](observations.txt).
Keep the [oracle](oracle.json) and all probes outside respondent inputs.

The [ledger](abc-v1.csv) separates blind and audited judgments. The
registration commits to the original kit, guidance, runner and exports.
Raw sessions stay in ignored local storage. Replay verifies the case
material and arithmetic. Service routing, sampling and scheduling
limit reproducibility of the live answers.

Post-run checks are separate from the frozen inputs. Use index
`challenge` for an entry in [challenges.py](challenges.py). For Test,
use `candidate` and `neighbor` to replay the audited C assertion and
stable companion. [Variants](variants.py) express differences from the
registered probes. Equivalent expressions use the original setup and
key. Execute each in a separate disposable sandbox.
