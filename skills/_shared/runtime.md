# Stream reads, timed budgets and shared work

For Review and Test, select only the applicable row. Establish the promised
boundary first. Trace a legal event order through the public effect, then try
to rule it out using the strongest guard. If the contract or ordering is
unknown, state what would decide the question and withhold the deduction.

| Obligation | Discriminating check |
| --- | --- |
| Final read | If permitted, deliver the last nonempty chunk with EOF and compare the same bytes with EOF on the next call. Check exact boundary and short reads through the real adapter. Trace bytes consumed and final status. A fixture that always separates EOF cannot exercise a combined return. |
| Deadline or attempt budget | Start at the specified clock origin. Accumulate queue time, nested attempts and backoff. Compare admission versus completion and each batched item's expiry. A fresh per-attempt timeout can be legitimate. |
| Retry after partial progress | Mark the committed prefix and first uncertain outcome. Follow the retry key across layers and past retention expiry. Check whether the same effect can actually commit twice. |
| Lease or breaker ownership | Pause an old holder, renew or reopen under a new generation, then resume the old completion. Check fencing at the actual write, including cleanup. A stale read alone proves no stale effect. |
| Shared work or handoff | Cancel one waiter with another still active. Track permits, queued retries and ownership until acknowledgement, drain or reset. Check the remaining client and the next borrower. Distinguish a logical winner from stopped physical work. |

For Test, control chunking, time or completion order. Show which assertion
would detect the effect, including after teardown. A production witness alone
cannot establish an escaping mutation.
