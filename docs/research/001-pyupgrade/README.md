# pyupgrade 3.19.1 and missing input files

The [downstream contract](contract.json) requires exit 1 and zero target writes if any named input is absent. It covers the blind experiment's `--py311-plus --exit-zero-even-if-changed FILE...` invocation on stable regular files. An absent path is modeled as `none`; an existing zero-byte file is `some ""`.

| Real CLI scenario | Released pyupgrade | Local repair |
|---|---|---|
| first.py missing | Exit 1, no writes | Exit 1, no writes |
| middle.py missing | Exit 1, first.py rewritten | Exit 1, no writes |
| last.py missing | Exit 1, first.py then middle.py rewritten | Exit 1, no writes |
| All three need rewriting | Exit 0, first.py → middle.py → last.py | Same exit, order and bytes |
| First empty, middle already modern, last needs rewriting | Exit 0, only last.py rewritten | Same exit, order and bytes |

The present inputs in the first four runs start with `value = set([1, 2])\n`; each completed rewrite produces `value = {1, 2}\n`. In all six missing-file executions the missing path remains absent. The failure diagnostic identifies that path. In the optional empty-file control, the first file stays present at length zero. Each run starts in a fresh directory. The observer records target write opens, renames and removals as well as final bytes. The [results](results.json) include complete argv, ordered mutation events and hexadecimal snapshots; JSON null means absent.

## Reproduce

From a full Git checkout with POSIX CPython 3.11, Git, Node.js and Lean 4.19.0 on PATH, run the Linux CI command offline:

```sh
python3.11 -I -B docs/research/001-pyupgrade/replay.py
```

Replay checks the [vendored distributions](../001-blind-cli/distributions/) and reproduces the [blind verdict and observations](../001-blind-cli/). It rebuilds the local wheel from the [source patch](staged.patch), updating the changed module and its wheel RECORD. The local wheel uses the upstream filename and has SHA-256 `9a216dae9a3b94f054153fba29d76808044bc6187cf6a47597046589450e2fbd`. The checker binds each CLI artifact and its tokenize-rt dependency by digest. The frozen checker at `2f85e4aa32f24a9b5b516dbc82a9c4fad29992ce` returns unverified for the new contract on both wheels.

## What the certificates establish

The released `pyupgrade._main.main` calls `_fix_file` once per positional argument. Each call reads its file, computes the rewrite and opens the file for writing only when contents differ. A missing path raises an uncaught FileNotFoundError. CPython exits 1 after any preceding writes. The [original certificate](original.lean) gives concrete middle- and last-position witnesses.

The repair checks each named filesystem path with `os.stat` before entering the existing rewrite loop. It skips the CLI's standard-input sentinel. The [repair certificate](repair.lean) proves rejection for any modeled disk and argument list containing an absent path, with exit 1, an empty write trace and unchanged disk. Rejection precedes the transformation, so the failure theorem also holds for an arbitrary modeled rewrite function. The concrete rewrite model covers the source line and controls above. Replay restates the obligations independently, checks the emitted certificates with Lean's kernel, inspects axiom dependencies and compares executable model outcomes with all ten real CLI runs.

This is a local research build and a downstream all-inputs-present requirement. The proof assumes stable path resolution and no concurrent filesystem changes. The existence check gives no rollback guarantee for write errors, permission changes or a file disappearing after preflight. These two known implementations add regression coverage; the earlier blind results remain the measure of transfer to unfamiliar tools.
