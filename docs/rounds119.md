# Rechecking missed evidence across rounds

This retrospective replay uses the [same 18 reports](gate118-results.md).
The additional Go substitutions were selected after seeing the reports.
No new blind or independent recall measurement is claimed.

Five reviewed substitutions compiled and survived TestInt26_6Mul. Three
produced the same changes on 16 of 225 pairs. Another changed 34 outputs
and masking an operand changed 58. The latter has its own behavior duty.
All historical tuples are checked again in the expanded scope. Canonical
decimal line strings can match integer lines. A bare numeric pair alone
cannot verify a finding. Caught edits remain visible.

| Go arm | Original raw scores | Experimental direct scores | Verified classes per round | Rechecked union per round |
| --- | --- | --- | --- | --- |
| Control | 90, 89, 90 | 95, 94, 95 | 3, 2, 1 | 3, 4, 4 |
| Checklist | 90, 85, 84 | 95, 90, 94 | 3, 4, 2 | 3, 4, 4 |

The checklist direct spread is five points. The cumulative series is
95, 90, 89, a six-point spread. Two intercepted examples in the last
round also prevent acceptance. No official scoring changes follow.

Run `node scripts/rounds119.mjs` to inspect the follow-up queue. Append
the original checkout parent to regenerate Go observations. For each
missing direct class, the queue supplies a verified representative from
the same scope, which may differ from the original spelling. A stale or
missing representative has no executable example. No queue item receives
direct recall credit. Python and TypeScript still have pending claims.
