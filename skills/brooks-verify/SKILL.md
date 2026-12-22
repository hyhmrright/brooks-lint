---
name: brooks-verify
description: >
  Verify a supported Python integer predicate, stable deduplication cost,
  validate-before-write batch update, Bash/xargs worker exit propagation,
  Go file handle lifetimes, Go 1.22 loop capture and callback completion,
  Python cross-call Fibonacci cache correctness, Java date formatter concurrency,
  or JavaScript comma-separated word-list acceptance
  against an explicit contract with Lean 4.
  Trigger for requests for formal verification, proof of order or failure
  behavior, or a certified counterexample to a stated obligation.
  Explain confirmed defects using the project's finding convention drawn from
  fourteen classic engineering books.
  Do NOT trigger for: general PR reviews, architecture audits, debt assessments,
  test-suite reviews, health dashboards, automated fixes, or Lean tutorials.
metadata:
  opencode/slash: "true"
---

# Brooks-Lint — Contract Verification

## Setup

Before detailed reads confirm language/version, full original source,
invocation, independent duty and domain. Check Python 3, trusted Lean 4
on PATH and writable temporary storage. Stop unsupported or ambiguous
requests as unverified. Report missing prerequisites without inventing
an exit. Never adapt source or switch to a similar profile.

Read common.md lines 6–20 from ../_shared and verify-guide.md lines 1–10, 430–453 and the selected row.
For Go handles use `sed -n '1,10p;296,317p;430,453p' verify-guide.md`.
Expand on uncertain offsets.

| Contract | Step 2 lines | CHECKER |
| --- | --- | --- |
| Python predicate | 11–35 | lean_review |
| Stable deduplication | 36–58 | lean_review |
| Batch updates | 59–286 | verify_batch |
| Bash worker | 287–295 | verify_worker |
| Go handles | 296–317 | verify_handles |
| Go loop capture | 318–351 | verify_capture |
| Python cache | 352–378 | verify_cache |
| Java formatter | 379–406 | verify_date |
| JavaScript list | 407–429 | verify_list |

For batch updates use matching [batch.md](batch.md) rows within Step 2.
Add lines 454 onward for integration checks.

For exact JSON contracts optionally call `checkRun(result, exit, sourceBytes, contract)`
from `../_shared/checks.mjs` with trusted stdout, observed exit, original Buffer
and parsed contract. Mismatch blocks reuse. Metadata cannot replace Lean.

## Process

1. Identify the exact source file and its governing contract (Step 1 of the guide).
2. Encode the independent contract and run the bundled checker (Steps 2–3).
3. Report the kernel result, its scope and any reachable witness (Step 4).

**Mode line in report:** `Contract Verification`
