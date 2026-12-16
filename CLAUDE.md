# CLAUDE.md

Guidance for Claude Code when modifying this repository. For repo layout, install steps, and user-facing usage, see `README.md` — this file covers only what's needed to safely *change* the repo.

## What This Repo Is

**brooks-lint** is a Claude Code Plugin for code-quality diagnosis grounded in twelve classic software engineering books. Six independent skills under `skills/` (PR Review, Architecture Audit, Tech Debt, Test Quality, Health Dashboard, Full Sweep) each produce findings in the Iron Law form: **Symptom → Source → Consequence → Remedy**.

## Harness: brooks-lint maintenance

**Goal:** drive changes *to brooks-lint itself* through a verified pipeline so manifests, evals, docs, and trigger boundaries never drift.

**Trigger:** when working ON the plugin — add/edit a skill or guide, refresh the eval suite, fix trigger descriptions, or cut a release — use the `brooks-harness` skill. It runs a sequential subagent pipeline (`.claude/agents/`): **skill-author → eval-curator → consistency-qa → trigger-boundary-auditor → release-manager**. Simple questions, or *using* the analysis skills on some target codebase, do not trigger it.

**Change history:**
| Date | Change | Target | Reason |
|------|--------|--------|--------|
| 2026-06-01 | Initial harness: 5-stage pipeline orchestrator + 4 new agents (skill-author, eval-curator, consistency-qa, release-manager), reusing trigger-boundary-auditor | `.claude/agents/`, `.claude/skills/brooks-harness/` | Pre-existing dev tools (new-skill, release, trigger-boundary-auditor) had no orchestrator wiring them together |

## Workflow Conventions

- **Direct-to-main workflow:** Pushes go to `main` without a PR. After Edit/Write, the global rule's `agent-skills:code-simplify` + `agent-skills:review` steps still run before commit; only the optional PR-only `code-review:code-review` step is skipped.
- **Doc sources of truth:** `package.json` is canonical for version; book inventory is canonical in `skills/_shared/source-coverage.md` (see Gotchas for derivation). README.md, AGENTS.md, GEMINI.md, and CHANGELOG.md must stay in sync — `npm run validate` enforces this.
- **VS Code extension is OUT OF SCOPE.** Do not plan, propose, or reference VS Code extension features.

## Critical Gotchas

- For community testing, install the checkout into a disposable project using
  `node /path/to/brooks-lint/bin/brooks-lint.mjs install claude --project`.
  Keep the six skill folders and `_shared/` together. An existing marketplace
  install is independent of these changes.
- Read the selected skill's Setup files explicitly, including `../_shared/common.md`.
  Apply project configuration and verify each finding against the supplied scope.
  Follow the mode's rules for edits, scoring and missing evidence.
- For guide numbering, trigger boundaries, wrappers, platform mappings and frozen
  evaluation data, follow [maintenance notes](docs/maintenance.md).

## Verification

Run `npm run validate`, `npm test` and `npm run evals` after changes. For parser
or report changes also run `npm run benchmark`. Report failed checks and untested
behavior. Maintainer verification covers Codex only. Keep Claude integration
available for community testing and run live evals only on explicit request.

## Release Process

Follow the [release audit](docs/maintenance.md#release-process) and the local
`release` skill. Require explicit publication authorization and a successful
`npm run release:ci` on the pushed release commit. Respect publication holds.
