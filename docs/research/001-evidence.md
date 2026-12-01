# When to enforce the multi-file update contract

For a pinned integration with an explicit failure policy, require the source
binding, Lean certificate and native replay together. Inspect the exact
command, target set (including config or version records), modeled failure,
and filesystem assumptions in the profile. A certified violating witness
can block that invocation. Recheck after source, release, arguments or
environment changes. For unfamiliar projects keep verification optional and
route an abstention to native tests or review. Crash recovery, concurrent
file replacement and commit-time I/O errors require separate contracts.

## Transfer to previously untested tools

Coverage counts projects that received a proof or certified counterexample
from the checker frozen for each round. The two contracts have separate
denominators. Follow-ups on known tools use the original blind results
as controls and do not contribute fresh blind successes.

| Frozen CLI round | Version mismatch conclusive / tested | Missing input conclusive / tested | Verified tools with observed mutations / verified tools |
|---|---:|---:|---:|
| [Three releases](001-blind-cli/) | 0/2 | 0/1 | 0/0 |
| [Four releases](001-blind-four/) | 0/2 | 0/2 | 0/0 |
| [Four further releases](001-blind-next/) | 0/2 | 0/2 | 0/0 |
| [Integration holdout](001-blind-integration/) | 0/1 | 0/1 | 0/0 |

Across these successive checker revisions, all 13 held-out CLI projects
received an abstention. These purposive trials supply no positive-verdict
precision estimate. The integration holdout records a failed success control
and a separately identified exploratory rerun. Earlier independent evidence
includes the [seven-source comparison](001-independent/) and the
[three-source holdout](001-independent/holdout/). The seven-source comparison
found zero approvals in 18 failure runs with target writes. Its two approved
samples preserved the targets in all 16 observed failure runs.

## Source-bound evidence and replay

Each study links the original sources or distribution, contract, checked
results, assumptions and reproduction command. Use a full Git checkout;
frozen revisions must be reachable. The [nine-case replay](verify-evidence.md)
covers the other capabilities of the skill.

| Contract or profile | Evidence |
|---|---|
| Staged multi-file updates and equivalent loops | [Original case](logic-lens-001/), [independent comparison](001-independent/) |
| Patch context mismatch | [OpenAI Cookbook](001-cookbook/), [patch-ng original and repair](001-patch-ng/) |
| Required version field | [Hermes original and repair](001-hermes/) |
| Required version match in a release CLI | [bump2version and mutant](001-bump2version/), [tbump and bumpver](001-version-clis/), [staged bumpver](001-bumpver-staged/), [Punch](001-punch/), [rpl](001-rpl/), [sedeuce](001-sedeuce/) |
| Required input exists | [pyupgrade](001-pyupgrade/), [isort](001-isort/), [autoflake](001-autoflake/), [reorder-python-imports](001-reorder-python-imports/), [ssort](001-ssort/) |

For example, with CPython 3.11 and Lean 4.19.0 on PATH:

```sh
python3.11 -I -B docs/research/001-sedeuce/replay.py
python3.11 -I -B docs/research/001-blind-integration/replay.py
```

The first command compares source-bound certificates with eight real CLI
delete/write traces. The second measures the frozen checker's response
to unfamiliar tools. Linux CI runs both and the individual profile replays.
