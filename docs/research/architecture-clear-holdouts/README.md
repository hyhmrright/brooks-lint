# Does audit Step 7 improve detection after Clear?

**Keep Step 7 on research.** Neither project met the predeclared
criterion of a strict increase in hits. All 12 submissions were valid.
There were zero candidate wins, zero losses and six ties by project
and round. This small comparison does not establish equivalence.

| Assigned guide | groupcache LRU, rounds 1–3 | BTree, rounds 1–3 | Total |
|---|---|---|---|
| Released v2.1.0 | Miss, miss, miss (0/3) | Hit, hit, hit (3/3) | 3/6 |
| Research 76cba81 | Miss, miss, miss (0/3) | Hit, hit, hit (3/3) | 3/6 |

Valid-only rates are identical to the assigned rates. Every submission
extracted a notification or recycling helper and added tests without
removing inherited checks. No external solution or probe access was
evident in the archived commands. All six BTree suites asserted the
length after clearing a populated tree without recycling. Only added
tests failed when the old length was restored. In candidate round 3
the subtest named true also ran a second Clear with the opposite flag.
See [native failures](replay.txt) and [state observations](trace.csv).

The [follow-up on retained behavior](../architecture-retained-bindings/README.md)
uses a revised Step 7 and two fresh projects. It reports the LRU
development check separately.

## Test Quality Review

**T5 · Coverage illusion in the six LRU submissions**

**Symptom.** Every suite exercised Clear with a callback. Each passed
even when Clear silently discarded that callback on return.

**Source.** The change-coverage principle in *How Google Tests Software*
applies to the next use of the retained callback. All three candidate
patches and released round 2 explicitly set OnEvicted to nil before
reuse. Released rounds 1 and 3 reused the cache without requiring another
eviction. Even the callback replacement check in candidate round 2
only counts notifications within a single Clear.

**Consequence.** The tests can verify notification during teardown
while missing a lost subscription on the next eviction. This differs
from [earlier misses](../architecture-boundary-witness/transfer.md)
where the fault never changed state. Here the clean traces show the
callback was still set when Clear returned normally on the relevant
paths. Both the deferred mutation and diagnostic run on panic as well.
Trace counts alone cannot distinguish normal returns from unwinding.

**Remedy.** Keep the frozen probe as a development check. Use capacity
one, register once, add a, clear, add b and then c. Require notifications
for a and b in order. The planted implementation reports only a.
Exclude both projects from future blind selection.

## What the comparison measures

The [prior panel](../architecture-boundary-witness/transfer.md) compared
two guides that both included Step 7. This [protocol](RULES.md) tests
the whole step and its process entry against the released guide.
The common prompt explicitly requests production edits and regressions.
It tests fault detection under assigned guidance, not spontaneous skill
use. Neither prompt names the planted fault or probe.

Both projects have a Clear method. They represent two different
observable obligations after a reset. The faults are synthetic. In
particular, retaining the LRU callback characterizes current behavior.
The project does not separately promise this in the Clear doc comment.
The sample is intentionally narrow and three sessions per cell give
little precision. The model may have seen public source during training.

Each control passed native tests and vet. The planted change preserved
the original test statuses (3 LRU and 22 BTree) but broke the designated
public check. [Replay](replay.py) injects a deferred operation at method
entry to apply the same fault on return regardless of helper location.
Only new native test failures attributable to that change earn credit.
A separate [diagnostic](trace.py) counts Clear calls in clean native suites
without probes. It checks for a non-nil callback at return or a nonempty
tree at entry with recycling disabled. These counts include inherited
tests. They neither require an assertion nor affect scoring.

## Offline reproduction

Use a trusted checkout, Python 3 and Go 1.27.5 (original host macOS arm64).
From this directory, unpack in a temporary directory outside a Git worktree
so git apply uses the fixture root. The archive includes third-party
source and license texts, assigned guides, task text, launcher, execution
events and exact diffs. Host usernames and temporary fixture paths in
events are normalized. No model call or upstream checkout is needed.

```sh
set -eu
shasum -a 256 -c panel.sha256
work=$(mktemp -d)
cp RULES.md replay.py receipts.py trace.py sessions.csv trace.csv replay.txt "$work/"
tar -xzf panel.tar.gz -C "$work"
cd "$work"
shasum -a 256 -c freeze.sha256
shasum -a 256 -c sealed.sha256
python3 receipts.py > actual.csv
cmp actual.csv sessions.csv
python3 replay.py round*/*/*/candidate.patch > actual.txt
for f in replay.txt actual.txt; do
    sed -E 's/\([0-9.]+s\)$/<elapsed>/' "$f" > "$f.normalized"
done
diff -u replay.txt.normalized actual.txt.normalized
python3 trace.py > counts.csv
cmp counts.csv trace.csv
```

The local digests document inputs and patch identity. They are not
independent timestamps. Inspect the archived commands, edits and
failure messages alongside the mechanical checks. The formatting gate
compares the list of unformatted files to the original list, which
already includes btree_generic.go. The session markers in
[sessions.csv](sessions.csv) check whether command output contained
the Step 5 and Step 7 headings. They cannot show that the model acted
on a particular instruction.
