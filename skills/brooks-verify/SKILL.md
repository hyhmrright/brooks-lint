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

Batch the Iron Law (`../_shared/common.md` lines 6–20) with Steps 1, 3, 4
and the applicable Step 2 contract in `verify-guide.md`. For example,
`sed -n '1,16p;298,319p;432,485p' verify-guide.md` covers Go file handles.
Select all relevant ranges. Read the full guide if the scope or offsets
are unclear. Use its verification result format.

| Contract | Step 2 lines |
| --- | --- |
| Python predicate / stable deduplication | 17–37 / 38–60 |
| Batch updates including pinned tools | 61–288 |
| Bash worker | 289–297 |
| Go handles / loop capture | 298–319 / 320–353 |
| Python cache | 354–380 |
| Java formatter | 381–408 |
| JavaScript word list | 409–431 |

For batch updates select only the matching rows of [batch.md](batch.md)
and include the CI gate at line 486 onward for integration checks.
Check the original source shape, version, invocation, domain
and independent requirement before preparing inputs. Unsupported or ambiguous
cases stay unverified. Never adapt source or substitute a nearby profile.
Check prerequisites once before preparing certificates. Record actual
checker output and exit only when run.

Python 3, a trusted Lean 4 executable on PATH and a writable temporary directory are required to run the checker.

For a checker returning the exact JSON contract, optionally use Node
`checkRun(result, exit, sourceBytes, contract)` from `../_shared/checks.mjs`
on trusted checker stdout, observed exit, original Buffer and parsed input.
Any mismatch blocks reuse. A consistent record only checks metadata and
certificate presence. Require the actual kernel run for either verdict.

## Process

1. Identify the exact source file and its governing contract (Step 1 of the guide).
2. Encode the independent contract and run the bundled checker (Steps 2–3).
3. Report the kernel result, its scope and any reachable witness (Step 4).

**Mode line in report:** `Contract Verification`
