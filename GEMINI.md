# GEMINI.md

This repository is an AI-powered code quality tool grounded in twelve classic engineering books (e.g., *The Mythical Man-Month*, *Code Complete*, *A Philosophy of Software Design*, *Software Engineering at Google*).

## Skill Integration
- **Auto-trigger:** You **must** proactively activate the appropriate skill whenever discussing code quality, PR reviews, architecture health, test quality, or technical debt.
- **Command Mapping:** 
  - `/brooks-review`: PR Review (loads `skills/brooks-review/`)
  - `/brooks-audit`: Architecture Audit (loads `skills/brooks-audit/`)
  - `/brooks-debt`: Tech Debt Assessment (loads `skills/brooks-debt/`)
  - `/brooks-test`: Test Quality Review (loads `skills/brooks-test/`)
  - `/brooks-health`: Health Dashboard (loads `skills/brooks-health/`)
  - `/brooks-sweep`: Full Sweep & Auto-Fix (loads `skills/brooks-sweep/`)
- **After activation (CRITICAL):** Once a skill is activated via slash command, you MUST immediately read the skill's `SKILL.md` and follow every step in its **Setup** and **Process** sections — do NOT wait for additional user input. Treat the slash command as the trigger to start the review right away.

## Engineering Standards
- **Language:** Repo source and configuration stay in English for international consistency. Review output follows the user's language — see the "Language rule" in `skills/_shared/common.md` (Iron Law field labels, book titles, and smell names stay in English even when the prose is translated).
- **The Iron Law:** NEVER suggest fixes before completing risk diagnosis. Every finding MUST follow: **Symptom → Source → Consequence → Remedy**.
- Read the project's `.brooks-lint.yaml` before analysis. Use the scoring table in
  `skills/_shared/common.md` for `strict`, `balanced` (default) or `legacy-friendly`.
  When applicable, score the report from 100 with a floor of 0.
- Check the requested scope and evidence before reporting. Distinguish missing
  inputs from a clean review. Follow the selected mode's limits on edits.
- For plugin changes, consult [maintenance notes](docs/maintenance.md). Run
  `npm run validate`, `npm test` and `npm run evals` (64 scenarios). For parser
  changes run `npm run benchmark` on the frozen 30 reports. Keep live runs opt-in.
  Current maintainer verification covers Codex only.

## Runner Boundaries

All six skills remain available to interactive agents with the necessary project
access. The tool-less CI runner supports only `review` on a collected diff. API evals
cover supplied fixtures in the five read-only modes; `sweep` requires interactive
execution and is explicitly excluded from API eval pass rates. Deterministic eval
checks validate report structure and risk codes, not semantic correctness. See
`docs/runner-contracts.md` for the shared contracts.

## Release Preparation

Only publish on explicit request. Run `npm run release:ci` after the remote checks.
Keep the six README translations, CHANGELOG, four plugin manifests, website metadata,
installation guides, and Action examples synchronized with `package.json` via
`npm run bump`. Apply GitHub About, topics, and managed labels from
`.github/repository-metadata.json` with `npm run github:metadata -- --apply`, then
verify with `npm run github:metadata -- --check`. Preserve unrelated issue labels.
Run the full offline gate, push, and require the exact commit's remote Validate
matrix to pass before any publication. Honor explicit user publication holds;
passing CI is not publication approval. Withdrawn npm versions cannot be reused.

## Development & Debugging
- **Skill Testing:** After modifying `skills/` locally, exit the Gemini CLI (`/quit`) and relaunch to pick up the changes.
- **Extension Installation:** Users can install the extension in the current workspace via `/extensions install .`.

---
**Note:** Gemini CLI should prioritize instructions found in `GEMINI.md` when operating in this repository.

## Codex Behavioral Evaluation

The opt-in `npm run evals:codex -- --model <model>` runner compares real Codex
behavior with and without skills across seven fixtures. It has separate semantic
judging and does not change the historical Anthropic API runner. Offline checks
use `npm run evals:codex:validate`; see `docs/codex-behavior-evals.md` for scope,
isolation, evidence, and limitations.
