# Architecture patch replay

The Blinker acceptance check reapplies an untouched patch to the source pinned
in the lifecycle-boundary evidence. It runs the complete Python 3.11 pytest
suite, compilation, Mypy, Ruff lint and format, and the historical style
hooks. It reports Pyright diagnostics separately because the historical tox
typing job uses Mypy. It verifies the archived package versions and Pyright
1.1.360 before running the replay.

From the repository root, with uv, Node, Git, and Python 3.11.4 or newer in
the Python 3.11 series:

```sh
replay_env=$(mktemp -d)
tar -xzf docs/research/architecture-lifecycle-boundary-replay/evidence.tar.gz -C "$replay_env"
uv venv --python 3.11 "$replay_env/venv"
uv pip sync --python "$replay_env/venv/bin/python" "$replay_env/blinker/requirements.freeze"
npm --prefix "$replay_env/blinker/block-1/pyright-node" ci
python3 evals/research/architecture-replay/replay.py \
  --python "$replay_env/venv/bin/python" \
  --pyright "$replay_env/blinker/block-1/pyright-node/node_modules/.bin/pyright" \
  --output "$replay_env/positive"
```

Use `--block 1 --arm checklist` or another frozen arm for a negative or
comparative replay. Use `--patch path/to/candidate.patch` for a local patch.
Run only patches whose code you trust. Each invocation requires a new output
directory. The runner preserves a copy of the exact patch, runs every check
with a deadline and records per-check logs and `result.json`.

The mutation qualifies when the clean baseline passes, the planted baseline
still passes its inherited suite, and the independent public-entry probe
fails at the frozen assertion. The candidate's original suite and probe must
pass before a separate planted copy is made. The runner compares collected
node IDs with the baseline and scores only failures at assertions in added
test nodes. Modified tests under existing node IDs need a separate review,
as do failures from fixtures or timeouts.

Exit 0 requires passing project checks, retaining all inherited test nodes,
and a detected mutation. The result
lists changed files and any caller claims supplied by the archived arm. Assess
whether those claims follow from source and whether the patch advances the
requested dependency independently of the mechanical gate.

## Cobra and Tapable replays

`extension_replay.py` takes the archived case directory and an untouched
patch. It recreates the pristine, upstream, planted control, candidate and
planted candidate trees independently. It records native Go or Jest test
IDs, raw project checks, probe results and the SHA-256 of the patch. It never
includes the independent probe in the native test inventory. See the
[case report](../../../docs/research/architecture-extension-boundaries/README.md)
for the pinned tools and evidence bundle.

Run only trusted patches in an isolated environment. With the case bundle
extracted, select the pinned Go compiler and golangci-lint on PATH and
populate the Go module cache from the archived `go.sum`. On macOS hosts
that require an LC_UUID, use `CGO_ENABLED=1` and
`GOFLAGS="-mod=readonly -ldflags=-linkmode=external"` for all Go checks.

```sh
python3 evals/research/architecture-replay/extension_replay.py cobra \
  --fixture "$evidence/cobra-protocol" \
  --patch "$evidence/cobra-protocol/reference.patch" \
  --output "$new_output/cobra"

python3 evals/research/architecture-replay/extension_replay.py tapable \
  --fixture "$evidence/tapable-protocol" \
  --patch "$evidence/tapable-protocol/reference.patch" \
  --node-modules "$locked_tapable/node_modules" \
  --output "$new_output/tapable"
```

Tapable uses the archived Yarn Classic lock. Only the package archive host
was mirrored to npmjs for this run. Prepare the dependency directory from a
copy of the base, and pass its `node_modules` to the replay. The replay adds
it as a symlink. Use a fresh output path for each invocation.

Exit 0 means the exact patch passed its native suite, project static checks,
independent pristine probe, and inherited-test retention checks with a valid
mutation control. `planted.failed_only_new_tests` is a lead for manual
assessment. Check the assertion text against the cause. The runner records
literal patch overlap separately and does not patch around it. Edited
inherited tests and nested Go tests whose parent also fails need source
review. Production progress and caller trace accuracy require inspection of
the patch and source.
