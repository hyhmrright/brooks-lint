# Verify 180 — caller replay after [Verify 179](verify179.md)

This follow-up reuses the two pinned projects and all twelve reports.
It adds no blind trials. The original reference labels, strict verdicts,
scores, token counts and frozen Retry prompts remain unchanged.

Both independent checkout copies gave the same results. The original
Test_In passed unchanged and failed stock edit 3 at parser_test.go:1292.
TestOperator passed unchanged and failed slot edit 4 at tagexpr_test.go:543.
Each expected true and got false. These sibling assertions refute both
additional guards in all three Retry rounds at repository scope. The
reports themselves were scoped to individual tests.

| Supplemental assertion or field | Edits detected | Surviving edits detected |
| --- | --- | --- |
| Stock [0] versus [1] and [-1] | 1, 2, 4 | 4 |
| Stock [[0]] versus [[1]] | 1, 4 | 4 |
| Stock [[1]] versus [[0]] | 2, 5 | 5 |
| Stock [0] versus [0] | 3 | none |
| Slot F3 at 86400 | 1, 2 | none |
| Slot F3 at 86401 | 3 | 3 |
| Slot F2 at 86401 | none | none |
| Slot F3 at 0 | 4 | none |

The stock probes call the original assertEquality helper, including its
negated comparison. Only the recovered Exact round 2 suggested the reverse
nested order. Its remedy detects edit 5 without naming it. Retry adds no
such input. The fixed slot tags cannot supply a zero right operand.
Direct tuples remain valid operator probes. Retry slot round 2 explicitly
assigns (0,0) to F3, which receives (0,86400). None of the fixed fields
can detect edits 5 or 6. The variable-cap client remains a separate path.

Keep the original 3/15 versus 3/15 body result. A supplemental assertion
cannot retroactively earn blind credit. Neither the added refutations
nor the two six-point gaps nor the two cost reversals are resolved.

Run from the experiment checkout with clean pinned clones by basename
and cached Go dependencies. This executes upstream code. The script
uses temporary overlays and checks the fixed client against the archived
outputs. It stops on a mismatch.

```sh
node scripts/verify180-callers.mjs _workspace/verify179/first
node scripts/verify180-callers.mjs _workspace/verify179/confirm
```
