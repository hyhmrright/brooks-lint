# ssort 0.13.0 continues writing after a missing file

For `ssort first.py middle.py last.py`, upstream ssort counts a failed read
as unsortable and continues with the next path. It exits 1 after processing
the batch. In the first-missing case, that leaves both remaining files
rewritten even though the caller sees a failure.

| Input | Original exit | Original target write order | Repair exit | Repair target write order |
| --- | ---: | --- | ---: | --- |
| first.py missing | 1 | middle.py → last.py | 1 | none |
| middle.py missing | 1 | first.py → last.py | 1 | none |
| last.py missing | 1 | first.py → middle.py | 1 | none |
| All present | 0 | first.py → middle.py → last.py | 0 | first.py → middle.py → last.py |

A dirty file contains `second = first + 1\nfirst = 1\n`. On success the sort
moves the assignment of `first` before its use, giving
`first = 1\nsecond = first + 1\n`. The successful outputs match byte for byte.
On each repair rejection the absent path stays absent and both present files
keep their original bytes. The [results](results.json) store exact argv,
exit, diagnostic, write opens in order, and independent before/after snapshots
in hex, with null for absence.

## Evidence and scope

The [contract](contract.json) requires exit 1 and zero target writes when any
explicit input is absent. The [upstream certificate](original.lean) proves
a concrete first-missing counterexample including both changed files. The
[patch](staged.patch) collects the discovered paths and checks their existence
before the sorting loop. The [repair certificate](repair.lean) proves for
any modeled initial disk and finite input list containing an absent path that
the result records a failure, exits 1, has an empty write trace, and retains
the whole initial disk. This proof uses the shared preflight theorem; the
successful sort is independently checked for the actual fixture.

The pre-extension checker at `61b79fc2a7a22612bd3319a5a21e473ad4c283a4`
abstains on both distributions. The new admission binds exact wheel bytes for
ssort and pathspec 0.12.1 to a reviewed model. This follow-up uses the earlier
[blind observations](../001-blind-next/results.json) and preserves the sealed
coverage result. The demonstrated gate covers default sorting of distinct,
explicitly named regular files on a stable filesystem. Directory discovery,
changes after the existence check, syntax errors and write-time failures
are outside this contract.

## Offline reproduction

From a full Git checkout on POSIX with CPython 3.11, Node and Lean 4.19.0 on PATH:

```sh
python3.11 -I -B docs/research/001-ssort/replay.py
```

The command verifies the prior seal, rebuilds the local wheel from the vendored
release, installs the skill in a temporary directory, runs both CLIs in eight
fresh fixture directories, and checks the saved certificates and results.
It checks every real trace and final byte snapshot as a concrete Lean
proposition. The universal repair theorem uses Lean's standard `propext`
and `Quot.sound` axioms; the concrete counterexample and eight trace checks
reduce without axioms.
