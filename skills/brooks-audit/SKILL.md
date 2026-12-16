---
name: brooks-audit
description: >
  Architecture audit that maps module dependencies, checks layering integrity, and
  flags structural decay across a codebase, drawing on twelve classic engineering books.
  Triggers when: user asks to audit architecture, review folder/module structure,
  check for circular imports, understand how the codebase is organized, or asks
  "does this follow clean architecture?" or "why does everything depend on everything?".
  Also triggers for onboarding requests: "explain this codebase to a new developer"
  or "give me a codebase tour" (use onboarding mode).
  Do NOT trigger for: PR-level code review (use brooks-review) or line-level refactoring
  questions — this skill analyzes structural/module-level concerns, not individual functions.
metadata:
  opencode/slash: "true"
---

# Brooks-Lint — Architecture Audit

## Setup

Choose one route. Batch the selected files with `../_shared/common.md`, project
`.brooks-lint.yaml` if present and known targets. Apply config first. Reuse prior reads.

- Tour — `onboarding-guide.md` Steps 1–6 and `architecture-guide.md` Steps 0–1 only.
  Return the Codebase Tour without scoring or findings and stop.
- Audit — `../_shared/decay-risks.md` and `architecture-guide.md`. Follow Process.

## Process

Use Auto Scope Detection in `common.md` for unspecified scope.

1. Gather codebase context and draw the module dependency graph as Mermaid (Steps 0–1 of the guide)
2. Trace dependency and domain boundaries, then check the remaining risks (Steps 2–4 of the guide)
3. Run the Testability Seam Assessment (Step 5 of the guide)
4. Run the Conway's Law check (Step 6 of the guide)
5. Trace runtime callers and lifecycle constraints, then verify a proposed first refactoring step when one is in scope (Step 7 of the guide)
6. Assign node colors after all findings, then output using the Report Template from common.md — Mermaid graph FIRST, then Findings

**Mode line in report:** `Architecture Audit`
