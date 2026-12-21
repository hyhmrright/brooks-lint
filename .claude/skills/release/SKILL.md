---
name: release
description: >
  Cut a brooks-lint release: set the version in package.json, propagate it across
  all four plugin manifests and every version-bearing text file (README badges,
  docs site metadata), write the CHANGELOG entry, validate, then commit, push,
  tag, and publish the GitHub release.
  Triggers when the maintainer asks to "release", "cut a release", "ship a new
  version", or "bump and publish" brooks-lint.
  Do NOT trigger for: propagating an already-decided version without releasing
  (use `npm run bump` directly), CHANGELOG edits alone, or questions about the
  release process that don't ask to perform it.
disable-model-invocation: true
---

# brooks-lint — Release

Use `$ARGUMENTS` as the proposed version. Only an explicit release request
authorizes publication. Honor holds. Read [Release Process](../../../AGENTS.md#release-process)
and [Release audit](../../../docs/maintainer-reference.md#release-audit).
Follow them in order. Check the entire backlog before accepting a version.
Resolve version conflicts before bumping. Use `--no-git-tag-version`.
Preserve unrelated changes and labels. Never force-push.

Stop before tagging unless every Validate job and `npm run release:ci` passed
for the exact main commit being released. Use that SHA as the publication
target. If interrupted, check the remote, tags and registry before proceeding.
Report completed steps, remaining gates, verified revision and publication URL
when available.
