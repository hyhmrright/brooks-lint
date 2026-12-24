# Gate18

[Protocol](protocol.md) · [Freeze](registration.json) · [Results](abc-v1.md) · [Ledger](abc-v1.csv)

Eighteen integrated PRs from three repositories outside all seven earlier
sets through Fresh12. Cases are purposive and clustered by repository.
Review gets changed production paths and no target or probe. G01, G02
and G04 have two keyed defects each. G01 tracks persistent container
state and G04 tracks a return value across a decorator boundary. G05–08
are inspected controls, with no guarantee of global correctness. Test
uses authored excerpts on ten other PRs across all three projects.
The results apply to excerpt diagnosis. Upstream suite quality is outside
scope.

## Reproduction

Point WORK at an empty absolute directory. Put full Git clones named
Box, anytree and validators there using the [manifest](cases.json).
Install six 1.17.0 under WORK/dep for Python 3.11. From here run

```sh
python3.11 build.py "$WORK"
python3.11 replay.py "$WORK"
python3.11 summary.py
```

Only replay upstream code in a disposable offline sandbox with read-only
files and no secrets. Run a fresh process for each probe, for example
`python3.11 -ISB replay.py "$WORK" G01 current 0`. The [observations](observations.txt)
list base then current, each starting with the witness and comparison,
then each assertion in isolation. Some comparisons are second defects.
NameError indicates omitted data. Hidden values remain unknown.

The freeze covers the input builder, manifest, protocol, keys, offline
observations and replay. The CLI runner digest identifies local tooling.
Raw evidence stays in ignored storage. Offline checks reproduce inputs
and predictions. Live sampling and model alias resolution can vary.
