---
name: brooks-sweep
description: >
  Full-sweep mode: runs a unified analysis across all quality dimensions — code decay,
  architecture, tech debt, and test quality — then applies fixes directly to the
  codebase. Safe changes are auto-applied; risky changes are confirmed before
  execution. Drawing on fourteen classic engineering books.
  Triggers when: user wants to "fix everything", "sweep the codebase", "auto-fix all
  issues", "clean up the whole project", or asks for a single command that both
  diagnoses and remediates quality problems.
  Do NOT trigger for: read-only audits or health reports where the user only wants
  findings without code changes; single-dimension reviews (use the focused skill
  instead: brooks-review / brooks-audit / brooks-debt / brooks-test); server health
  checks, HTTP /health endpoints, Kubernetes probes, database health, or application uptime.
metadata:
  opencode/slash: "true"
---

# Brooks-Lint — Full Sweep & Auto-Fix

## Setup

**Read-only simulation.** For an explicit dry run with no edits, use the
bounded five-pass procedure below instead of loading the native edit loop.
Batch numbered sources, inventory, configuration, the [checklist](../_shared/reading-plan.md)
and `../_shared/finding-identity.md`. Apply configuration first. Keep one snapshot. Record scope,
permissions and the stop decision separately from dashboard completeness.

1. Review all enabled R risks. Show one permitted witness per cause.
   Preflight the whole patch for authority, dependencies, compatibility,
   ambiguity and test protection. Include config and version records.
   Trace a stale later target and a successful update without writing.
   A blocked required file blocks the group.
   An automatic multi-file fix requires relevant passing tests under Sweep
   policy. Distinguish this from project requirements or edit permission. Consult
   sweep-guide.md Steps 0–2 for classification or unresolved constraints.
2. Map tests and inspect T risks. Missing excerpts cannot prove missing tests.
   Show the concrete regression that escapes. Trace debt through owners and
   change cost, leaving unknown factors unknown. Draw the dependency graph
   and check boundaries. Expand the corresponding focused guides for candidates
   needing further analysis. Merge shared causes once. No writes or rescans
   of hypothetical edits. State the proposed patch or blocker, zero applied
   changes and residuals. Preserve the requested output contract.
3. For the final dashboard batch `../brooks-health/score-ledger.md` and
   the authorization and output sections of sweep-guide.md
   (`sed -n '1,52p;284,$p' sweep-guide.md`, reuse earlier reads). Use health-guide.md for assessment
   or cap questions. Skip PR only without a diff. Explain assessed empty
   dimensions and missing evidence. For permitted in-memory checks use
   `finalizeDashboard(ledger, draft)` then `verifyDashboard(ledger, report)`
   from `../brooks-health/scripts/score-dashboard.mjs` together. Place
   `<!-- BROOKS_HEALTH_SCORE -->` once in the score-free draft. Deliver the
   verified report unchanged. Omit scores if required verification is blocked.

**Native sweep.** Batch the [checklist](../_shared/reading-plan.md), guide, available root
`.brooks-lint.yaml` and numbered target evidence in one read where possible.
From this skill directory use the equivalent of
`cat ../_shared/reading-plan.md sweep-guide.md ../_shared/finding-identity.md`.
Use the checklist for discovery and standard reporting. Batch candidate
exceptions and sources next. Skip directory listings, heading searches and
rereads when paths and content are known. Retrieve any missing evidence.

Read each focused guide at its pass. Use the standard Test selection
in ../brooks-test/SKILL.md lines 101–113 including applicable additions.
For Audit use `1,103p;239,$p` unless considering refactoring. Expand on
uncertainty or shifted headings. Load behavior-checks.md once for disputed
behavior. Reuse the following guides across rounds: `../brooks-review/pr-review-guide.md`,
   `../brooks-test/test-guide.md`, `../brooks-debt/debt-guide.md`,
   `../brooks-audit/architecture-guide.md`, then `../brooks-health/health-guide.md`

## Process

**Scope:** if the user did not specify a project or directory, apply Auto Scope Detection
(`../_shared/common.md`) first.

1. For simulation finish in Setup without writes. Otherwise confirm scope and existing edit authorization; obtain approval only if missing (Step 0 of the guide)
2. Enumerate scope and initialize pipeline state (Step 1 of the guide)
3. Run the four dimensions in sequence — review, test, debt, audit — each scanning, classifying, fixing, and verifying (Steps 2–5 of the guide)
4. Iterate over modified files and their consumers until clean, blocked, stalled or capped (Step 6 of the guide)
5. Aggregate residuals, run the health dashboard from the final snapshot, and output the Full Sweep Report (Steps 7–8 of the guide)

**Mode line in report:** `Full Sweep`
