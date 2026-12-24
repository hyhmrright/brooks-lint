# Fresh12

[Protocol](protocol.md) · [Freeze](registration.json) · [Results](abc-v1.md) · [Ledger](abc-v1.csv)

Twelve disjoint integrated PRs from three repositories outside PR30,
Hard12, Open18, Deep12, State12 and Transfer18. The sample is purposive.
All Test excerpts are authored for Marshmallow. They measure diagnosis
of a supplied excerpt, not upstream suite quality. F01 and F02 each
have two keyed mechanisms. Only F01 exercises persistent sender state.
F04–06 are controls for the inspected behavior, without a guarantee of
global correctness.

## Reproduction

From this directory point WORK at a new absolute directory containing
full Git clones named blinker, marshmallow and cachetools from the
[manifest](cases.json). Use Python 3.11 with packaging 24.2 and
typing_extensions 4.15.0 under WORK/dep. Exporting does not run PR code.

```sh
python3.11 build.py "$WORK"
python3.11 replay.py "$WORK"
python3.11 summary.py
```

In a disposable offline sandbox with no secrets and a read-only
filesystem, run each observation in a fresh interpreter. For example,
`python3.11 -ISB replay.py "$WORK" F01 current 0`. Select base or
current and zero-based probe number (witness, comparison, then each
assertion). Compare [observations](observations.txt) in that order.
Some new APIs lack a working comparison in base. NameError documents
omitted inputs, never a prediction about hidden values.

Keep probes, upstream tests and answers out of diagnosis. The frozen
runner hash identifies the local CLI setup. Raw sessions stay in ignored
storage. Offline verification reproduces inputs and evidence, not model
outputs. The alias and sampling defaults can drift.
