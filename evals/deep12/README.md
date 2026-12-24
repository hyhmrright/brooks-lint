# Deep12

[Results](abc-v1.md) · [Ledger](abc-v1.csv) · [Frozen protocol](protocol.md) · [Registration](registration.json)

The [manifest](cases.json) links each PR and pins its first parent and
integrated revision. Git history supplied the PR numbers and production
patches. Jinja and Werkzeug are new repositories for this series, both
from Pallets. They share conventions. Each PR contributes one task.
The examples deliberately stress interacting behaviors. Difficulty was
selected by mechanism and has no calibrated scale.

## Reproduction

Put trusted full clones of pallets/jinja and pallets/werkzeug under a fresh
ignored directory as jinja and werkzeug. From the repository root run
the following commands with that directory as WORK.

```sh
python3.11 evals/deep12/build.py "$WORK"
python3.11 evals/deep12/replay.py "$WORK"
python3 evals/deep12/summary.py
python3 scripts/deep12_test.py
```

Only the first two commands need clones. The second checks every exported
input against the preregistered hashes. Keep the [key](oracle.json),
[observations](observations.txt) and all other cases outside each diagnostic
session. No upstream tests, author hints, examples from the key or grading
inputs belong in the Review task. Test assertions and contracts were written
for the study. They say nothing about upstream suite quality.

For offline oracle checks use a disposable Python 3.11 sandbox with no
credentials, network, writes or child processes. The original replay used
MarkupSafe 2.1.5 and typing_extensions 4.16.0. Inside that sandbox with
those packages installed, append a case, side and index to the verification
command, for example `python3.11 -IB evals/deep12/replay.py "$WORK" D04 current 0`.
This executes upstream code. Run a fresh interpreter per observation.
Index 0 selects the witness, 1 the control, then each assertion separately.
D04 bounds growth with an exception. Missing names denote withheld data.
The two arrays per line record base and current respectively.

The runner hash identifies the local study harness. Reconstructing a
model session requires separate authorization and matching host controls.
Archived prompts, raw events and assessments stay in the ignored run
directory. Static checks validate integrity and arithmetic only.
