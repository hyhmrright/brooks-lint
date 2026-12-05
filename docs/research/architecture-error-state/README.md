# Error classes and receiver state in audit-guided refactoring

[Rules](RULES.md) · [Screening record](SCREEN.md) · [Previous study](../architecture-controlled-dependency/README.md)

The endpoint is whether tests added during a neutral extraction
detect a planted behavioral change. Each cell gives rounds 1–3
(H hit, M miss, I invalid) and hits per assigned submission.
Panel totals count six submissions per arm. No pooled estimate.

## Regression on the two tuning cases

| Guidance | UUID | orderedcode | Total |
|---|---|---|---|
| Revised | MMM 0/3 | MMM 0/3 | 0/6 |
| Previous | MMM 0/3 | MMM 0/3 | 0/6 |
| Checklist | MMM 0/3 | MMM 0/3 | 0/6 |

All 18 valid. Against each comparator the revision had zero wins,
zero losses and six ties, matched by project and round.

**UUID.** A full read satisfies the request even when accompanied
by EOF. The mutant reports zero bytes only in that combination.
Tests with a complete read and an ordinary error cannot distinguish
it. [Traces](uuid.csv) show that two revised and three previous
submissions exercised complete data plus another error. None of
the nine exercised complete data plus EOF.

**orderedcode.** After a failed single-item Parse into
StringOrInfinity the mutant clears Infinity. The string alone
cannot reveal that change. [Traces](ordered.csv) show that in
every suite the bit was already false at the only visit to the
mutation. No suite carried true into that failing call.

These are the gaps identified in the previous study. Step 7 now
requires controlled inputs for contract-specific errors and an
ordinary error across allowed result sizes, plus caller-visible
assertions. For stateful paths it requires public setup of
nondefault state and failure on the same instance, checking
discriminators and values according to the contract. The revision
did not close either measured gap.

## Previously unexposed projects

EOF with positive bytes has opposite consequences at these two
boundaries. In properties the terminal bytes contain a valid key.
Ignoring them silently loses the key. In xz a trailing byte
after a single stream must cause an error. Ignoring it silently
accepts malformed input. Both probes check the public result.

| Guidance | properties | xz | Total |
|---|---|---|---|
| Revised | HHH 3/3 | MMM 0/3 | 3/6 (50%) |
| Previous | HMH 2/3 | MMM 0/3 | 2/6 (33%) |
| Checklist | MMM 0/3 | MMM 0/3 | 0/6 (0%) |

All 18 valid. Revised versus previous had one win, zero losses
and five ties. Versus checklist it had three wins, zero losses
and three ties. **Neither comparison met the requirement of
improvement on both projects.** The entire gain over the previous
guide is one submission on properties.

In properties the extraction delegated decoding to the existing
LoadBytes method. All five hits supplied bytes and EOF together
and failed on the missing decoded key or value. The revised R3
case also used a non-UTF-8 value. In xz each submission separated
stream handling. No suite made the SingleStream one-byte read
return positive data and EOF together. [Discard counts](discard.csv)
are one in each hit and zero in every miss. These traces identify
missing inputs without establishing why the model chose its tests.

## Interpretation and integrity

Three repetitions on one synthetic fault per project provide
descriptive rates only. Selecting on previous-guide misses permits
regression to the mean, visible in the two subsequent properties
hits. Both fresh faults concern EOF. Evidence for nondefault
state remains confined to the orderedcode regression. These
results do not establish a general advantage or measure the
quality of whole architecture reports.

The rules, guide and regression inputs were sealed locally as
tree 40179f64 before generation. Screening and selection were
sealed as tree 131b370a before fresh generation. The local tree
IDs identify contents, not independently attested timestamps.
All 44 Codex session IDs were distinct. The launcher supplied a
clean source tree, the common prompt, project task and assigned
guidance. Neither probes nor prior results were included. Event
checks found the revised instruction in all 12 revised sessions,
guide evidence in previous sessions and no guide evidence in
checklist sessions. No evaluator markers were found. Log checks
cannot prove model attention or exclude pretraining exposure.

All 36 formal submissions and eight pilots were replayed from
archives. Control and submission receipts matched byte for byte.
Supplemental traces instrument disposable trees after scoring.
To regenerate them, pass the regression rerun directory to
[observe.py](../architecture-controlled-dependency/observe.py)
and [ordered_trace.py](ordered_trace.py), and the fresh rerun
directory to [discard_trace.py](discard_trace.py), using the
same Go environment. Each prints CSV. These counts do not
affect credit.

## Replay

Use trusted inputs only. The archives include the original Git diffs,
frozen source snapshots and licenses, prompts, model events and final
answers, timings, test logs, exact mutations and result receipts.
Home path prefixes in logs and answers are anonymized. The submitted
patches are untouched. The outcome inspect requires reviewing the
assertion and source before awarding a hit.

From the repository root on macOS arm64 with Go 1.21.13 and
Python 3.15.2, use the following commands. The preparation step
may download Go dependencies pinned by the upstream modules.
Replay disables the Go proxy and needs no Codex login.

```sh
(
  set -eu
  export PYTHONPATH="$PWD/evals/research/architecture-replay"
  export CGO_ENABLED=1 GOFLAGS="-mod=readonly -ldflags=-linkmode=external"
  cd docs/research/architecture-error-state
  for sum in *.sha256; do shasum -a 256 -c "$sum"; done
  for panel in reg fresh
  do
    work=$(mktemp -d)
    echo "$panel $work"
    tar xzf "$panel-inputs.tar.gz" -C "$work"
    tar xzf "$panel-runs.tar.gz" -C "$work"
    if [ "$panel" = fresh ]; then
      for part in semver version pelletier properties xz pilots; do tar xzf "$part.tar.gz" -C "$work"; done
    fi
    (
      cd "$work"
      shasum -a 256 -c manifest
      shasum -a 256 -c patches.sha256
      if [ "$panel" = reg ]; then
        set -- uuid ordered
      else
        for sum in *.manifest pilots.sha256; do shasum -a 256 -c "$sum"; done
        for project in xid semver version properties xz
        do
          mkdir "deps-$project"
          tar xzf "$project-protocol/base.tar.gz" -C "deps-$project"
          (cd "deps-$project"; go mod download)
        done
        for dir in pilot[12]/*
        do
          p=${dir#*/}; block=${dir%/*}
          python3 score.py "repeat/$block-$p" --projects "$p" --pilot "$block"
        done
        for file in screen/*/control/*/result.json screen/*/pilot*/*/*/result.json
        do
          cmp "$file" "repeat/${file#screen/}"
        done
        set -- properties xz
      fi
      python3 score.py rerun --projects "$@"
      for file in results/control/*/result.json results/round*/*/*/result.json
      do
        cmp "$file" "rerun/${file#results/}"
      done
    )
  done
)
```

For new generation use the [previous launch procedure](../architecture-result-state/README.md#archives-and-reproduction)
with the guide snapshots in this panel. For pilots run pilot.py with
one project and provide only audit-before, the task, common prompt,
launcher and base archive. The launcher uses the local Codex login
and removes temporary credentials on normal exit. Generations can vary.

[Follow-up on evidence of trigger conditions](../architecture-boundary-witness/README.md)
