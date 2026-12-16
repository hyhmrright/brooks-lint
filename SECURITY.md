# Security Policy

## Scope

This policy covers all brooks-lint integrations, including Claude Code, Codex CLI, and Gemini CLI.

Report unexpected instructions followed from reviewed files, writes beyond
the requested scope, or exposure of private review data. Include the host,
installed version, mode and a minimal example with credentials and private
source removed.

- Skills run with the host agent's access. Sweep can change project files.
  Completed reviews may record local score history when writes are permitted.
- Installers copy skills into user or project directories. The Claude session
  hook can install command wrappers in `~/.claude/commands/`.
- The GitHub Action sends the collected diff to the configured model provider.
  Review [runner contracts](docs/runner-contracts.md) before using private inputs.
- Treat raw evaluation traces as sensitive. Check for private paths, prompts
  and model output before sharing them.

## Reporting a Vulnerability

**Do not open a public GitHub issue for security concerns.**

Email: hyhmrright@gmail.com

Or use [GitHub's private vulnerability reporting](https://github.com/hyhmrright/brooks-lint/security/advisories/new).

You can expect an acknowledgement within 48 hours and a resolution or status update within 7 days.

## What to Include

- Description of the vulnerability
- Steps to reproduce
- Potential impact
- Suggested fix (optional)
