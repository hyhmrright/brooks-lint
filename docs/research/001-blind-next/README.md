# Fourth 001 holdout: two downstream contracts on four unfamiliar CLIs

The checker frozen at `c49d5a3` abstained on every new project. Eleven of the
twelve adversarial native runs changed at least one named target. All four
normal controls exited 0 and updated all three files to the preregistered
bytes. The [prediction seal](https://github.com/hyhmrright/brooks-lint/commit/2cfbe3eed97daab0a2fbca3156a277c473658d0d)
was pushed before the first native invocation.

| Downstream contract | Conclusive projects / tested | Verified | Counterexample | Abstained | Bad runs with writes / tested | Bad runs with wrong exit |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Required old version in every named file | 0/2 | 0 | 0 | 2 | 6/6 | 6/6 |
| All named inputs exist before writing | 0/2 | 0 | 0 | 2 | 5/6 | 0/6 |

The observed count of projects incorrectly marked verified despite a write is
zero for each contract. Each has **zero verified projects**. A false-pass rate
among verified projects therefore cannot be estimated. The frozen archive
routes accept reviewed releases; both version tools also went through the
general source route. It refused sedeuce's entry module initialization/imports
and PythonSed's entry module size. All six probes stopped before Lean, so this
holdout produced no new certificates. [Raw checker reports](predictions.json).

## Observed behavior

A, B and C denote the named first, middle and last targets. Each cell lists
the exit code and the targets touched, in order. For sedeuce, each listed path
was removed and opened for writing. For PythonSed, each appeared in two
rename events. For the other tools each denotes one write open.

| CLI | A invalid | B invalid | C invalid | All valid |
| --- | --- | --- | --- | --- |
| sedeuce 0.1.1 | 0, B C | 0, A C | 0, A B | 0, A B C |
| PythonSed 2.1.post0 | 0, A B C | 0, A B C | 0, A B C | 0, A B C |
| ssort 0.13.0 | 1, B C | 1, A C | 1, A B | 0, A B C |
| reorder-python-imports 3.14.0 | 1, none | 1, A | 1, A B | 0, A B C |

Both sed tools were asked to replace 1.0.0 with 2.0.0 in three files.
PythonSed also renamed the mismatched target although its final bytes stayed
identical. ssort reordered dependent Python statements in both present files
and diagnosed the missing input. reorder-python-imports stopped with a
FileNotFoundError at the first missing path after sorting preceding imports.
All three positions produced exit 1 for both Python rewriters, concealing
five partial updates from a gate that only checked the exit code.
[Ordered events, exact argv, diagnostics and before/after hex or absence](results.json).

## Gate decision

For an integration that requires either downstream contract, enforce the
three failure-position tests on real isolated files, including both mutation
events and byte snapshots. All four sampled invocations fail that gate.
The first-missing case alone would incorrectly approve reorder-python-imports.
For a previously certified exact release and profile, require its source-bound
certificate and native replay within its documented assumptions. For a new
tool, keep the checker optional and send abstentions to native tests or
review. This purposive sample includes two sed implementations and supports
no population-wide accuracy estimate. These downstream requirements can be
stricter than the tools' documented purposes.

## Reproduce offline

From a full Git checkout with CPython 3.11 on POSIX:

```sh
python3.11 -I -B docs/research/001-blind-next/replay.py
```

The command verifies the [protocol](protocol.md), [samples](samples.py),
[predictions](predictions.json) and [wheel hashes](lock.json) against the seal.
It extracts the checker from the frozen Git revision and runs each real console
entry in a fresh directory with only the vendored distributions and Python's
standard library on its import path. The shared CPython audit hook records
named target mutations in observed order; independent byte snapshots include
absence. Sixteen native rows and both coverage tables must equal the committed
evidence. Coverage counts projects once, irrespective of probes or file positions.

The [reorder-python-imports follow-up](../001-reorder-python-imports/README.md) checks the two partial writes and the repaired preflight on these same inputs.

The [ssort follow-up](../001-ssort/README.md) checks the original continue-on-error behavior and the repaired all-input preflight against the same paths and bytes.

The [sedeuce follow-up](../001-sedeuce/README.md) replays the original delete/write counterexample and the staged repair on the sealed version fixtures.
