# reorder-python-imports 3.14.0: a failed read after successful writes

With `--exit-zero-even-if-changed first.py middle.py last.py`, the upstream
CLI opens, reorganizes and writes each changed file before opening the next
one. A missing input raises FileNotFoundError and the process exits 1. Its
exit status alone cannot tell a caller which earlier inputs were rewritten.

| Case | Upstream exit | Upstream write-open order | Repair exit | Repair write-open order |
| --- | ---: | --- | ---: | --- |
| first.py missing | 1 | none | 1 | none |
| middle.py missing | 1 | first.py | 1 | none |
| last.py missing | 1 | first.py → middle.py | 1 | none |
| All present | 0 | first.py → middle.py → last.py | 0 | first.py → middle.py → last.py |

Every present file initially contains `import sys\nimport os\n`. A rewrite
produces `import os\nimport sys\n`. All bytes after a missing path in the
argument list stay unchanged, and the missing path stays absent. The
[results](results.json) record every input and output as hex (null for
absence), independently observed write opens, exact argv, exit and diagnostic.

## Contract and evidence

The [contract](contract.json) requires exit 1 and zero target writes when
any explicitly named input is absent. The [upstream certificate](original.lean)
gives separate middle- and last-missing witnesses including the changed
prefix and final bytes. The [local patch](staged.patch) checks existence
before the first call to the existing file-rewrite loop. A failed stat takes
the existing uncaught-exception exit path. The [repair certificate](repair.lean)
proves that for any modeled disk and any finite list containing an absent
path, the result is exit 1, an empty write trace and the original disk.
The proof uses the existing sequential preflight model; the replay checks
the concrete successful import transformation independently.

The frozen checker at `9b5c9603ca54842eeb771966d885bb0bd368dd46` returns
`unverified` for both wheels. The replay also reproduces the original
[blind prediction](../001-blind-next/predictions.json) using its original
contract. This follow-up reuses the previously observed fixtures. Admission
binds the reviewed wheel, classify-imports 4.5.0 and CLI profile to a
hand-reviewed model. The claim covers stable, explicit regular file paths.
Standard input, concurrent filesystem changes and I/O failures during the
write pass are outside the demonstrated gate.

## Offline reproduction

From a full Git checkout on POSIX with CPython 3.11, Node and Lean 4.19.0 on PATH:

```sh
python3.11 -I -B docs/research/001-reorder-python-imports/replay.py
```

The command checks the prior seal, hashes the vendored wheels, rebuilds the
repair, installs the skill in a temporary directory and rechecks both
certificates. It launches eight isolated CLI processes, compares the four
upstream runs and the repair's successful run with the earlier observations,
and turns each run's exits, ordered target writes and final bytes into a
Lean proposition checked against the corresponding model.
