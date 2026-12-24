# Storage48

[Protocol](protocol.md) · [Registration](registration.json) · [Results](abc-v1.md)

The [manifest](cases.json) pins each integrated PR and its first parent.
Resolve a PR at `https://github.com/{repo}/pull/{pr}`. All five repositories
are new to this series. Cases share production code within a repository.

- R01–04 cover seven keyed mechanisms. R01 checks row effects, a migration
  journal and timestamps on reopen. R02 reads SQLite schema flags after
  creation, lookup and insert. R03 rewraps a function with a disk cache.
  R04 reopens separate pickle entries after cleanup. Its witness fixes
  directory enumeration order to one allowed order. No crash or concurrent
  writer testing. The base can lack the feature entirely.
- R05–28 are specificity controls. The executable AST matches after removing
  docstrings. Both revisions also pass the same two smoke checks. Those
  checks need not exercise the changed lines. Metadata and examples can
  differ. These controls are easier than behavior-changing clean patches.
- R29–46 are standard inspections and R47–48 are short. All excerpts are
  authored for distinct real PRs. Four omit external fixtures. Their
  standalone NameErrors give no evidence about those fixtures.

## Offline checks

Run `python3.11 evals/storage48/summary.py` for paired results and
`python3.11 scripts/storage48_test.py` for integrity and threshold tests.
For independent replay, place full clones of
[sqlite-utils](https://github.com/simonw/sqlite-utils),
[cachier](https://github.com/python-cachier/cachier),
[toolz](https://github.com/pytoolz/toolz),
[joblib](https://github.com/joblib/joblib) and
[sqlitedict](https://github.com/piskvorky/sqlitedict)
in a fresh absolute directory named by `work`. The exporter uses Python
sources and Cachier version.info, preserving the unexpanded toolz version
blob to exclude archive metadata.

```sh
kit="$PWD/evals/storage48"
python3.11 "$kit/build.py" "$work"
python3.11 "$kit/controls.py" "$work"
python3.11 "$kit/replay.py" "$work"
```

Inspect third-party code before execution. Use a disposable offline sandbox
with fresh writable working directory **per expression**, read-only inputs
and no credentials. For example inside that sandbox run
`python3.11 -ISB "$kit/replay.py" "$work" R01 current 0`.
Put dependencies under `$work/dep` using [the recorded versions](dependencies.txt).
Use SQLite with STRICT, FTS4 and FTS5. Compare both sides with
[observations](observations.txt). Index 0 runs the witness, 1 the nearby
control, and later indices run individual supplied assertions. The ledger
counts respondent tokens including cached input and excludes grading.
Local private evidence includes session logs, tool traffic and answers.
The hashes bind those inputs and answers without distributing upstream
packages or claiming deterministic model reproduction.

Use indices `candidate` and `neighbor` on R29–48 for the audited C
probe and control. [Variants](variants.py) records equivalent checks
where the answer differed from the offline oracle. These checks were
added after grading and are outside the frozen kit.
