# Prevent partial updates in bumpver 2024.1130

The [one-line repair](staged.patch) materializes the complete output of the upstream v2 rewrite iterator before the write loop opens any file. Validation now finishes for every selected data file and for the version configuration. Success still uses the upstream writer, input order and newline handling. The old and new checkers use the [same contract](../001-version-clis/contract.json).

| Scenario | Upstream wheel | Local repair |
|---|---|---|
| First data file mismatches | Exit 1, zero writes | Exit 1, zero writes |
| Middle data file mismatches | Exit 1, first.txt rewritten | Exit 1, zero writes |
| Last data file mismatches | Exit 1, first.txt then middle.txt rewritten | Exit 1, zero writes |
| All targets match | Exit 0, first.txt → middle.txt → last.txt → bumpver.toml | Same exit, order and final bytes |
| Config's own required pattern mismatches | Exit 1, all three data files rewritten in order | Exit 1, zero writes |

The last row explicitly makes bumpver.toml a final rewrite target with a required release marker. The TOML parses successfully and lacks that marker. Both runs report the specific pattern error. On the repair every mismatch leaves all four files byte-for-byte unchanged. On success all four files contain the requested version.

## Reproduce offline

From a full Git checkout with POSIX CPython 3.11, Git, Node.js and Lean 4.19.0 on PATH:

```sh
python3.11 -I -B docs/research/001-bumpver-staged/replay.py
```

Replay rebuilds a local wheel from the [vendored release](../001-blind-cli/distributions/) in a temporary directory, applying the patch and updating the wheel's RECORD. The only changed member payloads are bumpver/v2rewrite.py and its RECORD. Deterministic ZIP packaging gives the local wheel SHA-256 `735fc46571083af8bc8cbf9760f2ad7619e841a4a0fad1aa8677448d66f2938a`. Both versions use the same pinned dependencies. The replay checks the frozen verifier at `6c36288386341c253761a4d3ec1573790d35a7c4` on both wheels. It reproduces both upstream witnesses and returns unverified for the repair. The newly installed checker emits the same [original certificate](../001-version-clis/bumpver.lean) and verifies the [repair certificate](repair.lean). The Linux Node 22 job runs the same command.

Each native run uses fresh files and the real Python module entry point. Audit events capture target write opens, removals and renames independently of the final bytes. The replay compares the four standard upstream scenarios with their frozen observations and the repaired success control with the upstream success control. It rechecks the repair's universal theorem against a separately stated claim and compares the executable model with each of the five repaired runs. All audited theorems are axiom-free in Lean 4.19.0. [Results, ordered traces, diagnostics and before/after bytes](results.json)

## Scope

The theorem quantifies over an initial disk, an ordered list of targets and any target whose pure match-and-rewrite operation rejects its initial contents. Rejection implies exit 1, an empty write trace and equality of the entire final and initial disk. The configuration can itself be that target. The concrete replay models the fixture match outcomes and serialized bytes. The link from Python to the model comes from reviewing the pinned iterator and write loop, then exercising them with the actual matcher.

This repair covers validation failure in the reviewed v2 profile with hooks and VCS operations disabled, successful filesystem I/O, distinct regular files and a single writer. It buffers the rewritten files in memory. A failure during a later write can still leave a partial update. This local research build uses the upstream version number, so artifact identity depends on its digest.
