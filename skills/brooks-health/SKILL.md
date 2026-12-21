---
name: brooks-health
description: >
  Combined codebase health dashboard that scores a project across all four quality
  dimensions — PR quality, architecture, tech debt, and test quality — in a single
  pass, drawing on fourteen classic engineering books.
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

Batch the [checklist](../_shared/reading-plan.md), guide, available root
`.brooks-lint.yaml` and numbered target evidence in one read where possible.
From this skill directory use the equivalent of
`cat ../_shared/reading-plan.md health-guide.md ../_shared/finding-identity.md`.
Use the checklist for discovery and standard reporting. Batch candidate
exceptions and sources next. Skip directory listings, heading searches and
rereads when paths and content are known. Retrieve any missing evidence.

## Process

**Scope:** if the user did not specify a project or directory, apply Auto Scope Detection
(`../_shared/common.md`) first.

1. Scan four dimensions and compare uncapped causes when a baseline is supplied (Step 1 of the guide)
2. Complete one score ledger and finalize the score-free draft with the bundled scoring tool when execution is permitted (Step 2 of the guide)
3. Verify the final artifact against that same ledger and output it unchanged (Step 3 of the guide)

**Mode line in report:** `Health Dashboard`
