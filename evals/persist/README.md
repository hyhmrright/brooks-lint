# Persist24

[Protocol](protocol.md) · [Freeze](registration.json) · [Results](abc-v1.md) · [Ledger](abc-v1.csv)

Twenty-four integrated PRs from repositories absent from the previous
eight sets through Gate18. TinyDB accounts for 18 PRs, CacheLib and
bidict for three each. Within-project results are correlated.

P01–04 each have two keyed defects and a separate cross-file trace.
Persistence covers reuse across operations in one process, including
in-memory storage. No restart or crash durability is implied. P05–12
are scoped negative controls with before/after witnesses, source review
and [additional boundary checks](controls.py). These checks cannot prove
global absence of defects. Review receives changed production paths
without targets or probes. Test uses authored excerpts on separate PRs
and measures inspection only. P13–22 exercise multiple assertions or
missing fixtures. P23–24 exercise single complete assertions.

## Reproduction

Point WORK at an empty absolute directory. Put full Git clones named
tinydb, cachelib and bidict there using the [manifest](cases.json).
Install typing_extensions 4.16.0 under WORK/dep for Python 3.11. From here run

```sh
python3.11 build.py "$WORK"
python3.11 replay.py "$WORK"
python3.11 summary.py
```

Only replay upstream code in a disposable offline sandbox with read-only
files and no secrets. Run a fresh process for each probe, for example
`python3.11 -ISB replay.py "$WORK" P01 current 0`. The [observations](observations.txt)
list base then current, each starting with the witness and comparison,
then each assertion in isolation. Some comparisons are second defects.
NameError indicates omitted data. Hidden values remain unknown.

The freeze covers the input builder, manifest, protocol, keys, offline
observations and replay. The CLI runner digest identifies local tooling.
Raw evidence stays in ignored storage. Offline checks reproduce inputs
and predictions. Live sampling and model alias resolution can vary.


After verifying the exports, run `python3.11 -ISB controls.py "$WORK" P05`
in the same isolation, repeating through P12. This standalone wrapper
packages the preflight checks after registration. Only the files listed
in registration.json are part of the frozen kit.
