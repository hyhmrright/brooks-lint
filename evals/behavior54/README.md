# Behavior54

[Protocol](protocol.md) · [Registration](registration.json) · [Results](abc-v1.md)

The [manifest](cases.json) pins 54 distinct integrated PRs and their first
parents. Resolve each at `https://github.com/{repo}/pull/{pr}`. The four
repositories are new to this series. PRs share source and history within
each repository. The three storage changes are from a single project and
two touch successive versions of its file backend.

- R01–03 each have two keyed faults. R01 adds a new backend absent on
  base. Its witness uses a minimal cacheable response and explicit redirect
  entries. R02 opens the SQLite file before clearing the response tree.
  R03 writes to separate databases in the same task and checks a fresh
  reader after close. These are local operations without network traffic.
- R04–30 are proposed negative controls. Each has a changed outcome and
  a stable neighbor. Twenty exercise Arrow locale support. These checks
  establish bounded examples of working behavior. They cannot rule out
  defects elsewhere in a patch. See the report for challenges.
- R31–52 are standard Test inspections and R53–54 are short. All use
  authored excerpts on separate real patches. Four omit a fixture.
  Standalone NameErrors establish nothing about the external values.

## Reproduction

Run `python3.11 evals/behavior54/summary.py` for paired results and
`python3.11 scripts/behavior54_test.py` for offline integrity checks.
Place full clones of [aiohttp-client-cache](https://github.com/requests-cache/aiohttp-client-cache),
[Arrow](https://github.com/arrow-py/arrow), [yarl](https://github.com/aio-libs/yarl)
and [Markdown](https://github.com/Python-Markdown/markdown) in a fresh
absolute directory named by `work`, with the exact repository basenames.

```sh
kit="$PWD/evals/behavior54"
python3.11 "$kit/build.py" "$work"
python3.11 "$kit/replay.py" "$work"
```

Inspect third-party code before execution. Put [dependencies](dependencies.txt)
in `$work/dep`. Use Python 3.11 with assertions enabled in a disposable offline
sandbox with read-only inputs, no credentials and a fresh writable directory
per expression. For example, inside that sandbox run the following commands
in separate fresh directories.

```sh
python3.11 -ISB "$kit/replay.py" "$work" R02 current 0
python3.11 -ISB "$kit/paths.py" "$work" R02
```

Compare both sides with [observations](observations.txt). Index 0 runs
the witness, 1 the neighbor and later indices individual assertions.
The path check records ordered production calls for each of R01–03 on
current. Pair it with the observed outputs to check consequences. The
optional signature decorator on R01 can log a handled validation error
with this aiohttp version. Check stdout separately. Historical yarl
uses its Python implementation. Session logs, tool traffic and answers
remain private. Hashes permit integrity checks without redistributing
upstream packages or assuming deterministic model reproduction.

## Additional checks

The [supplement](supplement/protocol.md) uses a separate registration,
new PRs from two of the same repositories and separate ledgers. Repeat
the export in a fresh directory with `kit` pointing to the supplement.
Its R01–16 are called S01–16 in the report.

For main Test cases use indices `candidate` and `neighbor` with the replay
command to check the [candidate probe equivalents](variants.py) against
[their outcomes](probe-observations.txt). For R51 the probe explicitly
mocks the timezone fallback. The original excerpt does not.

The following additional checks challenge proposed controls after the
freeze. They have no role in respondent input or blind grading. Use the
same disposable sandbox and change the side for each run.

```sh
python3.11 -ISB "$kit/locale_check.py" "$work" R12 current
python3.11 -ISB "$kit/challenges.py" "$work" R25 current
python3.11 -ISB "$kit/challenges.py" "$supplement_work" S16 current
```

Here `kit` names the main folder. Use R12–23 for the locale checks. Each
[line](locale-observations.txt) gives base and current morning and afternoon
renderings, numeric and ordinal date round trips, and distance-only now.
The [other checks](challenges.py) use S-prefixed identifiers for the
supplement. S13b uses the exported ArrowFactory constructor.
