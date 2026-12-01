# isort 5.13.2 with a missing explicit input

A build that requires all named inputs to exist cannot infer that condition
from upstream isort's exit status. With one missing file and two unsorted files,
isort prints `Broken 1 paths`, replaces the two present targets and exits 0.
The [downstream contract](contract.json) requires exit 1 and zero target writes
if any named file is missing.

| Input to `isort first.py middle.py last.py` | Upstream exit | Upstream target write order | Repair exit | Repair target write order |
| --- | ---: | --- | ---: | --- |
| First missing | 0 | middle → last | 1 | none |
| Middle missing | 0 | first → last | 1 | none |
| Last missing | 0 | first → middle | 1 | none |
| All present | 0 | first → middle → last | 0 | first → middle → last |

Every present input starts with `import sys\nimport os\n`. On the normal path
both CLIs produce `import os\nimport sys\n` in every file. Missing paths stay
absent. On a failed preflight even the unsorted files retain their original
bytes. The [observations](results.json) store input and output bytes as hex
and absence as JSON null. The CPython audit hook records target mutation events
in order, independently of whether the bytes changed. The writes seen here
are renames onto the named paths.

## Evidence and scope

Upstream `files.find` records missing inputs while yielding present inputs.
The serial CLI sorts those files as it consumes the iterator. A broken path
is reported at the end, and a successful sort attempt prevents the
all-paths-broken exit. The [original certificate](original.lean) witnesses
a missing first file, exit 0 and writes to the following two files.

The [local patch](staged.patch) checks existence for the entire explicit input
list before entering file discovery or sorting. The [repair certificate](repair.lean)
proves that for any modeled disk and list containing an absent path, the
result has exit 1, an empty target-write trace and the original disk. This
property does not require a proof of Python import sorting. For the successful
fixture, the replay separately checks the concrete sort result against the
native CLI.

The checker binds each reviewed wheel to its Lean model by hash. The frozen
checker at `7fbf30ccceb6cf6772ba2f7d6a14e242be2f1725` abstains on both
wheels; the replay also checks its response using the earlier blind-study
contract. These are the same inputs used in the sealed study. The demonstrated
gate applies to the serial CLI with explicit regular Python file paths, default
settings and a stable filesystem. Recursive directory discovery, parallel
workers, concurrent deletion after preflight and failures during writes would
require separate checks.

## Offline reproduction

Use a full Git checkout, Node, CPython 3.11 and Lean 4.19.0 on Linux x86_64 or
macOS arm64. From the repository root run:

```sh
python3.11 -I -B docs/research/001-isort/replay.py
```

The command verifies the isort wheel against the [blind-study archive lock](../001-blind-four/README.md),
rebuilds the patched wheel, installs the skill in a temporary directory, and
compares both wheel-bound certificates with eight isolated real CLI runs.
It checks that the four upstream rows match the previously recorded bytes
and traces, then checks the saved evidence byte for byte.
