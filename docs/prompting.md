# Using brooks-lint with Codex

Keep standing project rules in `AGENTS.md`, the review procedure in the installed
skill, and the current question in the request. This keeps a one-off constraint
such as “staged files only” from narrowing every future review.

## Project instructions

Run `npx brooks-lint install codex` for a user installation or add `--project`
for the current repository. Start a fresh Codex session. In the brooks-lint
checkout itself, use the existing links under `.agents/skills/`.

An instruction file is optional. If your team wants a default, merge only the
rules you need into your project's existing file. For example, a team that
requires read-only reviews could use this block.

```md
## Code review

Use $brooks-review for PR feedback. Review the requested diff and read nearby
callers when necessary to verify impact. Keep reviews read-only, including
history files. State the actual scope and any missing evidence.
Use the project's test command only when execution is authorized.
```

Codex looks for `AGENTS.override.md` before `AGENTS.md` in each directory.
Project instructions accumulate from the repository root to the working directory.
Closer instructions take precedence. The default combined project limit is 32 KiB.
If a rule seems absent, start a new session from the intended directory, ask
Codex which rules apply, and check overrides, file sizes and the active skill path.
See [OpenAI's AGENTS.md guide](https://developers.openai.com/codex/guides/agents-md/).

## Requests to adapt

Replace the paths with real inputs. Choose one request per task. The first five
examples explicitly forbid writes, including score history.

| Goal | Request |
| --- | --- |
| Check a change | `$brooks-review Review only the staged diff. Read callers to check impact. Cite each changed line and the affected behavior. No writes. If nothing is staged, say so and skip scoring.` |
| Trace a dependency | `$brooks-audit Trace checkout from src/api to storage. Show which dependency crosses the domain boundary, if any. Include the module graph. No writes.` |
| Prioritize debt | `$brooks-debt Rank maintenance risks in src/billing by the cost of the next pricing change. Distinguish observed duplication from speculative future work. No writes.` |
| Evaluate tests | `$brooks-test Inspect tests/refunds and the code they exercise. Which wrong refund amount could still pass? Cite the assertion or explain why it catches the error. No writes.` |
| Assess health | `$brooks-health Assess the repository without writing files. Cover all four dimensions. Identify any missing inputs and follow the dashboard's scoring rules.` |
| Apply limited fixes | `$brooks-sweep Assess src/cart and tests/cart. Edit only those paths. Apply safe fixes, ask before risky changes and run the cart tests. Report residual risks and any failed checks.` |

For a longer job, specify the decision the report should support and which tools
may run. Ask for progress when the scope changes or a blocker affects the result.
If a runner requires an exact artifact, keep progress messages outside it.
See [runner contracts](runner-contracts.md) before adapting these examples for CI.

## Check a prompt change

1. Save a real example and a nearby control. For example, compare two functions
   that enforce the same refund limit with two similar functions governed by
   independent policies. Keep the inputs fixed between prompt revisions.
2. Change one instruction at a time. Hold the model, reasoning setting, tools and
   working directory constant. Check the selected skill, scope, evidence, false
   positives and file changes. A score alone cannot verify the result.
3. For repository changes, run the [offline checks](../CONTRIBUTING.md#local-testing).
   For an authorized live comparison, follow [Codex behavioral evaluation](codex-behavior-evals.md).
   That runner isolates skills and excludes project instructions. Test changes to
   `AGENTS.md` separately in fresh project sessions.

These examples apply OpenAI's [GPT-6.3 Astra guidance](https://developers.openai.com/api/docs/guides/latest-model#prompting-best-practices)
and [prompt engineering guidance](https://developers.openai.com/api/docs/guides/prompt-engineering).
They do not require a particular model or establish a measured improvement.
