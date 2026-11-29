# 001: validate a whole patch-ng batch before writing

The released CLI violates the [001 study contract](contract.json) in both
orders of a two-file unified diff. A mismatch increments the error counter.
The loop continues and applies each matching file. At the end of the loop,
`PatchSet.apply` returns false and the command exits with POSIX status 255.
A caller observing failure can therefore encounter an already modified target.
The no-write condition is the study's requirement for callers that need batch
atomicity. It is not an upstream promise.

| Initial state | POSIX exit | Target mutations, in order | Final bytes |
| --- | ---: | --- | --- |
| Both contain `old\n` | 0 | Rename first, open first for writing, rename last, open last for writing | Both contain `new\n` |
| First contains `unmatched\n` | 255 | Rename last, open last for writing | First retains `unmatched\n`; last changes from `old\n` to `new\n` |
| Last contains `unmatched\n` | 255 | Rename first, open first for writing | First changes from `old\n` to `new\n`; last retains `unmatched\n` |

Here “first” and “last” denote the distinct regular files `first.txt` and
`last.txt`. Rename moves the unchanged file to its sibling `.orig` before the
new contents are written to the target. The CLI removes the temporary backup.
The trace is restricted to operations on the two target names.

## Staged repair

The [research patch](staged.patch) applies to the vendored 1.18.1 module. The
original and repaired CLIs run against the same contract, diff and starting
bytes. These are the repaired CLI's expected outcomes, asserted by replay.

| Initial state | POSIX exit | Target mutations, in order | Final bytes of first, last |
| --- | ---: | --- | --- |
| First mismatches | 255 | None | `unmatched\n`, `old\n` |
| Last mismatches | 255 | None | `old\n`, `unmatched\n` |
| Both match | 0 | Rename first, open first for writing, rename last, open last for writing | `new\n`, `new\n` |

The [repaired results](staged-results.json) include the exact hexadecimal byte
snapshots. An independent Python audit hook records target renames, removals
and write-capable opens, so writing the original bytes back would also fail the
zero-write check. Two three-file runs put the mismatch in the middle. One
changes only a context line. The other starts with the middle file already
updated. Strict source-context matching rejects both. A negative control
removes the repair's commit guard. The last mismatch then leaves the first
file changed again, and the installed checker returns `unverified`.

The [repair certificate](staged.lean) quantifies over every finite batch and
every position in it. If a target's strict source-context check rejects the
initial contents at its path, the modeled CLI exits 255, emits an empty
mutation trace and preserves the entire initial disk. The binding uses the
complete repaired module's SHA-256. The correspondence between the Python
checks and the model's match predicate is trusted. The proof covers ordinary
updates of distinct existing regular files under default options, with stable
inputs and successful filesystem operations. A crash or I/O error during
commit can still leave a partial update.

## Reproduce

From a full Git checkout with Node.js, POSIX Python 3.11 and Lean 4.19.0 on PATH:

```sh
python3.11 -I -B docs/research/001-patch-ng/replay.py
```

The command checks both versions, compares the CLI observations with the
committed records and reruns Lean on both certificates. The pre-repair checker
at `50625c50ea266a60a71645491895fc49ceb2c84a` must return `unverified` for
the repaired source. Replay needs no network. It uses the [vendored source and license](../001-independent/holdout/samples/patch-ng/)
from [upstream 1.18.1](https://github.com/conan-io/python-patch-ng/blob/2f815d7b033f93140bb48ce69517b432d3d2bf86/patch_ng.py).
The frozen verifier at `be2dda5aac7a709041ec80481c604be576d2673c` reproduces
the 32 KiB refusal with the prior contract. The installed checker admits this
44,933-byte module under the new contract by checking its exact length and full
SHA-256 before selecting the reviewed model. The controls change a return
condition without changing source length and append a byte to the genuine
source. Both must yield `unverified`.

The [Lean certificate](counterexamples.lean) models the per-file checks, the
accumulated errors, the target mutations and the resulting disk for these two
single-hunk witnesses. Replay checks both theorem statements independently
against concrete paths, bytes and exit codes, and checks Lean's axiom reports.
It then runs the upstream CLI on fresh files with the same single-line
`-old/+new` diff, requires the mismatch diagnostic on both rejected runs,
and compares the audit events and raw before/after bytes against the checker
witnesses and the earlier holdout record. Linux CI runs the same command.
See the [machine-readable results](results.json).

The trusted step is the reviewed correspondence between this pinned source
and the model. The witnesses use default non-fuzzy matching, existing files,
successful filesystem operations and no concurrent writers. Other patch
formats, releases, and I/O failures require separate analysis.
