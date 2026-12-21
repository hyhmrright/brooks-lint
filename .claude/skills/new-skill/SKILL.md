---
name: new-skill
description: >
  Scaffold a new brooks-lint analysis skill so it passes `npm run validate` and
  `npm run evals` on the first try — generates skills/{name}/SKILL.md (with the
  mandatory "Do NOT trigger for:" clause and a Process section citing guide step
  ranges) plus skills/{name}/{name}-guide.md (sequentially numbered steps), then
  appends paired eval scenarios.
  Triggers when the maintainer asks to "add a new skill", "scaffold a skill", or
  "create a brooks-lint mode".
  Do NOT trigger for: editing an existing skill's content, adding a single eval to
  an existing skill, or authoring skills for some other plugin.
disable-model-invocation: true
---

# brooks-lint — New Skill Scaffold

Skill name comes from `$ARGUMENTS` (kebab-case, e.g. `brooks-security`). If empty,
ask for the name and a one-line purpose first.

Follow [Adding a New Skill](../../../docs/maintainer-reference.md#adding-a-new-skill).
Mirror the Setup, Process and Mode structure of `skills/brooks-review/SKILL.md`.
Keep shared dependencies explicit. Use the checkout for tests. Leave installed
copies untouched. Short forms come from the session-start hook. Report changed
files, checks and any unverified client behavior.
