# Getting started

brooks-lint provides six Agent Skills and their shared framework. Diagnosis is
performed by your coding agent; reading, editing and execution capabilities vary
by host. Current maintainer verification covers Codex. Other integrations are
retained, but layout tests are not an end-to-end host compatibility claim.

## Install by tool

For **Codex**, [choose a scope](codex-setup.md) or run
`npx brooks-lint@latest install codex --project --skills-only` with Node.js 20+
in the target project. [Try a review on a real diff](review-cases.md).

For a source install, clone [brooks-lint](https://github.com/hyhmrright/brooks-lint)
and set `installer=/absolute/path/to/brooks-lint/scripts/install.sh` to the actual
path. Run one row from the target project in Bash. These commands copy six
skills and shared resources without adding AGENTS.md. Back up local skill edits
before reinstalling. Only Codex has current maintainer verification in the host.
The other rows describe verified file placement only.

| Tool | Project install | Destination |
|---|---|---|
| [Codex](codex-setup.md) | `bash "$installer" codex --project --skills-only` | `.codex/skills/` |
| Claude Code | `bash "$installer" claude --project --skills-only` | `.claude/skills/` |
| [Cursor](cursor-setup.md) | `bash "$installer" cursor --project --skills-only` | `.cursor/skills/` |
| [GitHub Copilot](copilot-setup.md) | `bash "$installer" copilot --project --skills-only` | `.github/skills/` |
| Gemini CLI | `bash "$installer" gemini --project --skills-only` | `.gemini/skills/` |
| [OpenCode](opencode-setup.md) | `bash "$installer" opencode --project --skills-only` | `.opencode/skills/` |

[More platform guides](#platform-guides)

## Choose the code you want to install

See [npm](https://www.npmjs.com/package/brooks-lint) and [GitHub Releases](https://github.com/hyhmrright/brooks-lint/releases) for published versions.

Both npm 3.0.0 and the six-skill source distribution include Verify. [Upgrading from 2.x](migration-v3.md) covers Sweep removal and existing reports.

For the published package, with Node.js 20+:

```bash
npx brooks-lint@latest install codex
npx brooks-lint@latest install codex --project
npx brooks-lint@latest install --list
```

From the project root, run `npx brooks-lint@latest init`
to create a commented `.brooks-lint.yaml` with balanced scoring. Append
`--strictness strict` or `--strictness legacy-friendly` to select another preset.
This command refuses to overwrite existing configuration. Skill
installation remains independent of project settings.

The Codex installers also create review guidance in `~/.codex/AGENTS.md`
or the current project's `AGENTS.md` if that scope has no existing instructions.
Pass `--skills-only` to skip this step. See [Codex setup](codex-setup.md) for
scope and removal.

To try the current source, including changes ahead of the published package, use Git and Bash:

```bash
git clone https://github.com/hyhmrright/brooks-lint.git
cd brooks-lint
bash scripts/install.sh codex
```

Replace `codex` with the desired destination:

`<platform> = opencode · cursor · windsurf · antigravity · pi · kiro · copilot · droid · dsh · gemini · codex · claude · bob · agents`

Use `--project` from the project you want to install into, calling the script by
its absolute path if the source checkout is elsewhere. `--dir PATH` chooses a
custom destination. These commands install skills, not native IDE extensions.
The shell installer copies from its adjacent checkout when present; its remote
form clones main. Record the checkout commit if you need reproducibility.

## Preserve the shared layout

```text
<skills-dir>/
├── brooks-review/SKILL.md
├── brooks-audit/SKILL.md
├── brooks-debt/SKILL.md
├── brooks-test/SKILL.md
├── brooks-health/SKILL.md
├── brooks-verify/SKILL.md
└── _shared/common.md
```

The guides read `../_shared/`; `_shared` is a resource directory, not a standalone
skill. Copying only SKILL.md or nesting all folders under an extra directory may
break discovery or relative reads. The health folder also contains its Node
scoring and delivery tools; keep those resources with it.

## Pick a workflow

Start with one focused skill: review for a diff, audit for module structure,
debt for priorities, or test for an existing suite. Health provides an abbreviated
four-dimension dashboard.

For an explicit behavior contract, invoke `$brooks-verify` with the source file
and an independently derived contract. Keep the bundled Python checker and Lean
templates in the installed skill directory. Install Python 3 and put Lean 4.19.0
on PATH to reproduce the release checks. Give the checker a writable temporary directory for the generated Lean obligation. [Worked example and supported contracts](lean-review.md).

For multi-file updates on a new project, start with an optional check. An
`unverified` result leaves the obligation open for native tests or review. For
a pinned release and invocation, CI can require both the source-bound proof
and the native replay under the documented filesystem assumptions.
[Batch-update evidence and replay commands](research/001-evidence.md).

In Codex, try `$brooks-review` with a concrete scope. Use the host's native skill
syntax elsewhere. Natural-language auto-discovery depends on the host and model.
If a skill is unavailable, start a fresh session and inspect the actual installed
files and sibling resources before assuming that a successful copy means a
successful invocation.

## Platform guides

- [Codex](codex-setup.md)
- [OpenCode](opencode-setup.md)
- [Cursor](cursor-setup.md)
- [Windsurf](windsurf-setup.md)
- [Antigravity](antigravity-setup.md)
- [pi](pi-setup.md)
- [GitHub Copilot](copilot-setup.md)
- [Kiro](kiro-setup.md)
- [Factory Droid](factory-droid-setup.md)
- [DeepSeek Harness](dsh-setup.md)
- [IBM Bob](bob-setup.md)

The `gemini`, `claude` and generic `agents` installer destinations remain
available. Existing Claude Code native marketplace commands are documented in
the [README](../README.md#installation); these integrations are not currently
maintainer-tested in live hosts. Platform guides may describe historical host
behavior; report your host version and reproduction when contributing verification.

## Configure and interpret

Copy [the example config](../.brooks-lint.example.yaml) only if defaults do not
fit your project. Scores summarize retained findings; they do not certify safety.
Missing decisive evidence is not a clean dimension. Health must not emit a numeric
composite when a required dimension is unassessed. Finalizer receipts establish
arithmetic/artifact consistency, not diagnostic truth.

The [runner contracts](runner-contracts.md) distinguish interactive Codex use,
Codex behavioral evaluations, and the historical Anthropic-compatible Action.
Installing skills does not configure an API key or authorize a live evaluation.

## Sweep

Version 3.0 removed `brooks-sweep` from npm and the source tree. See the [migration guide](migration-v3.md) for existing installations.
For a summary use Health. For a specific concern choose Review, Audit, Test or
Debt. Request edits and verification separately from your coding agent.
No remaining skill inherits automatic repairs or the old `sweep.max_iterations`
setting. Remove that setting from project configuration.

After upgrading a copied installation, check for a leftover `brooks-sweep/`
directory and a `brooks-sweep.md` command in your host. Back up local edits
and remove only obsolete copies you own. For managed installs update through
the host. Old Full Sweep reports and history remain readable, including the
final After score. Historical comparisons still describe the original workflow.
