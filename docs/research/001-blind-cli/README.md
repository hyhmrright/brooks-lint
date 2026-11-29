# Can frozen 001 gate unfamiliar multi-file CLIs?

**Keep general 001 advisory.** The checker produced zero conclusive verdicts on three previously untested releases. In the two version-mismatch profiles, it abstained both on a CLI that left every target untouched and on one that wrote earlier targets before reporting the mismatch. No false verified result was observed. Precision among verified results has a denominator of zero.

The [follow-up on these two known version tools](../001-version-clis/) reuses this frozen evidence under a shared release-specific contract.

The [pyupgrade follow-up](../001-pyupgrade/) checks the third release under its separate missing-input contract.

A [new four-project blind batch](../001-blind-four/) tests both policies again using untouched releases.

## Blind design and reproduction

[The protocol, exact distributions and source-only predictions](https://github.com/hyhmrright/brooks-lint/commit/e3f8eac7aaf466c4a5f42afacb3cea56cc52ecab) were committed together before the first native run. The checker was frozen at `8b4dc4b8806baec9aeac780de3f4078f62096598`. All three console-entry implementation modules received the existing general validate-before-write contract. All three returned `unverified` at source admission (unsupported module initialization or imports), so no Lean certificate was generated. The earlier bump2version-specific contract binds a different release and invocation.

From a full checkout with POSIX CPython 3.11 and Git, run:

```sh
python3.11 -I -B docs/research/001-blind-cli/replay.py
```

The command verifies the [distribution SHA-256 lock](dist-lock.json), extracts the unchanged verifier from Git, reproduces its [sealed reports](predictions.json), and compares them to the seal before running any CLI. Pure Python distributions and their dependencies are included for offline replay. The original distributions are from PyPI: [tbump 6.11.0](https://pypi.org/project/tbump/6.11.0/), [bumpver 2024.1130](https://pypi.org/project/bumpver/2024.1130/), [pyupgrade 3.19.1](https://pypi.org/project/pyupgrade/3.19.1/). Each real module entry runs in a fresh directory and isolated interpreter with no site packages, executable search path, VCS operations or hooks. A CPython audit hook records write opens, renames and removals on the listed targets, including each updater's configuration file. Every run compares final bytes as well as write events. For bumpver, the error names the unmatched pattern; the fixture determines which sole file lacks it.

## Measurements

All success controls exited 0 and rewrote all three data targets. In these controls tbump wrote its version file before the three targets; bumpver wrote its version file last. All nine failure runs exited 1. The table gives the ordered target write opens on those runs. Every reported write also changed bytes.

| Released tool | Failure condition | First target fails | Middle target fails | Last target fails |
|---|---|---|---|---|
| tbump | Required version missing | none | none | none |
| bumpver | Required version missing | none | first.txt | first.txt → middle.txt |
| pyupgrade | Required input file absent | none | first.py | first.py → middle.py |

For the last-target bumpver witness, the first two files went from `version = 1.0.0\n` to `version = 2.0.0\n`; the last remained `version absent\n` and the config retained 1.0.0. That split state is visible even though the process reported failure. In the adjacent pyupgrade experiment the last file stayed absent, while the earlier files were rewritten from `value = set([1, 2])\n` to `value = {1, 2}\n`. These are native counterexamples to the tested all-or-nothing policies. The experiment imposes these policies as downstream requirements and makes no assertion that either upstream CLI promises them. [Full argv, diagnostics, byte snapshots, ordered events and counts](results.json)

| Scope | Conclusive checker verdicts / tools | Abstentions | Failure runs with a mutation / failed runs | False verified tools |
|---|---:|---:|---:|---:|
| Required version mismatch | 0/2 | 2 | 2/6 | 0 |
| Adjacent missing-input profile | 0/1 | 1 | 2/3 | 0 |
| All sampled tools | 0/3 | 3 | 4/9 | 0 |

**Gate decision.** For these exact release profiles a downstream project requiring zero writes can block on a reproduced partial-update witness. The bumpver witness qualifies under 001. The pyupgrade witness qualifies only if the project separately requires zero writes on a missing input. For tbump, the three clean failures support keeping the native regression in CI; a universal guarantee would require a source-bound proof. For previously certified, pinned profiles such as [bump2version](../001-bump2version/), a project can require its exact certificate and replay as long as the contract and environment still match. For unfamiliar tools, route `unverified` to native checks or human review. Treating it as a pass would have missed the partial writes here.

Selection was purposive, source admission was tested on published CLI modules, and each tool was exercised with a single configuration. Repeated target positions are correlated observations. The next focused experiment would model bumpver's rewrite loop and use tbump's patch preparation as a staged contrast, then repeat with fresh holdouts.
