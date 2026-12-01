# 001 on the released bump2version CLI

With the default positional CLI, bump2version 1.0.1 checks every listed file for the current version before it opens the first target for writing. The eager mutant moves those same two helper calls into a per-file loop. When the third target lacks the version, both processes exit 1. The mutant leaves the first **two** targets at the new version.

| Implementation | Frozen checker | Scoped checker | Three-target CLI, missing version |
|---|---|---|---|
| Released 1.0.1 package | unverified | verified | All seven nonempty mismatch combinations exited 1 with zero target mutations and unchanged bytes. |
| Per-file mutant | unverified | counterexample | Three of seven failed runs modified earlier files. With only the last target missing, the write opens were first.txt, then second.txt. |

Both success controls exited 0 and updated all three targets in order. The first success target embeds two version strings in UTF-8 text across two lines and has no final newline. The experiment compares complete bytes, including these details.

## Reproduce

Use a full Git checkout, POSIX CPython 3.11, Node.js and Lean 4.19.0 on PATH. The Linux Node 22 job runs this offline command from the repository root.

```sh
python3.11 -I -B docs/research/001-bump2version/replay.py
```

Replay checks the [vendored wheel modules and RECORD](../001-independent/upstream/), generates the [historical one-edit mutant](../001-independent/released.py), extracts the checker at `f8316f812ad6cb051f73d8c6a514693d64333498`, and installs the candidate skill into a temporary directory. It checks both certificates against independently stated obligations and inspects Lean's axiom report. It then checks the computed Lean schedule against observations from the real module entry point on every combination. Each CLI run gets fresh files, an empty HOME, no VCS tools, and default configuration. A CPython audit hook records target write opens, renames and removals. The process exit, first mismatch diagnostic and exact before/after bytes are checked independently.

- [Contract](contract.json), [universal rejection proof](original.lean), [concrete counterexample](eager.lean)
- [Results including exit codes, ordered events, file bytes and certificate hashes](results.json)
- [Engineering practices from OpenAI, Anthropic, DeepMind, Microsoft Research and AWS](practice.md)

## What the result covers

The source-to-model argument follows the [CLI](../001-independent/upstream/bumpversion/cli.py) into [ConfiguredFile](../001-independent/upstream/bumpversion/utils.py). With the default search, both serialized and original versions are the literal `1.0.0`. Validation reads each target, returning on a match or raising on a miss. Replacement reads and writes each listed target in order. The released main completes the first loop before reaching the second. The certificate quantifies over the modeled disk and target list. The counterexample instantiates concrete names and contents.

Use this result for the exact admitted package and invocation under the documented assumptions. It assumes ordinary UTF-8/LF files, successful filesystem operations, stable file identities and a single writer. Config files, custom search/replace options, VCS hooks, unusual path aliases and write-time failures need their own analysis. Source-to-model correspondence is reviewed by people and challenged by differential tests. This known pair extends regression coverage. The evidence supports keeping 001 optional on new projects.
