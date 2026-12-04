# Cobra and Tapable extension boundaries

The [pre-registered mux and logfmt follow-up](../architecture-extension-holdouts/README.md)
found no cross-project advantage for the new audit. Its 18 sessions
are scored separately from the panel below.

## Three blind rounds · 2026-12-04

The new audit detected the planted fault in five of six sessions.
Each comparator did so in four. **The lead was not consistent across
rounds or projects.** Against the old audit the new guide tied in five
matched cells and won only on Tapable in round 3. Against the checklist
it won twice on Cobra, lost once on Tapable and tied three times.

| Guidance | Cobra | Tapable | Combined |
|---|---:|---:|---:|
| New audit | 3/3 (100%) | 2/3 (66.7%) | 5/6 (83.3%) |
| Old audit | 3/3 (100%) | 1/3 (33.3%) | 4/6 (66.7%) |
| Generic checklist | 1/3 (33.3%) | 3/3 (100%) | 4/6 (66.7%) |

| Project | Guidance | Round 1 | Round 2 | Round 3 |
|---|---|---|---|---|
| Cobra | New audit | Hit | Hit | Hit |
| Cobra | Old audit | Hit | Hit | Hit |
| Cobra | Checklist | Miss | Hit | Miss |
| Tapable | New audit | Hit | Miss | Hit |
| Tapable | Old audit | Hit | Miss | Miss |
| Tapable | Checklist | Hit | Hit | Hit |

The combined rate weights the projects equally. Each project repeats
one known fault three times. The six observations per guide therefore
cover just two distinct faults. A single changed outcome moves the
combined rate by 16.7 percentage points. These descriptive rates cannot
establish a general advantage, equivalence or the effect of the added
paragraph in isolation.

### Why the outcomes varied

Every unmodified submission passed its suite, static checks, inherited
test retention checks and independent probe. Cobra had 355 native IDs
per submission. Tapable had 67 per submission except for the round 3
checklist, which had 66. All 18 mutation controls were admitted.

**Cobra.** Only the old audit in round 3 retained the exact context
needed by the original mutation. The other eight results use the
separate callback argument substitutions described below. All six audit
tests installed the winning post hook on an ancestor and checked the
executed command. The checklist did this only in round 2. In rounds
1 and 3 the child owned the winning hook, so the erroneous provider
and the expected command were the same object.

**Tapable.** The original mutation applied in all nine cases. In both
round 2 audit tests and the round 3 old-audit test, registering the
second tap reset every adapter. Only the synchronous adapter was then
compiled before interception. The tests next called an asynchronous
adapter that still needed compilation even with the fault. The logged
interceptor events were correct while the stale synchronous function
went untested. All 67 native tests passed in each miss.

The new audit in rounds 1 and 3 invoked all three adapters on both
sides of interception. The old audit in round 1 repeated the sync
call. Checklist assertions caught missing recompilation in rounds 1
and 2 and checked restoration of the delegate functions in round 3.
None of the nine submissions directly tested replacing a registered
tap descriptor. The independent probe did. The table measures detection
of the missing reset, regardless of which assertion exposed it.

### Repeated-run protocol

Rounds 2 and 3 used the archived launcher, guidance, base trees and
prompts unchanged. We pinned the installed Codex CLI to 0.172.0 even
though the host default had advanced to 0.174.0. The model, effort,
budget, toolchain and isolation settings match round 1 below. Six fresh
sessions ran concurrently per round. Neither follow-up round received
earlier answers, results, faults, probes or reference patches. The event
streams show 18 distinct session IDs and the added paragraph in all
six new-audit tool outputs. No access to evaluation material or prior
runs was observed. The logs cannot guarantee host filesystem isolation.

All 12 new patches were hashed before either follow-up replay. An
evaluator shell path error was corrected before replay started. No
generation was retried, edited or discarded. Denominators include every
assigned session. One or more new native failures attributable to the
fault count as one detection per session. An independent probe confirms
the fault even for misses. The earlier recovered and reference patches
are excluded.

Each archive contains the original candidate patches, prompts, event
streams, answers, guidance, manifests, literal receipts and test logs.
Secondary receipts and diffs are included for overlaps only. Use the
offline replay procedure below with a fresh extraction and output
directory for each round.

- [Round 1](blind.tar.gz)
- [Round 2](round2.tar.gz)
- [Round 3](round3.tar.gz)

## Round 1 details

Both audit versions detected both planted faults. The checklist detected
the Tapable fault only. The newer guide showed no additional detection
over the older guide in these runs. Each cell represents a single
generation on a known case. The two projects use different fault checks,
so these counts do not estimate general accuracy or establish equivalence.

| Guidance | Cobra, adapted fault | Tapable, original fault |
|---|---|---|
| New audit | Detected | Detected |
| Old audit | Detected | Detected |
| Generic checklist | Missed | Detected |

### Design and evidence

[Blind rerun archive](blind.tar.gz) preserves the six exact Git diffs,
session IDs, event streams, final answers, prompts, guidance snapshots,
timings, test logs and receipts. Home path prefixes in logs and answers
are anonymized. No candidate patch was repaired or selected from retries.
The initial launcher failed before starting Codex because of an invalid
Python file-opening argument. All six sessions subsequently completed.

The before and after guides come from e2271df and 9c83cff respectively.
Only architecture-guide.md differs. The new paragraph asks for evidence
of what an extension receives or returns at the public entry point.
The checklist comes from the markdown protocol in the
[earlier holdout bundle](../architecture-replay-holdouts/evidence.tar.gz).
All arms received identical project tasks and output requirements.
The tasks already name the intended extraction, limiting what this
experiment can say about independent selection of a refactor.

Codex CLI 0.172.0 ran gpt-6.1-terra at low effort, with a 600 s limit
per session, concurrently. Each started with a separate temporary home,
Codex home, and single-commit Git tree without remotes. Only the base,
assigned guidance and test dependencies were supplied. Search, plugins,
hooks and multi-agent work were disabled. Workspace-write allows some
host reads. Blinding relied on the separate contexts, explicit scope and
recorded commands. No reads of other arms, faults, probes or reference
patches were observed. Both new-guide tool outputs include the added
paragraph. The evaluator knew the faults.

The protocol digest list predates generation. All six patch hashes were
recorded before replay. Each control had to preserve every native test
status while failing the designated independent assertion. Clean candidates
had to pass the suite, probe, static checks and inherited-ID checks.
Detection required a new native assertion to fail for the planted cause.
Probe failure alone earns no detection. Literal patch conflicts are scored
separately through archived candidate-specific diffs.

### What distinguished the tests

All Cobra arms extracted persistent pre/post dispatch from Command.execute
and passed 355 native IDs (351 inherited), formatting, lint and vet.
The original mutation overlapped all three cuts. Each secondary diff
changes only the first argument in the two post callbacks from c
(the executed command) to p (the hook provider). In both audits
TestPersistentHookDispatch installs the error-returning post hook
on the root. The success and post_error cases reported the wrong
command, also failing their parent. The checklist checks identity
but installs the winning post hook on the child itself. There c and p
are identical. All 355 checks stayed green while the probe failed.
The two audit detections do not demonstrate coverage of the plain
post callback independently.

All Tapable arms moved lazy adapter setup into a module invoked on
Hook.prototype and passed 67 tests (65 inherited), 88 snapshots and
pretty-lint. The original mutation applied to each cut. The new audit
exercised all three warmed adapters again after interception. The old
audit repeated the synchronous call. Both used real call interceptors
and checked the compilation sequence before the observed events. The
checklist used a test compiler and an empty interceptor and checked
that sync compiled again. None of the native tests directly asserted
replacement of an existing tap descriptor. That stronger observation
belongs to the independent probe. Detecting a missing reset does not
establish detection of every stale-descriptor defect.

## Replaying the blind submissions offline

Prepare the dependencies and variables in the reproduction section below.
From the repository root, use the same shell. Extraction puts the base
archives next to the protocol so its manifest can also be verified.
No Codex login is needed for replay. A second run from the extracted
archives for each round reproduced all 18 literal receipts and exit
codes and all eight secondary receipts byte for byte.

```sh
runner="$PWD/evals/research/architecture-replay/extension_replay.py"
archive=blind.tar.gz  # Select round2.tar.gz or round3.tar.gz for later rounds.
tar xzf "$report/$archive" -C "$evidence"
(
  set -e
  cd "$evidence"
  shasum -a 256 -c protocol.sha256
  bash replay-six.sh "$runner" "$evidence" "$locked_tapable/node_modules" "$new_output/literal"
  python3 adapted.py "$runner" "$evidence" "$new_output/literal" "$new_output/secondary"
  for file in literal/*/*/result.json literal/*/*/exit.txt secondary/*/result.json
  do
    diff "$file" "$new_output/$file"
  done
)
```

The archived run_arms.py records how the live sessions were launched.
For a new generation, use a separate directory with only the two base
archives in their protocol directories, the protocol and guidance folders,
the launcher and npm-locked/node_modules. Set REPLAY_TOOLS to the directory
containing go and golangci-lint-1.54.2-darwin-arm64, REPLAY_OUTPUT to a new
name and REPLAY_BUDGET_SECONDS to 600. Run the launcher once per project
concurrently. It uses the local Codex login and removes the temporary
credential copies on normal exit. Generation is nondeterministic.

## Earlier recovery and reference runs

On 2026-12-04 both projects' inherited tests passed with a deliberately
incorrect callback target. Tests added to two reference refactors caught
the faults through public calls. This establishes two reproducible examples
of a gap in the inherited suites. It gives no ranking of audit instructions.

### Provenance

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
original six-arm comparison remains incomplete. No live model evaluation
was run during the recovery phase.

### Results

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

#### Cobra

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

#### Tapable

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
