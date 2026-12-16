---
name: brooks-debt
description: >
  Tech debt assessment that identifies, classifies, and prioritizes maintainability
  problems — helping teams build a refactoring roadmap — drawing on twelve classic
  engineering books.
  Triggers when: user asks about tech debt, refactoring priorities, what to clean up
  first, or asks "why is this so hard to change?", "what should we fix first?", or
  "how do I justify refactoring to management?".
  Do NOT trigger for: server health checks, HTTP /health endpoints, Kubernetes probes,
  database health, or application uptime — "health" in those contexts is infrastructure,
  not code quality. Also not for single-function refactoring questions.
metadata:
  opencode/slash: "true"
---

# Brooks-Lint — Tech Debt Assessment

## Setup

Batch one read where possible — `../_shared/common.md`, `../_shared/decay-risks.md`,
`debt-guide.md`, project `.brooks-lint.yaml` if present and known target files.
Apply config first. Reuse supplied text and prior reads. Fetch only missing evidence.

## Process

Use Auto Scope Detection in `common.md` for unspecified scope.

1. Scan the selected scope for all six decay risks and list supported findings before scoring (Step 1 of the guide)
2. Apply the Pain × Spread priority formula and classify debt intent (Steps 2–3 of the guide)
3. Group findings by decay risk and reconcile group counts with individual findings (Step 4 of the guide)
4. Use the Report Template from `common.md` and append the Debt Summary Table. Keep repair priority separate from finding severity.

**Mode line in report:** `Tech Debt Assessment`
