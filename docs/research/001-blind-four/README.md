# Frozen 001 on four unfamiliar multi-file tools

All four releases received `unverified`. All twelve bad-input runs mutated at least one target. No observed mutation was labeled `verified`; there were zero verified tools on which to estimate the reliability of a positive verdict.

| Downstream contract | Conclusive tools | Verified / certified counterexample / unverified | Bad-input runs with mutations | Bad-input runs returning 0 instead of 1 | False verified with writes |
|---|---:|---:|---:|---:|---:|
| Required version mismatch | 0/2 | 0 / 0 / 2 | 6/6 | 6/6 | 0 tools |
| Listed input missing | 0/2 | 0 / 0 / 2 | 6/6 | 3/6 | 0 tools |

The unit of coverage is one project under its assigned contract. Each had one successful update and three trials with the first, middle or last input invalid. The version group required the literal version 1.0.0. The missing-input group started with one absent path. In both groups the policy called for exit 1, zero target mutations and unchanged bytes. Project-specific CLI semantics may legitimately differ from that downstream requirement.

| Release and operation | Observed with a bad input |
|---|---|
| [Punch 2.0.0](https://pypi.org/project/punch.py/2.0.0/) increments the major version | Exits 0 after warning about the mismatch. Updates each preceding data file, then writes punch_version.py even if the first data file mismatches. The config bytes stay unchanged. |
| [rpl 1.18.1](https://pypi.org/project/rpl/1.18.1/) replaces a version literal | Exits 0 and replaces the other two files by rename, including files after the mismatch. |
| [isort 5.13.2](https://pypi.org/project/isort/5.13.2/) sorts imports in place | Reports one broken path, exits 0 and replaces both present files by rename. The missing file stays absent. |
| [autoflake 2.3.1](https://pypi.org/project/autoflake/2.3.1/) removes unused imports | Reports the missing file and exits 1. Its workers rewrite both present files. The correct error status alone would miss the partial update. |

[Full results](results.json) include argv, diagnostic excerpts, ordered target events, changed paths and all before/after bytes (hex; null means absent). The four healthy controls exited 0 with the expected transformations in all three data files. The release artifacts and dependencies are [pinned by digest](lock.json).

## Reproduction and interpretation

Use a full Git checkout and CPython 3.11 on Linux x86-64 (glibc / CI) or Apple Silicon macOS. From the repository root run:

```sh
python3.11 -I -B docs/research/001-blind-four/replay.py
```

Add `--output /tmp/001-blind-run.json` to save the actual trace from that run. The frozen verifier rejects all inputs during admission, before invoking Lean. Replay needs no network, external CLI installation or proof download.

The [selection, source identities, fixtures and predictions](https://github.com/hyhmrright/brooks-lint/commit/5211ed80043b3655f2e99847a76e97ec93e42aad) were committed and pushed before the first CLI invocation. Replay checks those exact files, extracts the checker from `baf0ab271014b6445c875040d8609de41e0f3b58`, and compares fresh predictions with the seal before starting a CLI. The current release profiles admit only previously reviewed artifacts. Both new version tools also went through the older source-based admission route, which rejected their entry modules. This experiment measures the shipped checker's reach, including these admission limits. No Lean certificates were generated for the four abstentions.

Each CLI uses its real published entry point in an isolated process and a fresh directory. The audit hook records target write opens, rename events, removals and truncations independently of byte snapshots. For autoflake the original default uses a process pool. The observer logs worker events into a shared append-only file; the stored trace gives the observed event order. Replays check every event with its multiplicity and allow different inter-file scheduling only for this tool. The first development run of that control timed out because the initial observer did not support spawned workers. The completed runs use a spawn-safe observer with the originally sealed arguments. The observations are at the Python filesystem API boundary.

**Gate decision.** A downstream project requiring these exact contracts can block adoption of each tested invocation on the reproduced native counterexample. For a new version updater, run mismatch checks that include version metadata as a target. For an input rewriter, check both the missing-path exit and writes to every present path. Keep the general checker optional and route abstentions to those tests or review. Previously certified exact releases can still require their own source-bound proof and replay. This small, purposive corpus supports no population error-rate estimate.

The [Punch follow-up](../001-punch/README.md) compares the sealed observations with a source-bound counterexample and a staged repair.

The [rpl follow-up](../001-rpl/README.md) verifies the upstream skip-and-continue counterexample and the two-pass repair against the same fixtures.

The [isort follow-up](../001-isort/README.md) checks the missing-input policy against upstream discovery and an eager existence check.

The [autoflake follow-up](../001-autoflake/README.md) checks actual worker writes after a missing input and a repair that rejects the batch before dispatch. All four tools now have follow-ups on the previously observed inputs. The frozen blind-study coverage remains unchanged.

The [next independent holdout](../001-blind-next/README.md) freezes the checker after these extensions and measures coverage on four additional projects.
