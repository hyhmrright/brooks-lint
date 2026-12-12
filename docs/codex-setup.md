# Codex setup

This guide describes this repository's installer and skill layout. Current
maintainer verification focuses on Codex; it does not guarantee that every Codex
version or execution environment has the same capabilities.

## Install

For current main, clone the repository and run:

```bash
bash scripts/install.sh codex
```

The shell installer maps global Codex installation to `~/.codex/skills`, and
`--project` to `.codex/skills` beneath the current working directory. The portable
npm installer supports the same target and custom `--dir` destinations. For the
latest published package, use `npx brooks-lint@latest install codex` with Node.js 20+.
Both npm 2.1.1 and the source installer include Verify as a seventh skill.
See [npm](https://www.npmjs.com/package/brooks-lint) and [GitHub Releases](https://github.com/hyhmrright/brooks-lint/releases) for available versions.

Keep `_shared` beside the `brooks-*` directories. Preserve health's
`score-ledger.md` and `scripts/` resources. This repository's own maintenance
checkout exposes skills under `.agents/skills/` through symlinks; that is distinct
from the installer's copied layout. See [getting started](getting-started.md).

## Invoke and verify scope

Start a new Codex session after installation if discovery has not refreshed.
For a Lean check, install Python 3 and a trusted Lean executable on PATH, and provide a writable temporary directory. The release fixtures use Lean 4.19.0. [Runnable shipping-policy example](lean-review.md).

Ask for a concrete scope:

```text
$brooks-review Review the current diff against its caller contract.
$brooks-verify Check shipping.py against shipping.contract.json with Lean.
$brooks-test Review the existing tests in tests/payments/ for lost protection.
$brooks-health Assess this repository and state unassessed dimensions explicitly.
```

The agent must read the selected SKILL.md, its guide and shared references. A
successful installation is not evidence that those files were actually read.
Review the session's file-read/tool records when checking activation. Natural
language discovery is host/model-dependent, not a guarantee made by this plugin.

Read-only modes do not authorize edits. Sweep needs an authorized scope and
available editing/verification tools; it must stop honestly when required checks
cannot be completed. A sandbox or missing Node executable may prevent tool-backed
health finalization. The guide requires truthful fallback limits, not fabricated
execution receipts. An explicitly tool-required task stays incomplete without
the required successful execution.

## Optional project guidance for Review and Test

For a project that uses both skills, merge the [routing paragraph](codex-review-routing.md)
into its existing root `AGENTS.md` if you want natural requests to distinguish
production reviews from assessments of existing tests. Keep local instructions
and review any conflicts. The installer leaves project instructions untouched.
The paragraph assumes both skills are available and the host loads project instructions.

Try asking whether an existing test would catch a broken implementation. Check
whether the first observed skill read is `brooks-test`. A request to review the
production change with its accompanying tests should select `brooks-review`.
Writing a new test alone should select neither. Use the explicit invocations above
when the intended mode matters. See the [routing experiment](codex-behavior-evals.md#review-and-test-routing)
for the measured scope and limitations.

## Keep evaluation separate

Using a skill in your own Codex session differs from running the repository's
behavioral comparison collector. [Codex behavioral evals](codex-behavior-evals.md)
have explicit model selection, isolation and judging rules. Offline fixture
validation does not call a model; live evaluation must be requested separately.
The GitHub Action uses an Anthropic-compatible API and does not consume Codex
login credentials. See [runner contracts](runner-contracts.md).
