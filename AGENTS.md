# brooks-lint

Portable diagnostics grounded in fourteen classic engineering books.
Keep internal docs and config in English. Exclude VS Code extension work.

## Choose one workflow

- Changing this plugin, its prompts, evals or packaging? Use
  [.agents/skills/brooks-harness/SKILL.md](.agents/skills/brooks-harness/SKILL.md).
  Check branch, diff and consumers first. Work in-session unless authorized
  to delegate. Preserve unrelated work. Edit `skills/` through this checkout,
  never an installed cache. Keep long-run evidence in a unique ignored
  `_workspace/` directory with its revision and inputs.
- Diagnosing existing code? Use local `$brooks-review` for diffs, `$brooks-audit`
  for architecture, `$brooks-debt` for priorities, `$brooks-test` for suites,
  `$brooks-health` for dashboards or `$brooks-sweep` for a full sweep.
  Lean contracts use `$brooks-verify` within [scope](docs/lean-review.md).
  Respect exclusions. Follow the chosen Setup and Process. Apply project
  configuration first. Diagnose before fixes. Use **Symptom → Source →
  Consequence → Remedy** and `skills/_shared/common.md` presets `strict`,
  `balanced` (default) or `legacy-friendly`.

## Adding a New Skill

Follow the [checklist](docs/maintainer-reference.md#adding-a-new-skill).
Use the same reference for platform mappings, hooks, generated assets and evals.
Version, references and books come from `package.json`, `scripts/version-refs.mjs`
and `skills/_shared/source-coverage.md`.

## Verification

Run `npm run check` and inspect `git diff --check`. Report failures and skips.
Structural evals (76 scenarios) and parser tests cannot establish judgment.
Only run live comparisons with explicit scope, frozen criteria and controls.
Keep failed attempts. Separate repeats from independent evidence.
Maintainer verification covers Codex only. Preserve other integrations.

## Mandatory Commit and Push

After checks pass, commit only task changes with a `Changelog:` trailer for
deferred entries and push the current branch without further confirmation.
Never force-push or bypass protections. Report revision, checks, push status,
risks and blockers. Tags and publication require an explicit release request.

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
