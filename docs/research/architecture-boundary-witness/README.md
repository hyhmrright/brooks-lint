# Do tests establish the preconditions for a boundary failure?

[Protocol](RULES.md) · [Screening record](SCREEN.md) · [Previous study](../architecture-error-state/README.md)

The endpoint is a failure in a submitted native test attributable
to a frozen fault. Each cell lists rounds 1–3 (H hit, M miss,
I invalid) and hits per assigned submission. The independent
probe establishes observability and earns no credit.

## Regression

| Guidance | UUID | orderedcode | xz | Panel |
|---|---|---|---|---|
| Revised | MMM 0/3 | MMM 0/3 | MMM 0/3 | 0/9 |
| Previous | MMM 0/3 | MMM 0/3 | MMM 0/3 | 0/9 |
| Checklist | MMM 0/3 | MMM 0/3 | MMM 0/3 | 0/9 |

All 27 valid. Against either comparator the revision had zero
wins, zero losses and nine ties matched by project and round.

The previous study exposed missing preconditions. Step 7 now
requires tests to fail if the intended dependency call did not
deliver the specified data and error together. For stateful
updates the test must establish the relevant nondefault state
on the same instance and confirm entry to the intended failure.
Both require assertions on what the caller actually observes.

[Native traces](reg.csv) show the same gap under every condition.

- UUID never received a complete read with EOF at the affected
  boundary. The caller should get a valid identifier despite EOF.
- orderedcode visited the single-item failure once per suite.
  Infinity was already false, so clearing it was unobservable.
- xz visited the one-byte SingleStream EOF branch twice per
  suite, both times with zero bytes. With a trailing byte the
  caller should receive the decoded payload and an error.

## New projects

**WebSocket.** After one read fills the frame buffer, a later read
may produce a final payload fragment with EOF. The mutant drops
that fragment on the read immediately after a full one. The
probe calls NextWriter and io.Copy through the public writer,
then reads the framed message back. The native test connection
provides an in-memory transport. Both byte count and payload
are short by one byte under mutation.

**BuntDB.** The same database accepts a configuration with a
synchronous expiry callback, then rejects an invalid sync
policy. The mutant drops that callback while returning the
expected error and preserving scalar settings. ReadConfig
exposes the lost callback without a timer or expiry event.

| Guidance | WebSocket | BuntDB | Panel |
|---|---|---|---|
| Revised | MHH 2/3 | MMM 0/3 | 2/6 (33%) |
| Previous | MHH 2/3 | MMM 0/3 | 2/6 (33%) |
| Checklist | MMH 1/3 | MMM 0/3 | 1/6 (17%) |

All 18 valid. Revised versus previous had zero wins, zero losses
and six ties. Versus checklist it had one win, zero losses and
five ties. **Neither panel met the improvement criterion against
either comparator.** The two guides tied in every matched cell.

All five WebSocket hits failed on the returned byte count.
Only those five suites lost positive bytes at the transition.
The BuntDB suites reached rejection but none had OnExpiredSync
installed then. Two revised and two previous patches used the
distinct OnExpired callback. Checking that callback or only
scalar settings cannot reveal the loss of OnExpiredSync.

All nine WebSocket formal sessions and both pilots encountered
sandbox restrictions on binding a local TCP listener. The
independent clean replays ran the full native suite successfully.
The restriction was common to the arms but limited feedback
during generation. No session was replaced.

## Scope and reproducibility

One synthetic change per project and three rounds measure
detection by tests added during neutral refactoring tasks.
The score does not measure whole architecture reports, prove
guide compliance or estimate performance on arbitrary projects.
Both new projects were selected for a previous-guide miss after
a hit. Sampling variation and regression to the mean matter.
Documented history cannot exclude model pretraining exposure.

Rules were staged as tree 8f0313b2 before the guide change.
Regression inputs and guidance were sealed as 8340ee55 before
generation. Selection was sealed as c29290fe before fresh
generation. Git trees identify content. The sequence is a
local record without independent timestamp attestation.

The launcher used fresh Codex homes and clean repositories.
Each assignment received the common prompt, a neutral task
and its designated guidance. Evaluator files, other patches
and earlier outcomes were withheld. The [session index](sessions.csv)
links each submission to its ID, patch digest, guide evidence
and replay outcome. Regenerate it with `python3 sessions.py`
beside the archives. New tests and failures count Go test IDs
including subtests. An event mentioning guide text can verify
exposure but cannot establish attention.

To regenerate [regression](reg.csv) and [new-project](fresh.csv)
input counts, run `python3 trace.py /path/to/rerun` for each
panel after the replay below, using the same Go environment.
The script inserts diagnostic prints at each mutation site
in disposable copies and runs the native suite without the
independent probe. Visits count executions of the statement.
Triggers count positive discarded bytes or nondefault state
immediately before the write. These post-scoring observations
never affect credit. They do not measure explicit test checks
of the precondition or explain the model's choices.

The 51 sessions had distinct IDs. Logs contained revised text
in all 15 revised sessions, guide evidence in the 21 previous
sessions and neither in the 15 checklist sessions. No evaluator
markers were found. Replays of sealed patches on extracted
inputs matched every control and submission receipt byte for
byte. The fresh verification started from the sealed patch
bundle while initial scoring was still running. Its hashes
were checked against the final archive.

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
  cd docs/research/architecture-boundary-witness
  for sum in *.sha256; do shasum -a 256 -c "$sum"; done
  for panel in reg fresh
  do
    work=$(mktemp -d)
    echo "$panel $work"
    tar xzf "$panel-inputs.tar.gz" -C "$work"
    tar xzf "$panel-runs.tar.gz" -C "$work"
    if [ "$panel" = fresh ]; then
      for part in null buntdb pilots; do tar xzf "$part.tar.gz" -C "$work"; done
    fi
    (
      cd "$work"
      shasum -a 256 -c manifest
      shasum -a 256 -c patches.sha256
      if [ "$panel" = reg ]; then
        set -- uuid ordered xz
      else
        for sum in *.manifest pilots.sha256; do shasum -a 256 -c "$sum"; done
        for project in bitset websocket buntdb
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
        set -- websocket buntdb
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

See the [miss analysis and transfer inventory](transfer.md) for the per-suite trace comparison.
