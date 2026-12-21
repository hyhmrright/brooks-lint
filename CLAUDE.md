# CLAUDE.md

Claude Code loads plugin skills via `/brooks-lint:brooks-<mode>`.
The session-start hook installs short forms from `commands/`. Keep wrappers
reading SKILL.md directly to avoid recursive invocation. For plugin edits
use `.claude/skills/brooks-harness/SKILL.md` and its selected stages.

## Analysis

brooks-lint draws on fourteen classic engineering books. For existing code,
route by the requested result. Respect each description's exclusions.

- `/brooks-review` reviews a diff or file. `/brooks-audit` examines architecture.
- `/brooks-debt` prioritizes repayment. `/brooks-test` evaluates existing tests.
- `/brooks-health` combines dimensions. `/brooks-sweep` runs a full sweep.
  Check edit scope before fixes. A dry run stays read-only.
- Use `brooks-verify` for supported Lean contracts only when available.

Follow the selected `skills/brooks-<mode>/SKILL.md` Setup and Process.
Read required shared files explicitly. Apply project `.brooks-lint.yaml`
before diagnosis. Use **Symptom → Source → Consequence → Remedy**.
Follow `skills/_shared/common.md` for language, report format and scoring
(`strict`, `balanced` by default, or `legacy-friendly`). State evidence gaps.

## Changing this repository

Check branch and diff first. Edit `skills/` in the checkout. Preserve unrelated
work and installed copies. Keep internal docs and configuration in English.
VS Code extension work is out of scope. For platform rules, new skills or
evals consult the relevant section of [the reference](docs/maintainer-reference.md).

Run `npm run check` and `git diff --check`. Report skips and failures.
Structural checks (76 scenarios) and the frozen parser benchmark do not
establish diagnostic accuracy. Live runs require explicit scope. Maintainer
testing covers Codex only. After successful checks commit task changes,
include a `Changelog:` trailer for deferred entries and push the current
branch. Never force-push. Report revision and remote status.

Only for explicitly requested releases, follow [Release Process](AGENTS.md#release-process).
Honor holds and require remote Validate and `npm run release:ci` on the exact
main revision before publishing.
