# autoflake 2.3.1 with a missing input

With two dirty files and one missing file, upstream autoflake reports the
missing file and exits **1**, but the other two files have already changed by
the time it returns. Checking the exit code alone misses the violation of
the downstream [missing-input contract](contract.json).

| Named input missing | Original exit | Original target write-open order | Repair exit | Repair target write-open order |
| --- | ---: | --- | ---: | --- |
| first.py | 1 | last → middle | 1 | none |
| middle.py | 1 | last → first | 1 | none |
| last.py | 1 | middle → first | 1 | none |
| All present | 0 | middle → first → last | 0 | first → middle → last |

These are the actual orders in the [saved eight runs](results.json).
The command is `autoflake --in-place first.py middle.py last.py`. It deduplicates
arguments using a set and can dispatch independent files to a pool. Inter-file
order can change on replay. Each dirty file starts with
`import os\n\nprint(1)\n` and finishes with `\nprint(1)\n` when cleaned.
On all three rejected repair runs every present file retained its original
bytes and the absent path stayed absent.

## What is proved

The [upstream certificate](original.lean) exhibits a legal schedule for which
the first path is absent, both present files change, and exit is 1. Upstream
combines worker errors into its exit status and allows other workers to finish.
The [local repair](staged.patch) checks the named inputs in the parent process
before deduplication or worker dispatch. The [repair certificate](repair.lean)
proves that an absent path anywhere in the list gives exit 1, no target writes,
and the entire modeled disk unchanged, independently of the worker schedule.

The checker binds the reviewed autoflake and pyflakes 4.1.0 wheel bytes to
the model. The checker frozen at `ebbb8dd2168ad587557e648112e338d7a1010b0d`
abstains on both autoflake wheels. The replay checks that control with the
new command profile and the earlier blind-study contract. This follow-up
reuses the previously observed [blind-study inputs](../001-blind-four/README.md).
The claim covers explicit, distinct regular-file paths, the reviewed options,
and a stable filesystem. File aliasing, recursive discovery, concurrent
deletion after preflight and errors during writes need separate evidence.

## Offline reproduction

From a full checkout with Git, Node, CPython 3.11 and Lean 4.19.0 on PATH:

```sh
python3.11 -I -B docs/research/001-autoflake/replay.py
```

This rebuilds the local wheel, installs the skill, rechecks the frozen and
current checker and runs both real CLI versions in isolated directories.
The CPython audit hook records write opens on the three named paths; byte
snapshots independently capture final contents or absence. Each observed
order is checked against the model in Lean for a schedule containing each
input exactly once. A missing worker produces no write event, so its position
relative to successful writes is unobserved. Only the order between disjoint
target opens may differ when comparing two runs. Exit codes, event kinds,
target multiplicities and all file bytes must still agree. The console prints
the current order; add `--output /tmp/autoflake-run.json` to retain that run.
