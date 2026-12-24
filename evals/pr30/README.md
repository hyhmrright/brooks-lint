# PR30 v1 · offline study kit

[Read the frozen protocol](protocol.md) before using the [30 PRs](cases.json).
This is a development set for Review and Test. It is separate from the parser
benchmark and structural scenarios. See the [exploratory A/B baseline and 3.1 plan](ab-v1.md) and the
[fresh A/B/C comparison](abc-v1.md) for live results.

The selection favors small Python and JavaScript libraries with inspectable
behavior and dependency-light replay. Each GitHub pull request URL, merged time
and merge SHA was checked through the pulls API. The local Git objects establish
the first parent and source contents. Source packages remain upstream. No
branch names are used for scoring. Each packet digest covers path names and
exact file bytes, including the task and any test excerpt.

## Reconstruct a packet

From the project root with Git and Python 3.11+, create a fresh cache.

```sh
mkdir -p _workspace
cache=$(mktemp -d _workspace/pr30.XXXXXXXX)
git rev-parse HEAD > "$cache/revision"
for repo in more-itertools/more-itertools npm/node-semver python-humanize/humanize
do
  git clone --bare "https://github.com/$repo.git" "$cache/${repo##*/}.git"
done
python3 evals/pr30/build.py "$cache" P01 "$cache/packet"
```

Export to a fresh directory. Mount only its contents in an isolated session.
A missing object, wrong first parent or changed packet must stop preparation.
The build reads blobs without checking out or executing the projects. The
CommonJS marker and offline humanize version stub replace packaging context.
Line ranges are inclusive and one-based. Original test rows can come from
either revision, as recorded in the manifest.

## Maintainer verification

`python3 scripts/pr30_test.py` runs offline as part of `npm test`. It checks
the freeze and export boundaries without external repositories. The [private
grading key](oracle.json) is offline evaluator material. It is public in Git,
so a model may have encountered the examples previously. Do not train or tune
on them and then describe them as unseen.

For a full verification, transfer the cache and kit to a disposable offline
environment without secrets. The following opt-in command **executes third-party
source**. Use Python 3.11 and Node 26 as in the initial replay.

```sh
python3.11 evals/pr30/replay.py "$cache" --execute-upstream
```

The initial run on Python 3.11.18 and Node 26.15.1 verified 30 packets, 60
probe/control pairs and 24 excerpt outcomes. Each before/after array contains
the probe result (or exception class) and control result. The runner binds
`m` to the Python package or last listed JS module. It checks the omitted
bases privately and skips detection judgments for the three incomplete test
excerpts. It adapts individual rows to equality checks without running entire
upstream suites. This verifies fixture behavior only.

The test pins the exact manifest, key, protocol and tooling bytes. Preserve v1
for comparisons. Corrections require a separately identified revision with
the reason recorded and fresh checks before any new study.
