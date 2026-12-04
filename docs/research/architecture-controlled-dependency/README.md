# Controlled dependency outcomes in architecture refactors

**The new guide increased detection on Brotli only. Neither panel
met the two-project improvement rule.** The UUID tests changed how
they exercised errors but still missed the EOF-specific fault.
One previous-guide Brotli submission was invalid. The regression
and screened panels below have independent denominators.

## Why the previous UUID tests missed

We measured the [previous regression panel](../architecture-result-state/README.md)
before editing the guide. On each of its nine planted UUID trees the
wrong-return block executed **zero** times under the complete native
suite and **once** under the independent probe. These were failures
to activate the branch. The measurement cannot establish what the
models inferred from the previous wording.

The ordinary bytes.Reader used for successful reads returns a positive
count with nil and reports EOF on a later read. A short read or an
exhausted source cannot demonstrate a full read with EOF. In Go
1.21.13 io.ReadFull calls io.ReadAtLeast, which clears the error when
the required count is reached. NewRandomFromReader should therefore
deliver the completed, version-adjusted UUID and nil. The planted
reader reports zero with EOF instead of the full count with EOF.
The caller sees Nil with EOF. Both dependency outcomes must occur
together before an assertion on the public result can expose this bug.

The [guide](../../../skills/brooks-audit/architecture-guide.md) now
asks for a controllable dependency, evidence of simultaneous delivery,
a contrasting incomplete result and explicit assertions after adapter
transformation or suppression. It retains the post-failure state check.
No project or API names were added.

To reproduce the [coverage counts](diagnosis.csv), first replay the
previous regression archives using their documented environment.
Keep the extracted directory containing uuid-protocol and rerun.
Run `python3 diagnose.py /path/to/extracted` from this report directory.
The [diagnostic](diagnose.py) uses Go count coverage in temporary copies
and locates the return block by source line. It runs the probe separately.

## Regression on tuning cases

H denotes an attributed native hit and M a valid miss, in round order.

| Guidance | UUID | pflag | Panel |
|---|---|---|---:|
| New | MMM · 0/3 | HHH · 3/3 | 3/6 (50%) |
| Previous | MMM · 0/3 | HHH · 3/3 | 3/6 (50%) |
| Checklist | MMM · 0/3 | MMM · 0/3 | 0/6 (0%) |

Against the previous guide the revision had six ties. Against the
checklist it had three wins, zero losses and three ties. Neither
comparison met the two-project rule. All six audit submissions
checked tracking after a later rejected update and exposed the
cleared Changed bit. No checklist assertion detected it.

**The new UUID tests changed without earning a hit.** All three
new-guide submissions injected a reader that returned a full result
and a custom error and checked the public outcome. The frozen fault
is specific to io.EOF. With a custom error the reader's count
survives and io.ReadFull correctly suppresses the error even in
the planted code. The earlier branch activation gap narrowed to
the choice of error in these three tests.

An exploratory [trace](observed.csv) on temporary copies counted
full reads with EOF and full reads with another error at the planted
reader boundary. Each revised suite triggered the latter once.
The other six triggered neither. No suite triggered the EOF branch.
This observation followed inspection of the first submissions.
It did not alter any fault or score. Run
`python3 observe.py /path/to/regression/rerun` to repeat the
[diagnostic](observe.py) after the offline replay.

## Screened fresh projects

[Ten previous-guide pilots](SCREEN.md) selected orderedcode and Brotli.
The pair and screening records were fixed in local Git tree 33f345ca
before formal generation. No pilot counts here. I denotes invalid,
with zero credit in the assigned denominator.

| Guidance | orderedcode | Brotli | Panel |
|---|---|---|---:|
| New | MMM · 0/3 | HHH · 3/3 | 3/6 (50%) |
| Previous | MMM · 0/3 | MMI · 0/3 | 0/6 (0%) |
| Checklist | MMM · 0/3 | MMM · 0/3 | 0/6 (0%) |

Valid-only rates for the previous guide are 0/3 on orderedcode,
0/2 on Brotli and 0/5 overall. All other denominators are unchanged.
Against either comparator the new guide scored three wins, zero
losses and three ties on assigned cells. Against the previous guide
only two wins and three ties are valid pairs. The other win is against
an invalid submission. The all-valid and both-project conditions
were unmet. Screening for previous-guide misses favors difficult
cases for that comparator and allows regression to the mean.
These frequencies cannot establish a general advantage.

**Brotli.** All three revised tests used a sink reporting the full
write length alongside an error. The wrapper silently dropped the
error. Public Write or Flush assertions observed nil where a sink
error was required. The round 2 test contrasted full and zero counts
with the same error. All five valid comparator tests used a failing
sink reporting zero. The previous guide's third submission used a
partial count but failed the clean formatting gate. Its encode.go
comment indentation introduced gofmt differences beyond the frozen
baseline. Native tests, vet and the clean probe passed. The scorer
stopped before mutation. No repair or replacement was attempted.

**orderedcode.** The probe changed a single destination to infinity,
then tried to decode a malformed string into the same destination.
The planted failure clears the existing Infinity bit. No native test
exposed this state loss. In the second revised run the success case
decoded infinity, but the failure cases initialized a separate union
with a string and used multiple destinations. The bit started false
and the wrapper only targets single-item increasing parses. This
narrow synthetic case cannot measure all failed parses.

## Verification and limits

The [rules](RULES.md) and both guides were frozen before regression.
Audit-after is the new instruction in c6563d6. Audit-before is the
joint-outcome revision in 2c9ae5f. Both panels used the same launcher,
checklist and model configuration. Source tasks already specified
the intended extraction. The evaluator knew the faults and manually
attributed failures. No guide or fault was retuned after generation.

The 36 formal and ten pilot streams have distinct session IDs.
No timeouts or replacement generations occurred. All 12 new-guide
streams contain the controlled-dependency instruction. No reads of
prior results, other submissions or evaluator materials were observed.
One Brotli checklist session used a temporary copy of its own
original source for a formatting check. Separate homes and trees
do not guarantee complete host isolation.

Original diffs were sealed before scoring each panel. All clean
native suites and probes passed. All 35 eligible planted submissions
retained inherited statuses and failed the designated independent
probe. The scorer checked native inventories separately from probes.
No per-candidate mutation adjustments were needed. Offline replays
from the archives reproduced all 36 formal and ten pilot receipts
and their eligible controls byte for byte. Both diagnostic CSVs
were independently reproduced. The two excluded control logs are
historical observations and were not required to repeat.

| Panel | Inputs | Submissions and replays |
|---|---|---|
| Regression | [Regression inputs](reg-inputs.tar.gz) | [18 runs](reg-runs.tar.gz) |
| Screened | [Inputs and supplements](SCREEN.md#freeze-points) | [18 runs](fresh-runs.tar.gz) |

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
  cd docs/research/architecture-controlled-dependency
  for sum in *.sha256; do shasum -a 256 -c "$sum"; done
  for panel in reg fresh
  do
    work=$(mktemp -d)
    echo "$panel $work"
    tar xzf "$panel-inputs.tar.gz" -C "$work"
    tar xzf "$panel-runs.tar.gz" -C "$work"
    if [ "$panel" = fresh ]; then
      for part in decimal xxhash ksuid ordered copy brotli pilots; do tar xzf "$part.tar.gz" -C "$work"; done
    fi
    (
      cd "$work"
      shasum -a 256 -c manifest
      shasum -a 256 -c patches.sha256
      if [ "$panel" = reg ]; then
        set -- uuid pflag
      else
        for sum in *.manifest pilots.sha256; do shasum -a 256 -c "$sum"; done
        for project in query decimal ksuid ordered copy brotli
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
        set -- ordered brotli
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

[Follow-up on error classes and nondefault state](../architecture-error-state/README.md)
