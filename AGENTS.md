# Maintaining brooks-lint

Maintain portable Agent Skills grounded in fourteen classic engineering books.
Keep internal documentation and configuration in English. VS Code extension
work is out of scope.

## Working agreement

- Confirm the active checkout, branch and diff. Preserve unrelated work.
  For multi-step tasks state the outcome, constraints and verification plan.
  Choose routine implementation details independently. Revisit the plan when
  evidence changes and report blockers with their impact.
- Use `$brooks-harness` from `.agents/skills/brooks-harness/SKILL.md` for
  repository maintenance. Work in the current session unless delegation is
  authorized. Optional reviewers inherit the session model and permissions.
- Edit `skills/` directly. Codex discovers local symlinks in `.agents/skills/`.
  Read only the relevant sections of [the maintainer reference](docs/maintainer-reference.md)
  for platform changes, plugin packaging, hooks, star history, eval design
  or release audits. Use `package.json`, `scripts/version-refs.mjs` and
  `skills/_shared/source-coverage.md` for version, version references and books.
- For long investigations keep raw logs in an ignored, unique `_workspace/`
  directory. At handoff preserve the revision, decisions, evidence paths,
  open failures and next check. Verify the revision before reusing evidence.

## Analysis

Use the matching local skill for PR review (`$brooks-review`), architecture
(`$brooks-audit`), debt (`$brooks-debt`), test quality (`$brooks-test`),
health (`$brooks-health`) or a full sweep (`$brooks-sweep`). For Lean contract
verification use `$brooks-verify` and [its scope](docs/lean-review.md).

Read the selected SKILL.md, its guide, required shared references and any
project `.brooks-lint.yaml` before analysis. Diagnose before suggesting fixes.
Each finding follows **Symptom → Source → Consequence → Remedy**.
Use `skills/_shared/common.md` for scoring and report format. Apply the
configured `strict`, `balanced` (default) or `legacy-friendly` preset.

## Adding a New Skill

1. `skills/{name}/SKILL.md` — frontmatter with `name`, `description` (must include the "Do NOT trigger for:" clause) and `metadata:` › `opencode/slash: "true"`, plus a `Process` section (3–6 bullets citing guide step ranges)
2. `skills/{name}/{name}-guide.md` — sequentially numbered steps, no gaps; sub-steps like `Step 2a` allowed
3. Add ≥1 happy-path eval scenario + ≥1 false-positive scenario (`no_risk_codes: true`) to `evals/evals.json`
4. `npm run validate` (structure + step continuity) and `npm run evals` (eval schema)
5. Test locally: link the new skill into `.agents/skills/`, invoke it in a Codex session, and verify the output. Keep `_shared` linked alongside the skill folders.

## Verification

Run `npm run check` on the final tree. It covers doctor, validation, unit
tests, structural evals (76 scenarios), parser benchmark and offline Codex
fixtures. Report failures and skipped Lean checks. Parser fidelity alone
cannot establish diagnostic accuracy.

Live Codex experiments require explicit scope. Freeze rules and controls
before blind collection, preserve rejected drafts and separate repeat runs
from independent evidence. Maintainer testing covers Codex only. Preserve
other integrations without claiming current verification. Do not run
Anthropic live evals for routine verification.

## Mandatory Commit and Push

- After completing any code, documentation, or configuration change, run the applicable checks, commit all task-owned changes, and push the commit to the current branch's remote before handing off. This is standing authorization; do not ask for confirmation each time.
- Preserve unrelated uncommitted changes and exclude them from the commit. Never force-push.
- If checks, commit, or push fail, report the failure clearly; do not claim completion or bypass checks.
- Creating tags and publishing releases still require an explicit release request.

Include a `Changelog:` trailer for changes deferred to the next release.
Report the revision, checks, remaining risks and push status.

## Release Process

Honor publication holds. Only an explicit release request authorizes a tag or
publication. Check the current remote, tag and registry state before resuming an
interrupted release. Withdrawn npm versions cannot be reused.

1. Run `npm run changelog:audit` before selecting the version. Consider the entire
   unreleased range. Resolve any conflict with the requested version before bumping.
2. Set `npm version <version> --no-git-tag-version`, then run `npm run bump`.
   Add the `## [<version>] - YYYY-MM-DD` section to CHANGELOG.md by hand.
   Re-run `npm run changelog:audit` and walk every entry in [the release audit](docs/maintainer-reference.md#release-audit).
3. Synchronize all README translations, manifests, website, Action examples and
   installation guides. Run `npm run check`, commit the release changes and push.
   Follow branch protection and verify the resulting release commit on main.
4. Synchronize About, topics and managed labels from `.github/repository-metadata.json`
   with `npm run github:metadata -- --apply` followed by `npm run github:metadata -- --check`.
   Preserve unrelated labels.
5. Wait for every Validate matrix job on that exact main commit to succeed.
   Run `npm run release:ci` from that revision. If the revision changes, repeat
   verification. Local checks alone never permit publication.
6. Only after those gates, publish the requested release against the verified SHA
   using the corresponding changelog section. Verify the resulting tag and URL.
