# sedeuce 0.1.1 and required version matches

In this release-update profile, one target containing 0.9.0 leaves the two
other files updated to 2.0.0 and the upstream process exits 0. The
[downstream contract](../001-version-clis/contract.json) requires a match in
every named target and exit 1 before any target mutation on a mismatch.

```sh
sedeuce -i -- 's/1[.]0[.]0/2.0.0/g' first.txt middle.txt last.txt
```

| Input | Original exit | Original target order | Staged exit | Staged target order |
| --- | ---: | --- | ---: | --- |
| First mismatches | 0 | middle → last | 1 | none |
| Middle mismatches | 0 | first → last | 1 | none |
| Last mismatches | 0 | first → middle | 1 | none |
| All match | 0 | first → middle → last | 0 | first → middle → last |

Each named path in the table represents two consecutive observed events:
`os.remove` on the target followed by a write-open on the same target during
`shutil.copy2`. The [results](results.json) retain those events separately.
They also store the initial and final bytes of all three targets in hexadecimal.
A matching input starts as `Version 1.0.0\n` and a successful update leaves
`Version 2.0.0\n`. The mismatching input retains `Version 0.9.0\n`. On all
three repair rejections the two matching inputs retain their old bytes too.

## What the proofs cover

The [upstream counterexample](original.lean) gives the exit, complete ordered
delete/open trace and final disk for a missing match in the first file. The
[local patch](staged.patch) renders each proposed output with the existing sed
engine into a temporary directory. A zero-match file returns 1; scope exit
discards staged output. Once all targets match, the repair installs each
staged result using the original remove-then-copy sequence. The [repair
certificate](repair.lean) proves for any finite target list and modeled disk
that a mismatch anywhere yields exit 1, an empty target event trace and an
unchanged disk. Normal success uses temporary space proportional to the total
rendered output.

The frozen checker at `ea943c00d660d6dc5daa6eb0669cb218d16ae845` abstains on
both wheels. The replay reproduces the [blind predictions](../001-blind-next/predictions.json)
for the upstream wheel and entry module. The new checker binds exact archive
bytes to the reviewed model. The source correspondence covers the fixed
no-backup command above, distinct stable regular files, and text lines within
the upstream 128 KiB limit (including the delimiter). Events cover named
targets; scratch files are expected. Backups, other sed commands, concurrent
edits and filesystem failures during commit are outside the contract. In
particular the delete and subsequent copy are separate operations.

## Offline reproduction

From a full Git checkout on POSIX with CPython 3.11, Node, Git and Lean 4.19.0:

```sh
python3.11 -I -B docs/research/001-sedeuce/replay.py
```

This command checks the prior seal, rebuilds the repair, installs the skill
in a temporary directory, and invokes both real CLIs on the same four inputs.
All upstream rows and the successful repair must reproduce the earlier
native observations. For each of the eight runs Lean checks the model's exit,
ordered events and final bytes against that run. The concrete checks and
upstream witness reduce without axioms; the general repair proof uses
Lean's standard `propext` axiom.
