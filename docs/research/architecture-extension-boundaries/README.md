# Cobra and Tapable extension boundaries

On 2026-12-04 both projects' inherited tests passed with a deliberately
incorrect callback target. Tests added to two reference refactors caught
the faults through public calls. This establishes two reproducible examples
of a gap in the inherited suites. It gives no ranking of audit instructions.

## Provenance

The earlier experiment compared a checklist with two versions of the audit
instructions. Its temporary files were gone. The archived session retained
the task text, source refs, mutation and probe definitions, and a printed
Cobra audit-after diff from the initial run. Applying that diff reproduces
both Git blob prefixes printed in its headers (69551d2 and a577e44).
The original patch digest was unavailable. The initial diff cannot be
attributed to the later pinned rerun.

The remaining original candidate patches were unavailable. The two reference
patches were written with knowledge of the faults. They exercise the
recovered protocol and must be excluded from blind comparisons. The
six-arm comparison remains incomplete. No live model evaluation was run.

## Results

Counts are distinct native test IDs, including Go parents and subtests.
Probes run separately. All three clean candidates retained every inherited
ID and passing status and passed their project checks. Both pristine bases
and upstream revisions passed the independent probes. Upstream was checked
only with the probe. Each mutated base preserved the native inventory and
statuses while failing the designated probe assertion.

| Receipt | Base → candidate | Fault on candidate |
|---|---:|---|
| [Cobra recovered](cobra-recovered.json) | 351 → 355 | Literal patch overlaps. Separate adapted fault detected. |
| [Cobra reference](cobra-reference.json) | 351 → 352 | Only the new native test failed. |
| [Tapable reference](tapable-reference.json) | 65 → 66 | Only the new native test failed. |

### Cobra

Both refactors extract persistent pre- and post-hook dispatch from
Command.execute. The nearest provider still wins. The post hook belongs
to an ancestor but must receive the executed leaf. The probe calls
ExecuteContext through a three-level tree and checks the leaf, context,
arguments, run order and error propagation for both hook variants.

The recovered helper changes the argument name and returns errors directly,
so the original diff cannot apply. [The secondary check](secondary.sh)
changes only the receiver argument of both post callbacks in a fresh
patched tree. The success and post_error subtests report the wrong command,
which also fails their parent. The probe reports target=root.
[Secondary output](secondary.txt) is separate from the literal replay.
The reference test checks the plain post hook only.

### Tapable

The reference extracts lazy adapter installation into a shared function
used by construction and compilation reset. After the first call, a
register interceptor replaces the tap descriptor. Removing the reset
from intercept leaves the compiled function calling the old tap.
The new SyncHook test observes [1, 1] instead of [1, 2].
The probe exercises call, promise and callAsync on clean trees and stops
at the first failed assertion on mutated trees. The failure therefore
demonstrates stale synchronous dispatch only.

## Reproduction

[Evidence](evidence.tar.gz) contains tasks, patches, probes and git archives
with upstream licenses. Each refs.txt lists the base first and upstream
last. Tapable also lists the intermediate change. Sources are
[spf13/cobra](https://github.com/spf13/cobra) and
[webpack/tapable](https://github.com/webpack/tapable).
The JSON receipts include SHA-256 digests of each base, patch and mutation.

Use macOS arm64, Python 3.15.2, Go 1.21.13, golangci-lint 1.54.2,
Node 26.14.0, npm 11.21.3 and Yarn Classic 1.22.22 to match this run.
From the repository root, prepare dependencies with network access.

```sh
report="$PWD/docs/research/architecture-extension-boundaries"
evidence=$(mktemp -d)
new_output=$(mktemp -d)
locked_tapable=$(mktemp -d)
(cd "$report" && shasum -a 256 -c SHA256SUMS)
tar xzf "$report/evidence.tar.gz" -C "$evidence"
mkdir "$evidence/go-base"
tar xzf "$evidence/cobra-protocol/base.tar.gz" -C "$evidence/go-base"
(cd "$evidence/go-base" && go mod download)
tar xzf "$evidence/tapable-protocol/base.tar.gz" -C "$locked_tapable"
(cd "$locked_tapable" &&
 sed -i '' 's/registry.yarnpkg.com/registry.npmjs.org/g' yarn.lock &&
 npx yarn@1.22.22 install --frozen-lockfile --ignore-scripts)
export CGO_ENABLED=1 GOFLAGS="-mod=readonly -ldflags=-linkmode=external"
```

Run the [two reference commands](../../../evals/research/architecture-replay/README.md#cobra-and-tapable-replays)
in the same shell, then run the recovered case and compare all receipts.

```sh
python3 evals/research/architecture-replay/extension_replay.py cobra \
  --fixture "$evidence/cobra-protocol" \
  --patch "$evidence/cobra-protocol/recovered.patch" \
  --output "$new_output/recovered"
(cd "$evidence" && sh "$report/secondary.sh" "$new_output/secondary")
diff "$report/cobra-recovered.json" "$new_output/recovered/result.json"
for project in cobra tapable
do
  diff "$report/$project-reference.json" "$new_output/$project/result.json"
done
```
