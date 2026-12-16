# Getting Started — brooks-lint on any agent

Choose an installer below, then open a fresh session in the project you want to review.
For Codex, run `npx brooks-lint install codex` and try a [scoped review](prompting.md).
For another host, check its [invocation syntax](#per-platform-guides).

## Check the installation

Stage a small change in a disposable project and ask the agent to review only the
staged diff without writing files. Confirm that it reads `brooks-review/SKILL.md`
and `../_shared/common.md`, identifies the staged change and leaves the tree intact.
A clean review is valid. An empty diff cannot establish that a review ran.

If the skill is missing, check the active project and installation directory.
If shared files are missing, check the layout below. If the response uses the
wrong scope, specify the exact diff or paste the snippet in a fresh session.

## The one thing that matters: flat layout

Every skill reads the shared framework via the relative path `../_shared/common.md`. That only
resolves when `_shared/` is a **sibling** of the `brooks-*` folders:

```
<skills-dir>/
├── brooks-review/SKILL.md     ← reads ../_shared/common.md
├── brooks-audit/SKILL.md
├── …
└── _shared/                   ← sibling, no SKILL.md (ignored as a skill, read as files)
```

So always copy `skills/*` **flat** — never nest everything under one `brooks-lint/` folder for the
platforms that discover skills with a single-level glob (`skills/<name>/SKILL.md`).

## Simplest install — one command

With **Node.js 20+** and npm, install without Git or Bash:

```bash
npx brooks-lint install <platform>
npx brooks-lint install <platform> --project
npx brooks-lint install --list
```

The shell installer remains available:

```bash
./scripts/install.sh <platform>
# or without cloning
curl -fsSL https://raw.githubusercontent.com/hyhmrright/brooks-lint/main/scripts/install.sh | bash -s -- <platform>
```

This installs Agent Skills into the selected agent's skill directory; it is not a native IDE extension.
Both installers preserve the flat layout. The inventory covers **13 named coding tools plus the
generic `agents` target**. Installation compatibility checks do not verify runtime behavior in every host.

`<platform>` ∈ `opencode · cursor · windsurf · antigravity · pi · kiro · copilot · droid · dsh · bob ·
gemini · codex · claude · agents`. Add `--project` to install into the current repo instead of your
global config. `agents` targets the vendor-neutral `~/.agents/skills` folder that Cursor, Copilot, pi,
Gemini, Codex, and DeepSeek Harness all read.

## Per-platform guides

| Platform | Guide | Discovers `SKILL.md` from | Reads `AGENTS.md` |
|----------|-------|---------------------------|:-----------------:|
| OpenCode | [opencode-setup.md](opencode-setup.md) | `~/.config/opencode/skills`, `.opencode/skills`, `~/.claude/skills` | ✅ |
| Cursor | [cursor-setup.md](cursor-setup.md) | `~/.cursor/skills`, `.cursor/skills`, `.agents/skills` | ✅ |
| Windsurf | [windsurf-setup.md](windsurf-setup.md) | `~/.codeium/windsurf/skills`, `.windsurf/skills` | ✅ |
| Antigravity | [antigravity-setup.md](antigravity-setup.md) | `.agent/skills`, `~/.gemini/skills` | ✅ |
| pi | [pi-setup.md](pi-setup.md) | `~/.pi/agent/skills`, `.pi/skills`, settings array | ✅ |
| GitHub Copilot | [copilot-setup.md](copilot-setup.md) | `.github/skills`, `.claude/skills`, `~/.copilot/skills` | ✅ |
| Kiro | [kiro-setup.md](kiro-setup.md) | `.kiro/skills`, `~/.kiro/skills` | ✅ |
| Factory Droid | [factory-droid-setup.md](factory-droid-setup.md) | `~/.factory/skills`, `.factory/skills`, `.agent/skills` | ✅ |
| DeepSeek Harness | [dsh-setup.md](dsh-setup.md) | `.dsh/skills`, `.agents/skills`, `~/.dsh/skills`, `~/.agents/skills` | ✅ |
| IBM Bob | [bob-setup.md](bob-setup.md) | `.bob/skills`, `~/.bob/skills` | ✅ |

For Claude Code, Gemini CLI, and Codex CLI, see the [README install section](../README.md#installation).
`./scripts/install.sh gemini` and `./scripts/install.sh codex` also work and use the flat layout these
two require (Gemini discovers skills only one level deep).

## Any other agent

If your agent only reads project instructions, keep your existing project rules.
Point it at the installed skill using a path it can read. For example, with
the `agents --project` layout, add this text to your own instruction file.

> For a requested PR review, read `.agents/skills/brooks-review/SKILL.md`,
> resolve its Setup files relative to that skill, and follow its Process.
> If the skill or diff is unavailable, say what is missing. Do not edit files.

Keep brooks-lint's own `AGENTS.md` in its checkout. It contains maintainer
policies for committing and pushing changes to this repository.

## Verification status

Current maintainer verification covers Codex-related capabilities only. Other integrations retain
historical verification or documentation based on their official skill specifications. Automated
installer checks cover file layouts; they do not establish end-to-end behavior in every host.
This tool list describes compatibility, not a measured market-share percentage.

Community verification is welcome: [open an issue](https://github.com/hyhmrright/brooks-lint/issues/new)
with the platform, version, and what you saw, working or broken.
