---
name: brooks-harness
description: >
  Maintenance orchestrator for the brooks-lint plugin itself. Runs a sequential
  subagent pipeline — author → eval → QA → trigger-audit → release — to add or
  edit a skill, refresh the eval suite, keep the four manifests + all README translations + CHANGELOG
  + AGENTS/GEMINI in sync, audit trigger boundaries, and cut releases. Drives the
  five agents in .claude/agents/ (skill-author, eval-curator, consistency-qa,
  trigger-boundary-auditor, release-manager).
  Triggers when the maintainer asks to work ON brooks-lint itself: "add a new skill",
  "edit the brooks-debt guide", "update the eval suite", "fix the trigger
  descriptions", "make this change and validate it", "release brooks-lint", "bump and
  publish", and follow-ups: "re-run", "re-validate", "update that skill", "redo the
  audit", "do the X part again".
  Do NOT trigger for: USING the brooks-lint analysis skills on some target codebase
  (that's brooks-review / brooks-audit / brooks-debt / brooks-test / brooks-health /
  brooks-verify); generic questions about brooks-lint that don't ask to change it; or
  maintenance of a different plugin.
disable-model-invocation: false
---

# brooks-lint — Maintenance Harness (Orchestrator)

This skill orchestrates work **on the brooks-lint repo itself**. It runs a sequential
subagent pipeline: each stage is a dedicated agent defined in `.claude/agents/`. Spawn
each with the `Agent` tool, `subagent_type` set to the agent name, and **always
`model: "opus"`**. Stages depend on each other in order, so this is a pipeline, not a
parallel team.

## Pipeline

```
[orchestrator]
   Phase 0  context check
   Phase 1  classify request → select stages
   Phase 2  run selected stages in order, with a QA loop-back:
            skill-author → eval-curator → consistency-qa ─(FAIL)→ back to author
                                              │ PASS
                                              ▼
                            trigger-boundary-auditor   (only if a description changed)
                                              ▼
                                      release-manager  (only if release requested)
   Phase 3  report + collect feedback
```

## Phase 0 — Context check

Inspect the current branch and diff. Use a unique ignored `_workspace/`
directory for this run. Share that path with each stage. Reuse notes only
after checking their inputs and revision. Preserve earlier evidence.

## Phase 1 — Classify the request

Pick the minimal set of stages. The QA stage is **never skipped** — every change is
gated.

| Request | author | eval | QA | trigger-audit | release |
|---------|:------:|:----:|:--:|:-------------:|:-------:|
| Add a new skill | ✓ (via `new-skill` scaffold) | ✓ | ✓ | ✓ | — |
| Edit skill / guide content | ✓ | if codes changed | ✓ | if `description` changed | — |
| Edit `_shared/` framework | ✓ | if risk defs changed | ✓ | — | — |
| Eval suite only | — | ✓ | ✓ | — | — |
| Fix trigger descriptions | ✓ | — | ✓ | ✓ | — |
| Release | — | — | ✓ | — | ✓ |
| Full: change + release | ✓ | as needed | ✓ | if applicable | ✓ |

## Phase 2 — Run the pipeline

Spawn each selected stage as a subagent in order. Pass each agent (a) the task
contract and (b) the previous stage's summary. Agents write their summaries to
the run directory. Read them between stages.

1. **skill-author** — creates/edits the content. For a brand-new skill it invokes the
   `new-skill` scaffold. Returns the list of files touched + convention-relevant
   choices (new risk codes, new Step numbers, changed `description` trigger phrases).
2. **eval-curator** — if `skill-author` reported new/changed risk codes or modes, adds
   the paired happy-path + false-positive scenarios and runs `npm run evals`.
3. **consistency-qa** *(gate — never skipped)* — runs `npm run check`, then the cross-document sync checks (manifests, all version-bearing text files,
   CHANGELOG, AGENTS/CLAUDE/GEMINI book count, eval count). Writes a PASS/FAIL verdict.
   **On FAIL: loop back to the agent named in the verdict (author or eval-curator),
   fix, then re-run QA. Repeat once; if it still fails, stop and report to the
   maintainer.**
4. **trigger-boundary-auditor** — run **only if a `description` field changed**. It
   read-only audits all shipped skills’ trigger surfaces for false-triggering and
   routing collisions. Surface its findings; if it flags a real collision, loop back to
   skill-author.
5. **release-manager** — run **only if a release was requested**, and **only after QA
   PASS**. Cuts the release via the `release` skill.

## Phase 3 — Report & feedback

Report changed files, checks, skipped work, remaining risks, revision and
push status. Include the release URL only after publication.

## Conventions this harness enforces

- **All `Agent` calls use `model: "opus"`** — harness quality tracks agent reasoning.
- **consistency-qa must be `general-purpose`** (it runs npm scripts); the
  trigger-boundary-auditor is read-only.
- **No slash commands are created** — short forms are auto-installed by the
  session-start hook.
- Check the QA result covers the final tree and inspect the diff before commit.
  Push the current branch. Respect protections and the requested PR workflow.

## Error handling

- A stage that fails once is retried once with its error as input; a second failure
  stops the pipeline and reports to the maintainer (no silent skip).
- QA FAIL never proceeds to release.
- Conflicting data is reported with provenance, not deleted.
- Never bypass protections, skip hooks or force-push.
