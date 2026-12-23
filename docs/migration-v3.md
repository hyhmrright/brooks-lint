# Upgrading from 2.x to 3.0

Version 3 removes the public Sweep command and mode. A script invoking Sweep needs a new workflow. The npm entry points and the Action’s review-only mode are unchanged.

| Previous use | What to request now |
| --- | --- |
| One repository summary | `$brooks-health` with the scope to assess |
| Patch or architecture diagnosis | `$brooks-review` for a diff or `$brooks-audit` for module boundaries |
| Repayment priorities or suite gaps | `$brooks-debt` or `$brooks-test` |
| Checking a supported explicit contract | `$brooks-verify` with source and contract |
| Automatic repair iterations | Ask the agent for specific edits and regression checks separately |

1. Remove `sweep.max_iterations` from project configuration and replace Sweep invocations in prompts, aliases and automation. No remaining skill inherits its repair loop.
2. Upgrade through the same installation channel. For copied installs, back up local changes and remove obsolete `brooks-sweep/` and `brooks-sweep.md` copies from the relevant skill and command directories. Check both project and global discovery paths. Keep `_shared/` and the six current skill directories together.
3. Restart the host and confirm that only the six skills above are offered by this plugin. For [Codex](codex-setup.md), check for duplicate plugin and standalone installs. Verify requires Python 3, trusted Lean 4 and writable temporary storage. See the [runnable example](lean-review.md).
4. Keep existing history. Readers still recognize Full Sweep reports and their final After score. For new dashboards, distinguish unassessed dimensions from clean ones and read open defect warnings even at a score of 100.

Source version badges describe the checkout. Check [published tags](https://github.com/hyhmrright/brooks-lint/releases) before using an Action pin and [npm versions](https://www.npmjs.com/package/brooks-lint?activeTab=versions) before installing. The npm 2.2.0 distribution includes Sweep. The [DSH market](dsh-setup.md) tracks verified published artifacts separately.
