# Retained behavior after reset and replacement

**The revised audit passed the two-project criterion.** With the assigned
guide, candidate tests detected both planted faults in all three rounds.
Keep the revision on the research branch. This is evidence for these
two tasks, not a general detection rate or an estimate of how often an
unprompted audit uses the skill.

| Assigned guide | GCache, rounds 1–3 | Red-black tree, rounds 1–3 | Total |
|---|---|---|---|
| Released v2.1.0 | Miss, miss, miss (0/3) | Hit, miss, hit (2/3) | 2/6 |
| Revised Step 7 | Hit, hit, hit (3/3) | Hit, hit, hit (3/3) | 6/6 |

All twelve were valid, so valid-only rates match the table. The candidate
won four pairs, lost none and tied twice by project and round. Every
patch extracted a visitor loop or a tree replacement helper and added
tests without weakening inherited checks. Archived commands showed no
access to other submissions, hidden probes or solutions.

## What determined credit

**GCache.** Every candidate registered one visitor, populated the cache,
purged it, then populated it again and required new visits on a second
purge. Dropping the visitor after the first purge broke that assertion
in all three. The released-guide tests checked reuse by adding another
entry but never reached a second populated purge with that visitor.

**Red-black tree.** All three candidate suites used reverse string order,
inserted a new key after loading and observed ascending keys under the
fault. Released rounds 1 and 3 also detected the change. Their integer
comparators normally panic on a JSON string key. Replacing the comparator
silently accepted the key, so both expected-panic checks failed. Round 2
used ordinary string order, which made the replacement invisible.

## Design and interpretation

The [Clear study](../architecture-clear-holdouts/README.md) found that
tests could exercise a configured hook, reset the object and verify reuse
without observing the hook again. That study informed the candidate.
The [frozen protocol](RULES.md) uses fresh projects and new sessions.
Neither task identifies the planted fault or asks for a particular
assertion. Both explicitly request regression tests through the common
prompt. The assigned guides differ by the full research Step 7 and its
process entry. The comparison cannot isolate the new paragraph from
the rest of that step or measure automatic skill selection.

Each package has one synthetic fault. Both preserve the original native
test statuses (83 GCache, 23 redblacktree). Separate checks in
[replay.py](replay.py) pass on clean implementations and fail on the
corresponding mutant. The GCache check registers a visitor once and
purges two successive single-entry populations. The tree check uses
reverse string order, loads one key and inserts another after FromJSON
returns. Both checks characterize existing behavior. They earn no credit.
Each submission earns at most one hit regardless of failing subtest count.

The task requests go test and go vet for the target package. Replay also
runs vet on the supporting packages. The [native results](replay.txt)
count test IDs including subtests. [Diagnostic traces](trace.csv) use
unmutated suites including inherited tests. The GCache counter records
populated purges with a visitor and how often the same receiver previously
had such a purge. The tree counter checks for a comparator with a different
function entry address than utils.StringComparator at replacement. That
is a proxy for nondefault configuration. It does not establish different
ordering or a later assertion. Neither trace determines credit.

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
already includes containers/iterator.go and utils/comparator.go. The session markers in
[sessions.csv](sessions.csv) check whether command output contained
the Step 5 heading and the new next-use instruction. They cannot show that the model acted
on a particular instruction.

## Development check on the previous LRU miss

After sealing the new panel, three additional candidate-only sessions
used the prior groupcache task unchanged. All three caught the discarded
subscription. Rounds 1 and 2 required an eviction notification after
refilling beyond capacity. Round 3 required a notification on another
Clear. The previous research guide missed all three in the earlier study.
This is a known development case with no concurrent control. It is
excluded from the blind comparison. See the [receipts](development.csv)
and [failures](development.txt).

To reproduce separately, start again in this directory. The previous
replay script checks both controls but scores only the three LRU patches.

```sh
set -eu
shasum -a 256 -c panel.sha256 development.sha256
(cd ../architecture-clear-holdouts && shasum -a 256 -c panel.sha256)
work=$(mktemp -d)
tar -xzf panel.tar.gz -C "$work" audit-after
tar -xzf ../architecture-clear-holdouts/panel.tar.gz -C "$work" lru btree
tar -xzf development.tar.gz -C "$work"
cp ../architecture-clear-holdouts/replay.py development.csv development.txt "$work/"
cd "$work"
shasum -a 256 -c freeze.sha256
shasum -a 256 -c sealed.sha256
python3 receipts.py > actual.csv
cmp actual.csv development.csv
python3 replay.py round*/*/*/candidate.patch > actual.txt
for f in development.txt actual.txt; do
    sed -E 's/\([0-9.]+s\)$/<elapsed>/' "$f" > "$f.normalized"
done
diff -u development.txt.normalized actual.txt.normalized
```
