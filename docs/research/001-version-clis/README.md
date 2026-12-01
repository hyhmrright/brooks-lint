# A shared version-mismatch contract for tbump and bumpver

When any configured data target lacks the required version match, the command must exit 1, open no target for writing, and preserve every byte of the data files and the version configuration. The pinned tbump 6.11.0 profile satisfies this contract. The pinned bumpver 2024.1130 profile violates it on two certified inputs. The checker at `ca4bf4225806959f398a4196a62c9e9daadf3aac` abstained on both. These were known examples from the [blind experiment](../001-blind-cli/).

| Input | tbump exit and target write opens | bumpver exit and target write opens |
|---|---|---|
| First file lacks a match | 1, none | 1, none |
| Middle file lacks a match | 1, none | 1, first.txt |
| Last file lacks a match | 1, none | 1, first.txt → middle.txt |
| All three match | 0, tbump.toml → first.txt → middle.txt → last.txt | 0, first.txt → middle.txt → last.txt → bumpver.toml |

The failure runs preserve the configuration bytes for both tools. With the last target missing its match, bumpver leaves the first two files at 2.0.0 and its config at 1.0.0. The exit code alone cannot distinguish this split state from tbump’s unchanged directory. The [machine-readable results](results.json) record the command arguments, diagnostic, ordered mutations and before/after hex for all four files on all eight runs, including the successful TOML serialization.

The [staged bumpver repair](../001-bumpver-staged/) rechecks both original witnesses against the repaired release and also exercises a mismatch in the configuration itself.

## Reproduce

Use a full Git checkout, POSIX CPython 3.11, Node.js and Lean 4.19.0 on PATH. The Linux Node 22 job runs this offline command:

```sh
python3.11 -I -B docs/research/001-version-clis/replay.py
```

Replay checks the preserved distributions and dependencies, restores the frozen checker from Git, installs the current skill in a temporary directory, then passes the same [contract](contract.json) to the installed checker for both releases. It compares fresh [CLI observations](../001-blind-cli/replay.py) with the frozen commit’s observations. It checks the emitted certificates against their committed bytes, restates the obligations independently, inspects the axiom dependencies and checks that the executable Lean models reproduce all eight exit codes, first failing targets, write traces and final byte snapshots. The proof replay also checks both initial bumpver configurations against the actual fixture bytes.

## Evidence linking source, model and execution

- **tbump 6.11.0.** In the released package, `cli.bump` changes the parsed TOML document in memory. `Executor.__init__` queues the config action and calls `FileBumper.get_patches` to build the complete patch list. A literal target with no matching line raises `CurrentVersionNotFound` during that call. Only `Executor.run` executes the queued actions. The [certificate](tbump.lean) quantifies over any modeled disk and target list containing a rejected target. It proves exit 1, an empty write trace and equality of the entire final and initial disk, which includes the config. [Release distribution](https://pypi.org/project/tbump/6.11.0/)
- **bumpver 2024.1130.** In `v2rewrite.py`, `iter_rewritten` reads and validates one file before yielding its replacement. `rewrite_files` opens that file for writing before asking for the next one. Under the recorded configuration the data files precede the config. The [certificate](bumpver.lean) checks two concrete executions and the config bytes left behind. Its target matcher models the two line contents used in those witnesses. [Release distribution](https://pypi.org/project/bumpver/2024.1130/)

Both tools use the exact 1.0.0 → 2.0.0 invocations and TOML fixtures from the blind study. Target paths are distinct literal names for regular single-line UTF-8/LF files, separate from the config. The profiles assume successful I/O, a single writer and the recorded isolated interpreter, with hooks and VCS operations disabled. A “mismatch” means the respective tool's configured search rejected the target. Arbitrary globs, alternative matchers or a different serializer require separate analysis. Matching a release artifact identifies the reviewed implementation; the correspondence between Python and the Lean model is based on source review and runtime comparisons.

A downstream project with these exact inputs and requirements can gate on the tbump certificate or on a reproduced bumpver witness. This extension adds regression coverage for two known programs. The earlier blind coverage estimate for unfamiliar programs remains unchanged.
