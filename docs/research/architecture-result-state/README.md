# Testing joint outcomes and state after failure

The [controlled-dependency follow-up](../architecture-controlled-dependency/README.md)
measured the UUID activation gap and tested another revision on these
tuning cases and two screened projects. Its scores are separate.

**The new guide improved detection on pflag only.** UUID remained
undetected in every round. On the two fresh projects all three
conditions detected every planted fault. Neither panel met its
two-project improvement criterion against either comparator.
All 36 sessions were valid. The panels are scored separately.

## Regression on tuning cases

These tasks and faults are identical to the
[screened UUID and pflag panel](../architecture-screened-paths/README.md).
All submissions here are fresh. H means an attributed native hit and
M a valid miss. Sequences run from round 1 to round 3.

| Guidance | UUID | pflag | Panel |
|---|---|---|---:|
| New revision | MMM · 0/3 | HHH · 3/3 | 3/6 (50%) |
| Previous revision | MMM · 0/3 | MHM · 1/3 | 1/6 (16.7%) |
| Checklist | MMM · 0/3 | MHM · 1/3 | 1/6 (16.7%) |

The revision won twice, lost zero times and tied four times against
each comparator. It improved on pflag only. It did not meet the
two-project rule against either comparator.

All nine UUID patches separated random byte acquisition from assembly.
Their tests left the full-buffer-plus-EOF case unobserved. A short
read ending in EOF and a full read followed by EOF are distinct from
a full read with EOF in the same call. The independent reader supplied
16 bytes and EOF together. The planted wrapper discarded the bytes.

All nine pflag patches separated value application from tracking.
The three revised tests explicitly inspected tracking after a later
failed update. In round 1 the custom value became "bad" on error
and the test required Changed to remain true. The mutant cleared it.
The previous guide and checklist also detected this in round 2.
Their four misses checked rejection before success. The same bit
was already false at that point.

## Fresh projects

| Guidance | Snappy | semver | Panel |
|---|---|---|---:|
| New revision | HHH · 3/3 | HHH · 3/3 | 6/6 (100%) |
| Previous revision | HHH · 3/3 | HHH · 3/3 | 6/6 (100%) |
| Checklist | HHH · 3/3 | HHH · 3/3 | 6/6 (100%) |

Against each comparator the new guide had zero wins, zero losses
and six ties. Both comparators reached the maximum. The new
submissions exercised the intended behaviors, but these cases
cannot establish an incremental benefit.

**Snappy.** All nine patches extracted chunk emission. Each added
a test for a sink failure after progress. Native assertions observed
zero where they expected 65,536 consumed bytes. The error itself
still propagated. This is partial progress with an error. It does
not resolve the missed complete-input boundary in UUID.

**semver.** The nine patches separated input conversion and version
handling. All detected the old value surviving a JSON version-parse
failure. In the first revised run, JSON decoding of 2.3.4 succeeded,
a numeric JSON input failed with that version intact, then an invalid
version string failed and the test expected the zero version.
The two error paths have different receiver effects. Some tests
initialized a nonzero receiver directly. A hit measures the final
state distinction and does not imply that every test performed a
successful decode on that receiver first.

## Design and scope

The [rules](RULES.md) and [guide](../../../skills/brooks-audit/architecture-guide.md)
were fixed before generation. The previous guide is the Step 7
revision in 3436565. The only guidance change is eight lines about
joint outcomes, completion boundaries and public state after failure.
In the bundles audit-after means new and audit-before means previous.
The checklist, common prompt and generation launcher are unchanged.

The evaluator sealed the rules, guide and regression inputs as Git tree
a57ea2a2e36cf45c4891e4f346fffdd6cf89e6ca before the first session.
After scoring regression, it screened the two fresh projects below.
Both passed, with no exclusions or model pilots. Their inputs were
fixed in tree f3f59396bddc9954265c34c428b9ef37130d803b before fresh
generation. These are local freeze points. The commits were pushed
after repository validation. Neither guide changed between panels.

Module-path searches in guidance and research report history found
no documented tuning on either fresh project. These are synthetic
regressions in dependency-free Go snapshots. Undocumented exposure
cannot be excluded. The evaluator knew the faults and chose both
projects for the two targeted behaviors. Each task named the intended
extraction. Three generations on one fault per project cannot measure
population effects or separate the effects of individual guide sentences.

- [golang/snappy v0.0.4](https://github.com/golang/snappy/tree/544b4180ac705b7605231d4a4550a1acb22a19fe).
  A buffered writer emits two compressible chunks in one public Write.
  The sink accepts the first and rejects the second. The base returns
  65,536 consumed bytes and the sink error. The mutant returns zero
  with the same error.
- [blang/semver v4.0.0](https://github.com/blang/semver/tree/af3461a9cbcf1f3f5889d21b83f5ef63880c33a8/v4).
  The fixture contains the v4 module and root license. The JSON probe
  loads "1.2.3", then decodes the JSON string "bad" into the same
  receiver. Version parsing fails and the base assigns "0.0.0".
  The mutant restores the old version on error. This tests preservation
  of existing behavior, without assuming that rollback is always correct.

The fresh evaluator renames the original public method and adds a
fixed wrapper in the same file. The regression evaluator is unchanged.
Only the mutation placement code and default project list differ.
There are no candidate-specific mutations.

## Verification

Both panels used identical guide snapshots and model settings.
There were 36 distinct session IDs, no timeouts and no replacements.
All 12 new-guide event streams contain the added instruction.
Previous-guide streams record guide reads. No participant reads
of evaluator materials, historical results or other submissions
were observed. Separate homes and worktrees do not prevent every
host read. The evaluator reviewed assertion attribution manually.

Every clean submission passed native tests, vet, baseline-relative
formatting and the independent probe. Under mutation every probe
observed the designated wrong result and inherited native statuses
remained unchanged. The controls contained 202 UUID, 177 pflag,
31 Snappy and 37 semver test IDs. Original diffs were sealed before
scoring each panel. None was repaired. A second replay from the
archives reproduced all 36 submission and four control receipts
byte for byte.

## Archives and reproduction

| Panel | Frozen inputs | Original submissions and replay logs |
|---|---|---|
| Regression | [reg-inputs](reg-inputs.tar.gz) | [reg-runs](reg-runs.tar.gz) |
| Fresh | [fresh-inputs](fresh-inputs.tar.gz) | [fresh-runs](fresh-runs.tar.gz) |

Each input archive contains source snapshots and licenses, guides,
tasks, probes, mutation definitions, control receipts, launcher and
evaluator. Each run archive includes original Git diffs, prompts,
answers, event streams, timings, native logs, mutation diffs and
receipts. Home path prefixes are anonymized in logs and answers.
The automated outcome inspect requires manual attribution to the fault.

From the repository root on macOS arm64 with Go 1.21.13 and
Python 3.15.2, replay trusted archives offline without model access.

```sh
(
  set -eu
  export PYTHONPATH="$PWD/evals/research/architecture-replay"
  export CGO_ENABLED=1 GOFLAGS="-mod=readonly -ldflags=-linkmode=external"
  cd docs/research/architecture-result-state
  for panel in reg fresh
  do
    work=$(mktemp -d)
    for part in inputs runs
    do
      shasum -a 256 -c "$panel-$part.sha256"
      tar xzf "$panel-$part.tar.gz" -C "$work"
    done
    (
      cd "$work"
      shasum -a 256 -c manifest
      shasum -a 256 -c patches.sha256
      case "$panel" in
        reg) set -- uuid pflag ;;
        fresh) set -- snappy semver ;;
      esac
      python3 score.py rerun --projects "$@"
      for file in results/control/*/result.json results/round*/*/*/result.json
      do
        cmp "$file" "rerun/${file#results/}"
      done
    )
  done
)
```

For live generation copy only run_arms.py, both guidance directories,
protocol and the two base archives in their respective project-protocol
directories into a new launcher directory per round. Use the pinned
CLI and model in RULES.md. Set REPLAY_TOOLS to the parent of go and
golangci-lint-1.54.2-darwin-arm64, REPLAY_BUDGET_SECONDS to 600 and
REPLAY_OUTPUT to submissions. Invoke python3 run_arms.py once per
project concurrently. Move submissions into the evaluator directory
as round1, round2 or round3. Hash all patches before replay.
The launcher uses the local Codex login and removes temporary
credential copies on normal exit. New generations may differ.
