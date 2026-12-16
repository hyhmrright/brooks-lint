---
name: brooks-review
description: >
  PR code review that surfaces decay risks, design smells, and maintainability
  issues with concrete Symptom → Source → Consequence → Remedy findings, drawing
  on twelve classic engineering books.
  Triggers when: user asks to review code, check a PR, shares a diff or pastes
  code asking "does this look right?" / "any issues here?" / "ready to merge?",
  or asks for feedback on a function, class, or file.
  Also triggers when user mentions: code smells / refactoring / clean architecture /
  DDD / SOLID principles / Hyrum's Law / deep modules / tactical programming /
  conceptual integrity / Brooks's Law / Mythical Man-Month / second system effect.
  Do NOT trigger for: questions about how to write code from scratch, language syntax
  questions, or framework/tool questions where no existing code is shared.
metadata:
  opencode/slash: "true"
---

# Brooks-Lint — PR Review

## Setup

Batch one read where possible — `../_shared/common.md`, `../_shared/decay-risks.md`,
`pr-review-guide.md`, project `.brooks-lint.yaml` if present and known target files.
Apply config first. Reuse supplied text and prior reads. Fetch only missing evidence.
For Step 7, consult `../_shared/test-decay-risks.md` for candidate T findings.

## Process

Use Auto Scope Detection in `common.md` for unspecified scope.

1. Establish the contract, trace relevant behavior or maintenance consequences, and scan applicable risks (Steps 1–6b of the guide)
2. Run the Quick Test Check (Step 7 of the guide) — skip for docs-only or non-production changes
3. Apply the Iron Law to each supported finding. Keep unresolved obligations unscored.
4. Use the Report Template from `common.md`. Retain the decisive input or change, its consequence and a check for the remedy.

**Mode line in report:** `PR Review`
