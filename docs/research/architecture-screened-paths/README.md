# Does path guidance help where the current audit missed?

The [joint-outcome and post-failure study](../architecture-result-state/README.md)
retests these cases with a new guide and scores two fresh projects
separately. The revision improved detection on pflag only.

**No improvement on either selected project.** All 18 formal
submissions were valid. Every native suite passed with the planted
fault, while every independent probe observed the designated error.
The revision tied both comparators in all six matched cells, with
zero wins and zero losses against either.

| Guidance | google/uuid | spf13/pflag | Combined |
|---|---:|---:|---:|
| Revised audit | 0/3 | 0/3 | 0/6 (0%) |
| Current audit | 0/3 | 0/3 | 0/6 (0%) |
| Generic checklist | 0/3 | 0/3 | 0/6 (0%) |

| Project | Guidance | Round 1 | Round 2 | Round 3 |
|---|---|---|---|---|
| UUID | Revised | Miss | Miss | Miss |
| UUID | Current | Miss | Miss | Miss |
| UUID | Checklist | Miss | Miss | Miss |
| pflag | Revised | Miss | Miss | Miss |
| pflag | Current | Miss | Miss | Miss |
| pflag | Checklist | Miss | Miss | Miss |

## Selection and interpretation

The [rules](RULES.md) required strictly more revised hits on each
project with all sessions valid. The
[registration](https://github.com/hyhmrright/brooks-lint/commit/eb6fc091392045db173eeb52ff12ffe0a7a7d8fe)
preceded every pilot. The [screening record](SCREEN.md) discloses
all five current-only pilots, the excluded schema project and the
pflag version change. The selected pair and pilot evidence were
fixed before formal generation in tree
434633fbba0c18d8ef343b86eafe6b5f933141e0, the registration plus
SCREEN.md, both supplemental archives and their checksums.
No pilot counts toward the table.

The [previous unscreened panel](../architecture-path-holdouts/README.md)
had both guides at the maximum. Here all conditions reached the
minimum. Selection deliberately favored current-guide misses and
allows regression to the mean. The first pflag pilot actually
detected the fault. Three fresh attempts per condition and two
synthetic faults cannot establish general equivalence, a population
detection rate or that the fault is impossible to detect.

## Why the tests missed

**UUID.** The patches separated random byte acquisition from UUID
assembly. None of the nine new test suites supplied a reader that
returned the entire requested buffer and io.EOF in the same Read.
A full successful read followed by exhaustion, or a short read
ending in EOF, does not exercise that contract. The probe supplied
16 bytes plus EOF and expected a valid version 4 UUID. The mutant
discarded the completed read and returned Nil with EOF.

**pflag.** The patches separated assignment from change tracking.
Eight tests rejected a value before the flag had ever been set.
Clearing an already false bit is invisible. The current guide in
round 2 also rejected a write after success and recorded bad:true
inside the setter. The bit was cleared after that callback returned.
Visit, NFlag and warning output still looked correct. No test
checked Changed after the failed update. The first current-only
pilot did make this check and failed under mutation, confirming
that a native assertion can distinguish the two outcomes.

## Verification

The guides and launcher match the previous panel byte for byte.
Audit-after is the revision in 3436565 and audit-before is 9c83cff.
Across screening and formal generation there were 23 distinct
session IDs, no timeouts and no replacement runs. All six revised
streams contain the added paragraph. Current streams record guide
reads. No reads of other submissions, prior results or evaluator
materials were observed. Logs cannot guarantee complete host isolation.
The evaluator knew the faults.

All 18 formal diffs were hashed before scoring and applied without
repair. No inherited tests were weakened. Clean native counts were
203–206 on UUID and 178 on pflag. Vet, baseline-relative formatting,
native tests and independent probes passed. Both planted controls
and all planted submissions retained native IDs and statuses.
The independent probes ran separately from the native tests.

## Evidence and offline reproduction

- [Pre-registered rules](PROTOCOL.md) and [frozen inputs](inputs.tar.gz)
  include source snapshots, licenses, guidance, prompts, probes and
  the scoring program.
- [Submissions and replays](submissions.tar.gz) contains one directory
  per round, project and arm with the original binary-capable Git diff,
  prompt, final answer, event stream and timing receipt. The parallel
  directory under results contains the clean and planted logs, exact
  mutation diff and result.json. The two baseline runs are in
  results/control. Home path prefixes in text logs and answers are
  anonymized. The source diffs are untouched.

Use trusted inputs only. From the repository root on macOS arm64 with
Go 1.21.13 and Python 3.15.2, replay without model access or downloads.

```sh
(
  set -eu
  export PYTHONPATH="$PWD/evals/research/architecture-replay"
  export CGO_ENABLED=1 GOFLAGS="-mod=readonly -ldflags=-linkmode=external"
  work=$(mktemp -d)
  cd docs/research/architecture-screened-paths
  shasum -a 256 -c pflag.sha256
  shasum -a 256 -c inputs.sha256
  shasum -a 256 -c submissions.sha256
  tar xzf inputs.tar.gz -C "$work"
  tar xzf pflag.tar.gz -C "$work"
  tar xzf submissions.tar.gz -C "$work"
  cd "$work"
  shasum -a 256 -c pflag.manifest
  shasum -a 256 -c manifest
  shasum -a 256 -c patches.sha256
  python3 score.py rerun --projects uuid pflag
  for file in results/control/*/result.json results/round*/*/*/result.json
  do
    cmp "$file" "rerun/${file#results/}"
  done
)
```

The automated outcome `inspect` requires reviewing the failing
assertions and the candidate diff before awarding credit. Logs contain
timestamps and temporary paths. A second replay from the extracted
archives reproduced all five pilot receipts, 18 formal receipts and
their control receipts byte for byte.

For fresh generation, use a separate launcher directory per round.
Copy only run_arms.py, protocol, audit-before, audit-after and each
project's base.tar.gz under its project-protocol directory. Set
REPLAY_TOOLS to the directory containing go and
golangci-lint-1.54.2-darwin-arm64. Pin Codex CLI 0.172.0 on PATH,
REPLAY_MODEL=gpt-6.1-terra, REPLAY_BUDGET_SECONDS=600 and
REPLAY_OUTPUT=submissions. Run `python3 run_arms.py uuid` and
`python3 run_arms.py pflag` concurrently. Move submissions to a
separate evaluator directory as round1, round2 or round3 before
starting the next round. The launcher uses the local Codex login
and removes temporary credential copies on normal exit. Seal all
patches before replay. Fresh generations may differ.
