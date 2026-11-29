# rpl 1.18.1 and required matches across files

A release script that requires every listed file to contain the old version can
get a false success from upstream rpl. The tool continues past a zero-match
file, replaces the pattern in the other files, reports two matches in two of
three files and exits 0. This violates the caller's [contract](../001-version-clis/contract.json).
Upstream rpl is a general-purpose replacement tool.

| Input | Upstream exit | Upstream target write order | Local repair exit | Local repair target write order |
| --- | ---: | --- | ---: | --- |
| First mismatches | 0 | middle → last | 1 | none |
| Middle mismatches | 0 | first → last | 1 | none |
| Last mismatches | 0 | first → middle | 1 | none |
| All match | 0 | first → middle → last | 0 | first → middle → last |

The real command uses `--encoding UTF-8 --fixed-strings 1.0.0 2.0.0 first.txt middle.txt last.txt`.
A matching file starts with the bytes for `Version 1.0.0\n` and ends with
`Version 2.0.0\n` when replaced. A mismatching file contains `Version 0.9.0\n`.
The original stages each replacement in a temporary file and renames it onto
its target. The table counts mutations of the named targets. The
[results](results.json) preserve the ordered audit events, summary or diagnostic,
exit code and exact initial and final bytes of every target for all eight runs.

## Replay from a clean checkout

Use Git, Node, CPython 3.11 and Lean 4.19.0 on Linux x86_64 or macOS arm64.
From the root of a checkout containing the frozen Git revision, run:

```sh
python3.11 -I -B docs/research/001-rpl/replay.py
```

The replay uses the original wheel and pinned dependencies from the [sealed
blind study](../001-blind-four/README.md), rebuilds the local wheel from the
[patch](staged.patch), installs the skill into an empty directory and invokes
the real console entry in isolated subprocesses. It checks all upstream rows
against the earlier study, rechecks the stored Lean programs and checks the
exit, target order and final bytes of each CLI observation against the model.
The frozen checker at `35e86d3472af54e875de793f993d50d8e78dfd70` abstains
on both wheels. This follow-up uses previously observed fixtures.

## Proof and gate scope

The [upstream certificate](original.lean) witnesses the first-file mismatch.
The [repair certificate](repair.lean) establishes that a mismatch anywhere in
the modeled target list produces exit 1, an empty target-write trace and the
original disk. The local repair first calls the same replacement engine on
each input with output directed to the null device. Only after every target
matches does the existing per-file replacement pass start. Re-reading files
on success adds a second pass.

Use this result for the reviewed fixed-string invocation on distinct stable,
readable regular files with the pinned wheels. The source-to-model mapping is
manually reviewed. The general schedule proof and the eight concrete native
checks give different evidence: the former covers arbitrary failure positions
under its assumptions, while the latter check the model against this CLI and
fixture. Concurrent edits between passes, commit-time I/O errors, missing
paths, alternate regex options and arbitrary file encodings are outside the
demonstrated gate.
