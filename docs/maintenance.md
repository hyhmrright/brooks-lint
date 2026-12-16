# Maintaining brooks-lint

Use this reference when changing the plugin itself. For reviews in another repository, follow [Getting started](getting-started.md).

## Adding a New Skill

1. `skills/{name}/SKILL.md` — frontmatter with `name`, `description` (must include the "Do NOT trigger for:" clause) and `metadata:` › `opencode/slash: "true"`, plus a `Process` section (3–6 bullets citing guide step ranges)
2. `skills/{name}/{name}-guide.md` — sequentially numbered steps, no gaps; sub-steps like `Step 2a` allowed
3. Add ≥1 happy-path eval scenario + ≥1 false-positive scenario (`no_risk_codes: true`) to `evals/evals.json`
4. `npm run validate` (structure + step continuity) and `npm run evals` (eval schema)
5. Test locally: link the new skill into `.agents/skills/`, invoke it in a Codex session, and verify the output. Keep `_shared` linked alongside the skill folders.

For a new mode, check the supported modes in the installer, parser and eval runners before claiming support. See [runner contracts](runner-contracts.md).

## Platform compatibility

- **OpenCode slash opt-in:** Every `skills/*/SKILL.md` frontmatter must carry `metadata:` › `opencode/slash: "true"`. OpenCode v2 reads it in `packages/core/src/config/plugin/skill-file.ts` (`metadataBoolean(frontmatter.metadata, "opencode/slash")`) and only then lists the skill in the `/` menu; 1.x ignores the key harmlessly. No other platform reads it, so a seventh skill would ship with a silently missing `/brooks-*` on OpenCode — `checkOpencodeSlashFlag()` in `validate-repo.mjs` is the only thing that catches it. Do **not** ship `commands/opencode/*.md` wrappers instead (PR #34): on v2 a command that shares a skill's name *shadows* the skill — the `/` popup skips skills already registered as commands (`autocomplete.tsx:526`) and submit checks `isCommand` before `isSkill` (`index.tsx:1292`).
- **Book count is derived, never hardcoded:** `validate-repo.mjs` reads `source-coverage.md` frontmatter and derives `sourceCount` from it. Adding a book = update the frontmatter list + add the corresponding section; the validator auto-adapts.
- **`package.json` is ESM:** `"type": "module"` enables ESM for everything in `scripts/`. Skills are plain markdown — no bundling.
- **Slash commands:** Plugin skills register as `/brooks-lint:brooks-review`. Short forms (`/brooks-review`, `/brooks-audit`, `/brooks-debt`, `/brooks-test`, `/brooks-health`, `/brooks-sweep`) are auto-installed to `~/.claude/commands/` by the session-start hook — they are thin wrappers, not separate definitions. Each wrapper body must **`Read` its skill's `SKILL.md` directly**, NOT "use the Skill tool to invoke …" — a purely self-referential body loops forever when the skill is model-invoked (upstream re-injects the body without the `<command-name>` tag; issue #21 / `anthropics/claude-code#54535`). The hook substitutes `${CLAUDE_PLUGIN_ROOT}` → the absolute plugin path when installing short forms, because that variable does not expand in user commands. `commands/*.md` is shared: the Gemini extension (`gemini-extension.json`) consumes it as-is; Codex loads `skills/` only.
- **Codex plugin validator — two deliberate failures:** `python3 ~/.codex/skills/.system/plugin-creator/scripts/validate_plugin.py .` (ships with codex-cli) mirrors OpenAI's *workspace ingestion* schema, which is stricter than the Codex CLI loader brooks-lint actually installs through. `interface.defaultPrompt` was a genuine gap and is now fixed; the remaining two failures are intentional and must NOT be "fixed":
  - `` field `commands` is not accepted `` — `"commands": []` is what stops the CLI from migrating `commands/*.md` into duplicate `source-command-brooks-*` skills (issue #22). Confirmed by installing both ways under an isolated `CODEX_HOME`: drop the field and Codex regenerates `.codex-plugin/migrated-command-skills/`. The CLI's `RawPluginManifest` accepts `commands`; only the ingestion schema rejects it.
  - `` skill `_shared` is missing `SKILL.md` `` — the validator only skips dot-prefixed dirs, and `_shared/` is a shared-framework dir by design (see above). Renaming it to `.shared/` would also require changing `install.sh`'s `cp -R "$SRC"/*`, whose glob does not match dot-dirs.
- **GitHub Action cache:** `.github/actions/brooks-lint/action.yml` uses `actions/cache@v6` with built-in cache-hit guard — do NOT add a manual directory check.
- **Adding a platform is derived, not hardcoded:** create `docs/<name>-setup.md`, add the platform to `install.sh`'s `PLATFORMS` **and** both `global_dir()` / `project_dir()` case tables, then link the new guide from every `README*.md` and `docs/getting-started.md` **and** add the name to each of those documents' `<platform> = …` enumeration (the `<平台> = …` line in the zh translations). That enumeration must list every `PLATFORMS` entry, `claude` included — it is the one spot a platform has to be spelled out, since a bare mention elsewhere is worthless as a check (`~/.bob/skills` in a table row already contains "bob"). `npm run validate` derives all three sides (`scripts/platforms.mjs`) and fails on any gap — a guide missing from one translation, a `PLATFORMS` entry with no directory mapping, or a platform absent from one document's enumeration. Do not add a hand-maintained platform list anywhere.
- **Star history is data-first, never hand-drawn:** `assets/star-history.json` (raw `starred_at` timestamps, no usernames) is the source of truth; `assets/star-history.svg` is a pure function of it. Never hand-edit the SVG — `npm run validate` re-renders and fails on any mismatch. `node scripts/gen-star-history.mjs` refetches (needs `GITHUB_TOKEN` or `gh auth`, since GitHub restricted the stargazers API to admins/collaborators on 2026-06-30); `--render-only` redraws offline from the committed data. The render must stay deterministic — anchoring the time axis to the clock would make the weekly workflow commit noise on every run.
- **Custom risks:** Teams add project-specific risk codes via `custom-risks-guide.md` in their project root. Template lives at `skills/_shared/custom-risks-guide.md`.

## Eval Suite

`evals/evals.json` contains 64 benchmark scenarios covering R1–R6 (code decay) and T1–T6 (test decay), including false-positive / tradeoff cases that must NOT be flagged. Each scenario has `id`, `name`, `prompt`, `expected_output`, `mode`, `files`. Optional boundary settings (mutually exclusive): `no_risk_codes: true` (no findings allowed), `no_health_score: true` (Health Score suppression test), or `forbidden_risk_codes: [R5]` (only those codes are forbidden; other findings are permitted).

To add a scenario: append to the `evals` array with the next sequential `id` and the relevant risk code. Validate structure with `npm run evals`; only for explicitly requested historical comparisons, use `npm run evals:live` (requires `ANTHROPIC_API_KEY`).

`expected_output` should describe the Iron Law finding (Symptom + risk code) and a Health Score range; it does NOT need to be verbatim. The deterministic evaluator checks report structure and finding risk codes, not semantic truth or whether the evidence establishes the diagnosis. Human or semantic review is still needed for those claims. For entirely clean false-positive / tradeoff scenarios, set `no_risk_codes: true`; use `forbidden_risk_codes` for targeted exclusions.

The API eval runner diagnoses supplied fixtures in `review`, `audit`, `debt`, `test`,
and `health`. It explicitly skips `sweep` scenarios in default runs and excludes them
from pass-rate denominators; selecting unsupported scenarios explicitly is an error.
Full Sweep needs an interactive execution environment. The CI runner supports only
`review` on a collected diff. See `docs/runner-contracts.md` for scope and input rules.

## Codex Behavioral Evaluation

`npm run evals:codex -- --model <model> --runs 3` is an opt-in, real Codex CLI
comparison against a no-skill baseline. Seven independent fixtures cover review,
audit, test, and non-trigger controls. It measures observed skill reads, semantic
completion, false positives, recall, and explicit severity calibration. Separate
model judging is not human validation. `npm run evals:codex:validate` is offline;
raw runs are ignored. See `docs/codex-behavior-evals.md` for isolation, evidence,
limitations, and authentication. Never run live evaluation as an implicit offline
validation step. The historical Anthropic runner remains separate.

## Parser-Fidelity Benchmark

`evals/benchmark-corpus.json` is a FROZEN corpus of 30 real, model-generated reports (one per curated sample, across all six modes) each paired with an independently-graded finding inventory. `scripts/benchmark.mjs` (`npm run benchmark`) runs the shipped parser (`report-parse.mjs` / `sarif.mjs`) against it and reports severity-count fidelity, risk-code precision/recall, and SARIF validity; `npm test` guards the same as a deterministic regression. This is distinct from the eval suite: it benchmarks the **parser/SARIF plumbing**, not model judgment. The corpus is a frozen artifact — regenerate it only by re-running the generation workflow and hand-checking the new ground truth; do NOT hand-edit `report` or `truth` to make a failing parser pass.

## Replay historical skill prompts

After editing skill Markdown, use `npm run evals:bounded-health` and
`npm run evals:focused-skills` to check historical reproducibility.
`scripts/replay-focused-skills.mjs` rebuilds the focused snapshot in a temporary
directory. It reads 13 documents from frozen prompts and the seven omitted
documents from `scripts/focused-replay-guidance.json` (originals at `f402b91`).
Each must match the focused freeze's SHA-256 digest. The bounded replay then
restores four earlier revisions from its existing archive.

Never refresh these inputs from current skills or use them for live runs.
A successful replay verifies historical inputs. Assess current behavior separately
using [prompt controls](prompting.md#check-a-prompt-change).

## Release Process

Use the [release skill](../.agents/skills/release/SKILL.md) for execution.
For npm and DSH, also check [publication requirements](npm-publishing.md).
Only publish to authorized destinations. Keep previous approvals tied to
their original versions.

### Audit the backlog

1. Run `npm run changelog:audit` with complete history and tags **before choosing
   the version**. Account for the entire unreleased range. A new platform can
   require a minor release even when the latest change only corrects a typo.
2. Walk every listed commit. Include internal checks and test-only improvements.
   Credit outside contributors by handle, including for maintenance documentation.
   For work landing between releases, flag the future entry in the commit trailer.

   ```text
   Changelog: added — platform docs and installer mappings are cross-checked
   ```

3. The script excludes the release bump, merge commits whose branch commits
   are listed separately, and a bot's star refresh touching only `STAR_HISTORY_FILES`.
   Dependency updates still count. Land validation fixes separately before bumping.
4. After the bump, update the new CHANGELOG section and rerun the audit. An
   untagged package version activates the PR citation check in `npm run validate`.
   Between releases, a skipped audit gives no evidence of coverage.

### Check what automation misses

- A passing citation check only proves a recognized PR number appears somewhere
  in the section. Confirm that its entry explains the actual change.
- Rebase merges can lack a recognizable PR number. Review their individual commits.
- Inspect the bump diff separately. Changes folded into that commit escape the audit.

### Verify publication

Synchronize all translations, installation guides, manifests, Action examples,
website and GitHub metadata. Preserve unrelated labels. Wait for every Validate
job on the exact pushed commit and run `npm run release:ci`. A later commit
requires a new run. Honor publication holds and never reuse withdrawn npm versions.
