---
name: brooks-health
description: >
  Combined codebase health dashboard that scores a project across all four quality
  dimensions — PR quality, architecture, tech debt, and test quality — in a single
  pass, drawing on fourteen classic engineering books.
  Triggers when: user wants an overall quality assessment, asks "how healthy is this
  codebase?", "run all the checks", "I need a health score before the release", or
  wants to onboard a new team with a quality overview.
  Do NOT trigger for: codebase tours alone (use brooks-audit), server health checks, HTTP health endpoints, Kubernetes
  liveness/readiness probes, database health, or application uptime. Also do not
  trigger when the user specifically requests only one dimension — use the
  corresponding focused skill instead (brooks-review / brooks-audit /
  brooks-debt / brooks-test).
metadata:
  opencode/slash: "true"
---

# Brooks-Lint — Health Dashboard

## Setup

For an explicitly adjudicated, capped ledger requested as a dashboard, skip
source discovery. Read health-guide.md from Step 2 and the matching ledger
sections. Apply supplied configuration and preserve adjudication. State that
no source scan occurred. Otherwise follow Step 1.

For source scans batch the checklist and guide below with root `.brooks-lint.yaml` and numbered
sources. Apply config first. Reuse reads and expand only for missing evidence.
From this skill directory use the equivalent of
`cat ../_shared/reading-plan.md health-guide.md ../_shared/finding-identity.md`.

## Process

**Scope:** for source scans, if the user did not specify a project or directory, apply Auto Scope Detection
(`../_shared/common.md`) first.

1. For source requests scan four dimensions and compare uncapped causes when a baseline is supplied (Step 1 of the guide)
2. Complete one score ledger and finalize the score-free draft with the bundled scoring tool when execution is permitted (Step 2 of the guide)
3. Verify the final artifact against that same ledger and output it unchanged (Step 3 of the guide)

**Mode line in report:** `Health Dashboard`
