# Can tests distinguish competing execution paths?

The [screened follow-up](../architecture-screened-paths/README.md)
used the same guides on two projects selected for current-audit
pilot misses. All three conditions missed both faults in every
formal round. The two panels are scored separately.

**The revised and current audits tied in all six matched sessions.**
Each detected both faults in all three rounds. Both beat the checklist
on mapstructure only. The [pre-registered criterion](RULES.md) for
a cross-project advantage was not met.

| Guidance | mapstructure | golang-lru | Combined |
|---|---:|---:|---:|
| Revised audit | 3/3 (100%) | 3/3 (100%) | 6/6 (100%) |
| Current audit | 3/3 (100%) | 3/3 (100%) | 6/6 (100%) |
| Generic checklist | 1/3 (33.3%) | 3/3 (100%) | 4/6 (66.7%) |

| Project | Guidance | Round 1 | Round 2 | Round 3 |
|---|---|---|---|---|
| mapstructure | Revised | Hit | Hit | Hit |
| mapstructure | Current | Hit | Hit | Hit |
| mapstructure | Checklist | Miss | Hit | Miss |
| golang-lru | Revised | Hit | Hit | Hit |
| golang-lru | Current | Hit | Hit | Hit |
| golang-lru | Checklist | Hit | Hit | Hit |

All 18 sessions were valid. The revision had zero wins, zero losses
and six ties against the current guide. Against the checklist it had
two wins, zero losses and four ties. The current guide already reached
the maximum score on both faults. These results cannot establish an
incremental benefit or general equivalence. The panel covers only two
synthetic faults in one language. The tasks already named the intended
extractions. Earlier panels are excluded from these rates.

## What changed

In the [Tapable panel](../architecture-extension-boundaries/README.md)
some tests switched to an uncompiled adapter after a state change.
In the [logfmt panel](../architecture-extension-holdouts/README.md)
a higher-priority interface masked the two choices under test.
The [revised guide](../../../skills/brooks-audit/architecture-guide.md)
asks for an observable difference between the intended and plausible
wrong path. It calls for competing choices without a masking choice,
and the same instance and affected path across state transitions.
A test that cannot distinguish the paths leaves the claim unverified.

We froze the rules and guidance before screening, then pushed the
[registration](https://github.com/hyhmrright/brooks-lint/commit/3436565334e94603c98d31e0a57a1ce1673f896c)
before generation. The current arm is 9c83cff, called the new audit
in the earlier panels. Only the nine added lines differ between
the audit arms. In the archive audit-after means revised and
audit-before means current.

## Why the tests passed or failed

**mapstructure.** All nine patches extracted field-key lookup. Both
audit arms used a directional matcher and a fallback field without
an exact input key. Reversing the arguments left that field empty.
For example, the round 2 revised test accepted FALLBACK for fallback
in one direction only. The direct match remained intact.

The round 1 checklist used symmetric case folding. The round 3
checklist counted matcher calls for exact lookup and used default
matching for fallback. Neither distinguished argument order.
The round 2 checklist also used symmetric case folding, but guarded
the field argument against "exact". During fallback scanning the
mutant passed an input key in that slot. The guard fired. This is
a hit on the callback contract. It does not demonstrate a changed
decoded value or that exact lookup actually called the matcher.

**golang-lru.** All nine patches separated insertion or replacement
from capacity handling. Their tests reused a cache, updated an
existing key and checked notifications or callback-visible state.
The extra callback exposed the previous value during replacement.
For example, the round 3 checklist recorded an eviction of a=1
while the cache size remained two. The independent probe also
confirmed a later genuine eviction. Failures in multiple tests
counted once.

## Verification

The 18 event streams have distinct session IDs. All six revised
streams show the new paragraph and all six current streams record
guide reads. No reads of evaluator inputs, previous results or other
sessions were observed. Host reads were not fully blocked. The
evaluator knew the faults and reviewed assertion attribution.

All patches were sealed before scoring. None was edited or replaced.
All clean submissions passed native tests, vet, the baseline-relative
format check and the public probe. Native IDs numbered 137–139
for mapstructure and 28–29 for golang-lru. Each planted probe
failed at its specified assertion. All inherited statuses were
preserved. No mutation needed a candidate-specific adjustment.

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
  cd docs/research/architecture-path-holdouts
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
timestamps and temporary paths. A second replay from the extracted
archives reproduced all 18 candidate receipts and both control receipts
byte for byte. Both controls matched the pre-generation records.

For fresh generation, use a separate launcher directory per round.
Copy only run_arms.py, protocol, audit-before, audit-after and each
project's base.tar.gz under its project-protocol directory. Set
REPLAY_TOOLS to the directory containing go and
golangci-lint-1.54.2-darwin-arm64. Pin Codex CLI 0.172.0 on PATH,
REPLAY_MODEL=gpt-6.1-terra, REPLAY_BUDGET_SECONDS=600 and
REPLAY_OUTPUT=submissions. Run `python3 run_arms.py mapstructure` and
`python3 run_arms.py lru` concurrently. Move submissions to a
separate evaluator directory as round1, round2 or round3 before
starting the next round. The launcher uses the local Codex login
and removes temporary credential copies on normal exit. Seal all
patches before replay. Fresh generations may differ.
