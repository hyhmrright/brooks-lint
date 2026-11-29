# Punch 2.0.0 and the version-record counterexample

Punch 2.0.0 can print a mismatch warning on the very first target, update
`punch_version.py`, and return success. A consumer that uses the exit status as
its release gate would see a successful major bump with all three data files
still at their input versions. The [contract](../001-version-clis/contract.json)
requires exit 1 and zero writes when a required version pattern fails to match.

| Input to `punch --part major` | Original exit | Original write order | Staged exit | Staged write order |
| --- | ---: | --- | ---: | --- |
| First target mismatches | 0 | record | 1 | none |
| Middle target mismatches | 0 | first → record | 1 | none |
| Last target mismatches | 0 | first → middle → record | 1 | none |
| All match | 0 | first → middle → last → record | 0 | first → middle → last → record |

Here the data files are `first.txt`, `middle.txt` and `last.txt`. The record
starts at 1.0.0 and ends at 2.0.0 on every original run. The configuration
`punch_config.py` and the record are monitored separately. The configuration
remains byte-identical throughout. On successful runs the staged and upstream
implementations produce identical final bytes for all five files.
[Machine-readable exits, traces and hex snapshots](results.json).

## Reproduce offline

From a full repository checkout on Linux x86_64 or macOS arm64, put Git, Node,
CPython 3.11 and Lean 4.19.0 on PATH and run:

```sh
python3.11 -I -B docs/research/001-punch/replay.py
```

The command rebuilds the staged source distribution from the [vendored upstream
release](../001-blind-four/distributions/) and [two-module patch](staged.patch),
checks the pinned archive and runtime dependencies, installs the skill in a
temporary directory, and runs the original and staged CLIs in fresh fixture
directories. CPython audit hooks record mutation attempts on the five named
paths, including write opens that could leave identical final bytes. Each native
row becomes a Lean proposition over the input bytes, exit, first mismatch, write
order and final bytes. All eight concrete propositions reduce without axioms.

The checker frozen at `318611238d583af234262fcf5a6fbdd6cbbe3571` returns
`unverified` for both distributions. The new checker binds each reviewed
archive and its dependencies by digest to a hand-reviewed Lean model. On the
original, its [counterexample](original.lean) proves that a first-file mismatch
changes the version record even when no data file has been written. In the
[repair](repair.lean), each updater prepares its replacement in memory. A
mismatch exits before VCS start, the first data write, or the version-record
write. The general theorem covers any finite target list and pure patch
functions. Any mismatch implies exit 1, an empty write trace and equality of
the entire modeled disk. The replay checks the universal statements' types
and Lean axiom dependencies in addition to the concrete runs.

## Gate scope

Use the result for the pinned archives and the reviewed CLI profile. The real
runs use regular, distinct files, the sealed major-version serializer and no
VCS or hooks. The model represents its two fixture inputs as complete text
lines. Source-to-model correspondence is manually reviewed and checked on these
eight observed executions. Other serializers, executable configuration with side
effects, concurrent edits and I/O failures during commit require separate
evidence. Changed archive bytes or runtime dependencies yield `unverified`.
