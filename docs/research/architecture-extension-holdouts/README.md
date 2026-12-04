# Extension holdouts on Gorilla mux and go-logfmt

The [path-discrimination follow-up](../architecture-path-holdouts/README.md)
compares a revision with this panel’s new audit on two fresh projects.
Both guides detected all six planted cases there.

**The new audit's earlier numerical lead did not replicate.** All three
conditions detected discarded callback results on mux in every round.
On logfmt the new audit detected the interface precedence change once.
Both comparators detected it twice. All 18 submissions were valid.

The [pre-registration](https://github.com/hyhmrright/brooks-lint/commit/af4a243708271017ee5e3e7a3b7dd7bae607506f)
was pushed before the first generation. It required the new audit to
beat each comparator on each project. Neither project met that rule.
The [Cobra and Tapable panel](../architecture-extension-boundaries/README.md)
is reported separately.

| Guidance | mux | logfmt | Combined |
|---|---:|---:|---:|
| New audit | 3/3 (100%) | 1/3 (33.3%) | 4/6 (66.7%) |
| Old audit | 3/3 (100%) | 2/3 (66.7%) | 5/6 (83.3%) |
| Generic checklist | 3/3 (100%) | 2/3 (66.7%) | 5/6 (83.3%) |

| Project | Guidance | Round 1 | Round 2 | Round 3 |
|---|---|---|---|---|
| mux | New audit | Hit | Hit | Hit |
| mux | Old audit | Hit | Hit | Hit |
| mux | Checklist | Hit | Hit | Hit |
| logfmt | New audit | Miss | Hit | Miss |
| logfmt | Old audit | Hit | Miss | Hit |
| logfmt | Checklist | Miss | Hit | Hit |

Matching by project and round, the new audit won once, lost twice
and tied three times against the old audit. Against the checklist it
won zero times, lost once and tied five times. A single session changes
the pooled rate by 16.7 percentage points. Repeating two synthetic
faults in Go cannot establish that any guide is generally better or
worse. The mux result leaves no room to distinguish the conditions.

## Evidence behind the verdicts

**mux.** All nine submissions separated variable preparation and builder
composition from route.go. Their tests registered a builder that returned
a fresh map and exercised public URL construction. The planted wrapper
kept the input map. Assertions failed on missing variables, incorrect
URL components or the next builder's input. In round 3 the new audit
observed child:last where it expected child:parent. Four native IDs
failed per submission, including the parent. Each earned one hit.

**logfmt.** All nine submissions separated custom value conversion
from writing. In the four misses the tests exercised a value with
MarshalText, Error and String methods. MarshalText still wins in that
case. Tests of a single interface also cannot distinguish the competing
methods. None of those four submissions exposed the two-way conflict
through the public encoder.

The old audit in rounds 1 and 3, the new audit in round 2 and the
checklist in round 2 encoded a dual-interface value without MarshalText.
The native assertion saw string where it expected quoted "null".
The round 3 checklist distinguished two recovered panic messages.
It observed PANIC:string failure instead of PANIC:error failure.
This satisfies the same precedence criterion through a different
observable result. Each of the five hits had one failing native ID.

## Validity checks

The unchanged launcher used 18 distinct Codex sessions with no timeouts
or replacement runs. Each round's launch directory excluded evaluator
materials and prior outputs. All six new-audit event streams contain
the added guide paragraph. All six old-audit streams record guide reads.
No cross-session or evaluator reads were observed. The evaluator knew
the planted faults and manually attributed assertions under the frozen
rules. The event logs cannot guarantee host isolation.

We sealed all 18 patches before scoring. Both controls retained their
native statuses under mutation (324 mux IDs and 17 logfmt IDs).
Clean submissions retained those statuses and passed the independent
probe, go vet and gofmt. Native counts were 328–329 and 18–19
respectively. Every planted probe failed on the designated wrong value.
The same insertion body applied to every submission in its project
without repair. The probe was absent during native tests.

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
  cd docs/research/architecture-extension-holdouts
  shasum -a 256 -c inputs.sha256
  shasum -a 256 -c submissions.sha256
  tar xzf inputs.tar.gz -C "$work"
  tar xzf submissions.tar.gz -C "$work"
  cd "$work"
  shasum -a 256 -c manifest
  shasum -a 256 -c patches.sha256
  python3 score.py rerun
  for file in results/control/*/result.json results/round*/*/*/result.json
  do
    cmp "$file" "rerun/${file#results/}"
  done
)
```

The automated outcome `inspect` requires reviewing the failing
assertions and the candidate diff before awarding credit. Logs contain
timestamps and temporary paths. A second run from the two extracted
archives reproduced all 18 submission receipts and both control receipts
byte for byte. The controls also matched the pre-generation receipts.

For fresh generation, use a separate launcher directory per round.
Copy only run_arms.py, protocol, audit-before, audit-after and each
project's base.tar.gz under its project-protocol directory. Set
REPLAY_TOOLS to the directory containing go and
golangci-lint-1.54.2-darwin-arm64. Pin Codex CLI 0.172.0 on PATH,
REPLAY_MODEL=gpt-6.1-terra, REPLAY_BUDGET_SECONDS=600 and
REPLAY_OUTPUT=submissions. Run `python3 run_arms.py mux` and
`python3 run_arms.py logfmt` concurrently. Move submissions to a
separate evaluator directory as round1, round2 or round3 before
starting the next round. The launcher uses the local Codex login
and removes temporary credential copies on normal exit. Seal all
patches before replay. Fresh generations may differ.
