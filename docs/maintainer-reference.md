# Maintainer reference

Read the section relevant to the task. Paths are relative to the repository root.

See [research transfer](research-transfer.md) for installed checks, controls and offline experiments.

## Maintainer Reference (Migrated from Claude Code)

- Start a new Codex session if a new skill is missing from discovery. Read the
  relevant shared files explicitly. Keep Process step references aligned with guides.
- **OpenCode slash opt-in:** Every `skills/*/SKILL.md` frontmatter must carry `metadata:` › `opencode/slash: "true"`. OpenCode v2 reads it in `packages/core/src/config/plugin/skill-file.ts` (`metadataBoolean(frontmatter.metadata, "opencode/slash")`) and only then lists the skill in the `/` menu; 1.x ignores the key harmlessly. No other platform reads it, so a new skill would ship with a silently missing `/brooks-*` on OpenCode — `checkOpencodeSlashFlag()` in `validate-repo.mjs` is the only thing that catches it. Do **not** ship `commands/opencode/*.md` wrappers instead (PR #34): on v2 a command that shares a skill's name *shadows* the skill — the `/` popup skips skills already registered as commands (`autocomplete.tsx:526`) and submit checks `isCommand` before `isSkill` (`index.tsx:1292`).
- **Book count is derived, never hardcoded:** `validate-repo.mjs` reads `source-coverage.md` frontmatter and derives `sourceCount` from it. Adding a book = update the frontmatter list + add the corresponding section; the validator auto-adapts.
- **`package.json` is ESM:** `"type": "module"` enables ESM for everything in `scripts/`. Skills are plain markdown — no bundling.
- **Slash commands:** Plugin skills register as `/brooks-lint:brooks-review`. Short forms (`/brooks-review`, `/brooks-audit`, `/brooks-debt`, `/brooks-test`, `/brooks-health`) are auto-installed to `~/.claude/commands/` by the session-start hook — they are thin wrappers, not separate definitions. Each wrapper body must **`Read` its skill's `SKILL.md` directly**, NOT "use the Skill tool to invoke …" — a purely self-referential body loops forever when the skill is model-invoked (upstream re-injects the body without the `<command-name>` tag; issue #21 / `anthropics/claude-code#54535`). The hook substitutes `${CLAUDE_PLUGIN_ROOT}` → the absolute plugin path when installing short forms, because that variable does not expand in user commands. `commands/*.md` is shared: the Gemini extension (`gemini-extension.json`) consumes it as-is; Codex loads `skills/` only.
- **Codex plugin validator — two deliberate failures:** `python3 ~/.codex/skills/.system/plugin-creator/scripts/validate_plugin.py .` (ships with codex-cli) mirrors OpenAI's *workspace ingestion* schema, which is stricter than the Codex CLI loader brooks-lint actually installs through. `interface.defaultPrompt` was a genuine gap and is now fixed; the remaining two failures are intentional and must NOT be "fixed":
  - `` field `commands` is not accepted `` — `"commands": []` is what stops the CLI from migrating `commands/*.md` into duplicate `source-command-brooks-*` skills (issue #22). Confirmed by installing both ways under an isolated `CODEX_HOME`: drop the field and Codex regenerates `.codex-plugin/migrated-command-skills/`. The CLI's `RawPluginManifest` accepts `commands`; only the ingestion schema rejects it.
  - `` skill `_shared` is missing `SKILL.md` `` — the validator only skips dot-prefixed dirs, and `_shared/` is a shared-framework dir by design (see above). Renaming it to `.shared/` would also require changing `install.sh`'s `cp -R "$SRC"/*`, whose glob does not match dot-dirs.
- **GitHub Action cache:** `.github/actions/brooks-lint/action.yml` uses `actions/cache@v6` with built-in cache-hit guard — do NOT add a manual directory check.
- **Adding a platform is derived, not hardcoded:** create `docs/<name>-setup.md`, add the platform to `install.sh`'s `PLATFORMS` **and** both `global_dir()` / `project_dir()` case tables, then link the new guide from every `README*.md` and `docs/getting-started.md` **and** add the name to each of those documents' `<platform> = …` enumeration (the `<平台> = …` line in the zh translations). That enumeration must list every `PLATFORMS` entry, `claude` included — it is the one spot a platform has to be spelled out, since a bare mention elsewhere is worthless as a check (`~/.bob/skills` in a table row already contains "bob"). `npm run validate` derives all three sides (`scripts/platforms.mjs`) and fails on any gap — a guide missing from one translation, a `PLATFORMS` entry with no directory mapping, or a platform absent from one document's enumeration. Do not add a hand-maintained platform list anywhere.
- **Star history is data-first, never hand-drawn:** `assets/star-history.json` (raw `starred_at` timestamps, no usernames) is the source of truth; `assets/star-history.svg` is a pure function of it. Never hand-edit the SVG — `npm run validate` re-renders and fails on any mismatch. `node scripts/gen-star-history.mjs` refetches (needs `GITHUB_TOKEN` or `gh auth`, since GitHub restricted the stargazers API to admins/collaborators on 2026-06-30); `--render-only` redraws offline from the committed data. The render must stay deterministic — anchoring the time axis to the clock would make the weekly workflow commit noise on every run.
- **Custom risks:** Teams add project-specific risk codes via `custom-risks-guide.md` in their project root. Template lives at `skills/_shared/custom-risks-guide.md`.

## Prompt maintenance

Keep repository-wide rules in the CLI entry files. Put the mode decision,
inputs and requested output in SKILL.md. Give the agent a short path to
the relevant evidence and a clear reason to expand it. Preserve decisive
counterexamples, exceptions, edit boundaries and verification even when
shortening a report. See [OpenAI prompting guidance](https://learn.chatgpt.com/docs/prompting),
[skill design](https://learn.chatgpt.com/docs/build-skills) and
[AGENTS.md guidance](https://developers.openai.com/codex/guides/agents-md/).

When changing headings or line ranges, update the interactive reading index
and its boundary tests. Test on the same tasks against the previous skills.
Record input, cached input and output per turn. Report total tokens and total
less cached input separately. Keep judge usage separate. A shorter file does
not establish lower session usage. See [Codex evaluation](codex-behavior-evals.md).

## Adding a New Skill

1. `skills/{name}/SKILL.md` — frontmatter with `name`, `description` (must include the "Do NOT trigger for:" clause) and `metadata:` › `opencode/slash: "true"`, plus a `Process` section (3–6 bullets citing guide step ranges)
2. `skills/{name}/{name}-guide.md` — sequentially numbered steps, no gaps; sub-steps like `Step 2a` allowed
3. Add ≥1 happy-path eval scenario + ≥1 false-positive scenario (`no_risk_codes: true`) to `evals/evals.json`
4. `npm run validate` (structure + step continuity) and `npm run evals` (eval schema)
5. Test locally: link the new skill into `.agents/skills/`, invoke it in a Codex session, and verify the output. Keep `_shared` linked alongside the skill folders.

## Eval Suite

`evals/evals.json` contains 74 benchmark scenarios (IDs 50 and 51 are reserved for retired Sweep cases) covering R1–R6 (code decay) and T1–T6 (test decay), including false-positive / tradeoff cases that must NOT be flagged. Each scenario has `id`, `name`, `prompt`, `expected_output`, `mode`, `files`. Optional boundary settings (mutually exclusive): `no_risk_codes: true` (no findings allowed), `no_health_score: true` (Health Score suppression test), or `forbidden_risk_codes: [R5]` (only those codes are forbidden; other findings are permitted).

To add a scenario: append to the `evals` array with the next sequential `id` and the relevant risk code. Validate structure with `npm run evals`; use live runs only for an explicitly scoped experiment.

`expected_output` should describe the Iron Law finding (Symptom + risk code) and a Health Score range; it does NOT need to be verbatim. The deterministic evaluator checks report structure and finding risk codes, not semantic truth or whether the evidence establishes the diagnosis. Human or semantic review is still needed for those claims. For entirely clean false-positive / tradeoff scenarios, set `no_risk_codes: true`; use `forbidden_risk_codes` for targeted exclusions.

The API eval runner diagnoses supplied fixtures in `review`, `audit`, `debt`, `test`,
and `health`. It explicitly skips `verify` scenarios in default runs and excludes them
from pass-rate denominators; selecting unsupported scenarios explicitly is an error.
The CI runner supports only
`review` on a collected diff. See `docs/runner-contracts.md` for scope and input rules.

## Codex Behavioral Evaluation

`npm run evals:codex -- --model <model> --runs 3` is an opt-in, real Codex CLI
comparison against a no-skill baseline. Eleven fixtures cover review,
audit, test, and non-trigger controls. It measures observed skill reads, semantic
completion, false positives, recall, and explicit severity calibration. Separate
model judging is not human validation. `npm run evals:codex:validate` is offline;
raw runs are ignored. See `docs/codex-behavior-evals.md` for isolation, evidence,
limitations, and authentication. Never run live evaluation as an implicit offline
validation step. The historical Anthropic runner remains separate.

## Real PR comparisons

The [PR30 study kit](../evals/pr30/README.md) freezes 30 upstream pull requests and a paired Review/Test grading protocol for 3.1 development. Its offline checks supply no model results.

[Hard12](../evals/hard12/README.md) evaluates the second 3.1 candidate on disjoint repositories with multi-path contracts and partial assertions. Keep its results separate from PR30.

[Open18](../evals/open18/README.md) separates open correctness discovery
from excerpt detection. Keep private witnesses out of diagnostic inputs.

[Deep12](../evals/deep12/README.md) tests state-dependent discovery,
pooled input and Test fallback after Open18. Preserve the distinction
between a served guide, a complete read and a correct answer.

[State12](../evals/state/README.md) scores distinct mechanisms within
a patch, cross-file state effects and bounded clean controls. Check pooled
input separately from cache savings and per-assertion Test results.

[Transfer18](../evals/transfer/README.md) uses different PRs from the
State12 repositories. Check complete multi-defect discovery and state
traces separately. Split standard Test input from short excerpts.

[Fresh12](../evals/fresh/README.md) uses three new repositories. Check
control alarms, failure stages, paired Test losses and pooled tokens for
mixed or incomplete excerpts against the frozen criteria.

[Gate18](../evals/gate/README.md) expands to three further repositories.
Check both state and return-value traces, strict paired Test losses and
guide calls alongside pooled input, including cached tokens.

[Persist24](../evals/persist/README.md) doubles the initial control count
from Gate18 and pairs four multi-defect cases with cross-file state traces.
Check the ten standard inspections separately from the pooled totals.
[Holdout32](../evals/holdout/README.md) separates disk persistence from
in-process reuse and checks denial counts and paired Test outcomes.
[Final36](../evals/final36/README.md) checks three persistent cache paths
and separates paired assertion judgments from probe effectiveness.
[Recheck42](../evals/recheck42/README.md) covers persisted JSON, legacy
readers, independent callbacks and negative controls on six new repositories.
[Storage48](../evals/storage48/README.md) checks SQLite and disk cache
state, executable AST controls and paired Test outcomes on five new repositories.
[Behavior54](../evals/behavior54/README.md) checks observable changes in
clean controls, cross-file persistence and independent Test assertions.
[Paths62](../evals/paths62/README.md) covers multi-path preflight, replay files, SQLite,
directory creation and a separate vocabulary control series.
[Cross72](../evals/cross72/README.md) checks macOS and Linux controls, ambient locale
counterexamples, SQL and document sessions, spreadsheet cells and capped reads.
Its Registry28 supplement measures style and lexer registration separately.

## Parser-Fidelity Benchmark

`evals/benchmark-corpus.json` is a FROZEN corpus of 30 real, model-generated reports (one per curated sample, across all six modes) each paired with an independently-graded finding inventory. `scripts/benchmark.mjs` (`npm run benchmark`) runs the shipped parser (`report-parse.mjs` / `sarif.mjs`) against it and reports severity-count fidelity, risk-code precision/recall, and SARIF validity; `npm test` guards the same as a deterministic regression. This is distinct from the eval suite: it benchmarks the **parser/SARIF plumbing**, not model judgment. The corpus is a frozen artifact — regenerate it only by re-running the generation workflow and hand-checking the new ground truth; do NOT hand-edit `report` or `truth` to make a failing parser pass.

## Development Commands

```bash
npm run bump              # Propagate the package.json version to all manifests + every version-bearing text file (NOT changelog)
npm run validate          # Repo consistency: manifests, version refs, changelog, source inventory, skills structure
npm run changelog:audit   # Release-time: account for every commit since the last tag (see Release Process)
npm run doctor            # Check tool versions and local Codex skill links
npm run check             # Offline gate including tests, evals and benchmark
npm test                  # Discover Node and Python suites in maintained directories
npm run evals             # Eval structural validation (IDs, fields, risk-code refs)
npm run evals:live        # Historical Anthropic evals (requires ANTHROPIC_API_KEY)
npm run evals:codex:validate # Offline real-Codex fixture validation
npm run evals:codex -- --model <model> # Opt-in paired Codex behavioral comparison
npm run benchmark         # Parser-fidelity benchmark on the frozen real-report corpus
npm run history           # View Health Score trend (.brooks-lint-history.json)

# Test hooks locally
bash hooks/session-start                        # local branch
CLAUDE_PLUGIN_ROOT=1 bash hooks/session-start   # plugin platform branch
```

## Release audit

**Audit the commit range against the changelog — every commit, no sampling.** `npm run changelog:audit` (`scripts/changelog-audit.mjs`) derives the range from the last release tag (`v[0-9]*`) and prints it as a checklist to walk, with three exemptions applied for you: the release bump itself, a merge commit (its branch commits are listed separately), and the weekly star-history refresh — a `[bot]` author's commit touching only the files `gen-star-history.mjs` exports as `STAR_HISTORY_FILES`. That last one is judged by what the commit *changed*, not by its subject: `[bot]` plus `chore:` was wide enough to exempt a `dependabot[bot]` `chore(deps): bump …`, and a dependency bump is a change this changelog records. **Nothing else is exempt** — internal hardening with no user-visible behavior change (a new validator check, a test-only guard) earns an entry, and so does a maintainer-facing doc fix from an outside contributor, who gets credited by `@handle` like any other.

Between releases the command reports the same range as the *next* release's backlog and exits 0; it only enforces while a release is in progress, because nobody edits a section that already shipped.

The script fails on the one gap it can *prove*: a pull request merged in the range whose `#N` the section never cites. `checkChangelogCoverage()` runs that same check inside `npm run validate`, but **only while a release is in progress** — derived as "`package.json`'s version has no `v<version>` tag yet", so it is a no-op during normal work and unskippable at the one moment it matters. It needs tags, which is why `validate.yml` checks out with `fetch-depth: 0`. It says what it did on stdout every run — `Changelog coverage: not audited — <reason>.` when it stands down, and `audited <n> commits in <range> — pull-request citations only; walk the rest` when it does not. A gate whose off-state looks like a pass is the silence this check exists to remove, and a pass that claims more than it checked is the other half of it. Everything else on the checklist is judgment and stays yours.

**Do not read a green audit as proof the changelog is complete.** Three things it cannot see, by construction:
- **A bare number anywhere clears the gate.** Citation is matched as `#N` or a `/pull/N` link *anywhere in the section* — including a mention in passing, which is the exact 1.6.0 trap ("it reads as prior state when a later entry mentions it"). The check proves the number was written, not that an entry was written.
- **A rebase-merged PR is invisible.** It leaves neither a `(#N)` subject nor a merge commit, so it is an ordinary checklist line with nothing enforced behind it.
- **Whatever rides along in the release bump is never audited.** Step 5 stages everything `npm run bump` rewrote, and step 4 says "fix and re-run until clean" — so a fix made during validation lands inside the exempt commit and no release ever sees it. Land such fixes as their own commit before bumping.

**A commit that defers its changelog entry says so in a `Changelog:` trailer**, so the audit can surface it in the checklist:

```
Changelog: added — platform docs and installer mappings are cross-checked
```

Use it when a change lands without a version bump. A trailer rather than a sentence in the body, because prose cannot tell a commit deferring its own entry from one quoting another commit that did. This is what 1.6.0 got wrong twice: `d4b5c40` asked in plain prose to be logged in the next release and was missed anyway, and PR #25 went uncredited in a release that credited two other contributors. Both were found only by auditing after publishing.
