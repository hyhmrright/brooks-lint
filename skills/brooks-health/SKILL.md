---
name: brooks-health
description: >
  Combined codebase health dashboard that scores a project across all four quality
  dimensions — PR quality, architecture, tech debt, and test quality — in a single
  pass, drawing on twelve classic engineering books.
  Triggers when: user wants an overall quality assessment, asks "how healthy is this
  codebase?", "run all the checks", "I need a health score before the release", or
  wants to onboard a new team with a quality overview.
  Do NOT trigger for: server health checks, HTTP health endpoints, Kubernetes
  liveness/readiness probes, database health, or application uptime. Also do not
  trigger when the user specifically requests only one dimension — use the
  corresponding focused skill instead (brooks-review / brooks-audit /
  brooks-debt / brooks-test).
metadata:
  opencode/slash: "true"
---

# Brooks-Lint — Health Dashboard

## Setup

Batch one read where possible — `../_shared/common.md`, `../_shared/decay-risks.md`,
`health-guide.md`, `../_shared/test-decay-risks.md` and project `.brooks-lint.yaml` if present.
Apply config first. Reuse supplied text and prior reads. Fetch only missing evidence.

## Process

Use Auto Scope Detection in `common.md` for unspecified scope.

1. Run abbreviated scans across all four dimensions. Record evidence for each status, including clean scans (Step 1 of the guide)
2. Complete one ledger. Use the scoring tool when available and permitted. Follow the guide's distinct rules for text-only work, tool failure and missing evidence (Step 2 of the guide)
3. Reconcile findings and scores with the same ledger. On the tool path, verify the final artifact and output it unchanged (Step 3 of the guide)

**Mode line in report:** `Health Dashboard`
