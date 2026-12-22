---
name: brooks-harness
description: >
  Maintain this brooks-lint checkout when asked to change its skills, shared
  framework, evals, developer tooling or release configuration, or to prepare
  or publish a brooks-lint release.
  Do NOT trigger for: running a shipped skill on code, explaining the project,
  generic follow-ups without a maintenance task, or maintaining another plugin.
metadata:
  opencode/slash: "true"
---

# Maintaining brooks-lint

## Setup

Read the active checkout's AGENTS.md and inspect the branch, diff and worktree.
Preserve unrelated changes. Use the current session for routine work. Keep
temporary evidence under a unique ignored _workspace/ directory when needed.
Reuse a previous run only after checking its inputs and revision.
For PRs fetch origin, inspect open PRs and worktrees and start each independent
change from current origin/main. Keep the daily checkout on main. Use one
short-lived branch per PR in a separate worktree with its own upstream.
Prefer codex/ names when available. If codex exists use codex- instead.

## Process

1. Trace the requested change to its source and consumers. Reproduce the failure
   or identify the expected behavior and a counterexample before editing.
2. Edit the source directly. For a new skill follow AGENTS.md “Adding a New Skill”.
   For changed diagnosis rules add positive and false-positive coverage.
   For research transfers compare the original evidence with current guides.
   Trace short and composed reads, line ranges, output gates and scoring owners.
   Pair each new rule with a protected case and identify missing evidence.
   Include an unknown and a counterexample. Check the same fact across
   focused and combined paths for consistent attribution, score ownership
   and edit permissions. Keep answer keys and fixture-specific hints offline.
   Run `node scripts/guide-index.mjs --write` after moving indexed sections.
   Review per-route byte deltas including mandatory secondary reads.
   For tooling add a regression test that fails on the old behavior.
3. Review changed descriptions against the local catalog, including verification
   and maintenance. Try near misses as well as intended requests. For risky
   cross-file changes or ambiguous routing, use an independent consistency-qa
   or trigger-boundary-auditor review when delegation is permitted and available.
   Otherwise perform those checks locally. Keep the reviewer independent of edits.
4. Run npm run check on the final tree. Investigate failures, fix their cause
   and rerun. Report skipped checks. Live model experiments require explicit
   scope and separate evidence. Never substitute a model verdict for a failed gate.
5. Follow AGENTS.md “Mandatory Commit and Push” for task-owned changes.
   For an explicitly requested release follow “Release Process” in full.
   A publication hold permits no tagging or publishing. Report the revision,
   checks, unresolved risks and remote status. For authorized merges verify CI
   on the exact PR head, merge that revision and fast-forward clean main.
   Retire task worktrees only after preserving ignored evidence. With cleanup
   authorization back up refs, verify merged heads (including squash PRs),
   recheck remote tips and exclude active, protected or uncertain branches.
