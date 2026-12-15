# Go second-pass replication

The [protocol](go121-protocol.md) and prompt were staged before collection
(tree `7cc3c13f34d5d62cbb64334cde326aae09b0d39d`). All 18 fresh Codex
reports were checked against isolated traces. A disconnected third stats
control was retried with the same prompt. These are familiar projects.

| Case | Control recomputed scores | Second pass recomputed scores | Pending findings, control / second pass | Stable classes in both arms |
| --- | --- | --- | --- | --- |
| stats | 80, 79, 84 | 84, 74, 79 | 6 / 9 | 3 |
| now | 80, 79, 80 | 80, 80, 89 | 8 / 8 | 2 |
| image | 85, 84, 85 | 90, 90, 80 | 2 / 2 | 2 |

No case passed. The second stats report in the experimental arm stated
79 but its findings total 74. The first two experimental now reports
scored 80 with different diagnosis identities. One control image edit
was caught by the scoped test. Unresolved edits cannot establish a
false-positive rate. Every ordering has an unsettled cumulative spread
in both arms on all projects.

Both arms rediscovered the same verified subset in each round on each
project. A supplemental comparison added after collection finds that two
of the four previously verified image checklist classes never returned
in the candidate union. Within-run stability alone misses this regression.
Do not promote this prompt or change scoring.

Run `node scripts/go121.mjs` offline or append the private trace parent
to check raw sessions. The replay never executes proposed model edits.
