---
name: brooks-verify
description: >
  Use Lean 4 for explicit proofs or certified counterexamples covering
  Python integer predicates, stable deduplication, batch writes, Bash/xargs
  failures, Go handles or loop capture, Fibonacci caching, Java date races
  or JavaScript word lists. Explain defects using fourteen classic engineering books.
  Do NOT trigger for: general PR reviews, architecture, debt, test reviews,
  health dashboards, fixes or Lean tutorials.
metadata:
  opencode/slash: "true"
---

# Brooks-Lint — Contract Verification

## Setup

Batch language/version, original source, revision, invocation, duty and
domain with Python 3, trusted Lean 4 on PATH and writable temporary storage. Stop unsupported or ambiguous
requests as unverified. Report missing prerequisites without inventing
an exit. Never adapt source or switch to a similar profile.

Read common.md lines 6–11 from ../_shared and verify-guide.md lines 1–10, 430–455 and the selected row.
For Go handles use `sed -n '1,10p;296,317p;430,455p' verify-guide.md`.
For Batch updates the range is an index only. Read just the matching
[batch.md](batch.md) rows including inherited ranges. Expand on uncertainty.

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

Add lines 456 onward for integration checks.

For exact JSON contracts require `checkRun(result, exit, sourceBytes, contract)`
from `../_shared/checks.mjs` with parsed trusted stdout, observed exit, original
Buffer and parsed contract. Batch this with independent certificate replay. Preserve both exits. If Node is unavailable or prohibited, check
manually and disclose it. Mismatches block reuse. Metadata cannot replace Lean.

## Process

1. Identify the exact source file and its governing contract (Step 1 of the guide).
2. Encode the independent contract and run the bundled checker (Steps 2–3).
3. Report the kernel result, its scope and any reachable witness (Step 4).

**Mode line in report:** `Contract Verification`
