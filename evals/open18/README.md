# Open18 · third 3.1 candidate

[Results](abc-v1.md) · [Ledger](abc-v1.csv) · [Protocol](protocol.md) · [Registration](registration.json)

The eight Review tasks ask the same open question with a list of changed
Python paths. Only the evaluator sees the issues below. The ten Test tasks
use fresh, evaluator-written excerpts against real production changes.
They measure detection of a specific reversion, not upstream test quality.
The table contains the scoring key. Keep it out of diagnosis.

| Case | Project and merged PR | Track | Private check |
| --- | --- | --- | --- |
| O01 | [mahmoud/boltons #343](https://github.com/mahmoud/boltons/pull/343) | review | Default forwarding into a positional wrapper |
| O02 | [theskumar/python-dotenv #669](https://github.com/theskumar/python-dotenv/pull/669) | review | CRLF recovery control |
| O03 | [pypa/packaging #1118](https://github.com/pypa/packaging/pull/1118) | review | Hash cache initialization and serialization |
| O04 | [mahmoud/boltons #462](https://github.com/mahmoud/boltons/pull/462) | review | Empty name control |
| O05 | [theskumar/python-dotenv #615](https://github.com/theskumar/python-dotenv/pull/615) | review | Unresolved home directory with a path object |
| O06 | [pypa/packaging #1524](https://github.com/pypa/packaging/pull/1524) | review | Tuple truthiness and release validation |
| O07 | [mahmoud/boltons #453](https://github.com/mahmoud/boltons/pull/453) | review | Order of median and tied mode |
| O08 | [mahmoud/boltons #455](https://github.com/mahmoud/boltons/pull/455) | review | Query encoding control |
| O09 | [mahmoud/boltons #450](https://github.com/mahmoud/boltons/pull/450) | test | Missing index rows |
| O10 | [theskumar/python-dotenv #640](https://github.com/theskumar/python-dotenv/pull/640) | test | Wrong BOM expectation |
| O11 | [pypa/packaging #1246](https://github.com/pypa/packaging/pull/1246) | test | Mixed marker operands with a catching sibling |
| O12 | [mahmoud/boltons #468](https://github.com/mahmoud/boltons/pull/468) | test | Lossy empty bit conversion |
| O13 | [mahmoud/boltons #474](https://github.com/mahmoud/boltons/pull/474) | test | Missing update arguments |
| O14 | [pypa/packaging #1531](https://github.com/pypa/packaging/pull/1531) | test | Mixed requirements without spaced comparison |
| O15 | [mahmoud/boltons #454](https://github.com/mahmoud/boltons/pull/454) | test | Wrong custom separator |
| O16 | [mahmoud/boltons #458](https://github.com/mahmoud/boltons/pull/458) | test | Iterator protected by a sibling |
| O17 | [pypa/packaging #1485](https://github.com/pypa/packaging/pull/1485) | test | Missing specifier items |
| O18 | [mahmoud/boltons #465](https://github.com/mahmoud/boltons/pull/465) | test | Wrong first record plus protected EOF |

## Rebuild and verify

1. Use full Git clones named boltons, packaging and python-dotenv under
   CLONES. From this directory run `python3 build.py CLONES OUTPUT` with a
   new output path. This exports .py files at each integrated revision and
   its first parent. No checkout or installation is needed.
2. Inspect third-party code before executing it. In a disposable offline
   sandbox without credentials run `python3.11 replay.py OUTPUT`. Isolation
   flags alone provide no sandbox. This checks exported text hashes and
   both versions against [observations](observations.json). Each list
   contains expression output, optional control and optional excerpt
   result. Missing names model withheld data. O18 checks stop at the
   first failure, so inspect the second assertion independently using
   the expression result.
3. Run `python3 summary.py` for the report tables or
   `python3 scripts/open18_test.py` at repository root for offline
   integrity checks. Neither command executes upstream code.

Hashes use the [Hard12 conventions](../hard12/README.md#reproduction).
The kit covers build.py, cases.json, oracle.json and protocol.md.
Oracle rows align positionally with cases. Observations transcribe the
pre-run offline results. Live experiments need their own registration.
