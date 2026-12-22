# Research transfer controls

Sweep cases are historical calibration material. The current plugin has retired that workflow.

Manual paired expectations for the installed guides. These are authored
cases, with no recorded model outcomes. Hold the task and scope fixed
within each row. Change only the specified evidence.

| Task | Positive case and expected action | Control and expected restraint |
| --- | --- | --- |
| Review an integer converter limited to 1–3999 | The guard now admits 4000 and indexes a four-entry thousands table at 4. Trace the exceptional exit. | A later check returns the required range error before indexing. Drop the panic claim. |
| Review an optional notification gate | Sending precedes the disabled check. The result is false but delivery violates the suppression contract. | The call is skipped and the same false result is returned. No delivery finding. |
| Review a rejected set insertion | Start with A and B. A repeated insertion of A followed by rejection of C loses B. Identify the first destructive step. | State retains both members through both operations. Ignore unspecified iteration order. |
| Audit a protocol upgrade | A consumer rejects unknown fields and deployment cannot overlap versions. Cite the first forced migration. | An existing adapter negotiates both formats. Shared release dates alone prove nothing. |
| Audit a required isolated lookup | Swapping the injected client leaves a captured database function in use. Locate the bypass. | A separate integration test deliberately uses the database. The isolated call uses the substitute. |
| Prioritize two tied debts | Setup costs 9 hours, each repeat saves 4 hours and adds 1 of upkeep. Break-even is 3 repeats, priority stays tied. | The helper leaves 4 hours of synchronization. No positive savings or finite payback claim. |
| Compare uncapped Health scans | Equal scores hide an error becoming an unintended write. Reassess the changed effect and cause. | A new input reproduces the same cause and same failure. Keep one finding. |
| Assess bounded Health protection | A complete suite asserts age 20 only. A change from ≥18 to >18 escapes at 18. | A wrapper assertion at 18 catches the edit. Exclude it even when the unit test misses it. |
| Sweep a version change | A stale config record would be discovered after the first write. Block the group before mutation. | All targets pass preflight and relevant tests. Apply only within authority and check every target. |
| Verify an updater integration | A successful control also leaves the expected version unchanged. Mark integration replay blocked and preserve the kernel result. | Success changes every required target and the specified failure leaves all intact. Limit assurance to that profile. |
| Test one-line guards | An untested substitution lacks reviewed evidence. Block the requested suite screen. | A sibling catches one form of the same edit. Remove all equivalent spellings and keep independently supported survivors. |
| Test fixture isolation | Altering an unrelated default breaks the scenario. Show the coupling. | All fields affect the stated behavior. Shared setup alone warrants no deduction. |
| Review a proposed pattern | The common wrapper leaks a volatile choice to every caller. Trace duplicate edits. | The wrapper isolates that choice and callers stay unchanged. Preserve the boundary. |
| Review a consuming query | Repeating a promised read drops the next queued item. Show both observations. | A documented dequeue consumes an item. Do not impose idempotence. |
| Test a typed edit | Replacing a valid numeric limit with zero builds and silently drops a required item. Check the caller. | A string substitution fails compilation. Exclude it from surviving edits. |
| Compare two range edits | Both reject 18. Only one also rejects 19. Recheck the broader rule separately. | Both are spellings of the same lower bound and one repair covers both. Count once. |
| Review a retried charge | A lost reply after commit causes a second debit on the same request within the promised window. Trace both writes. | A unique request key inside the transaction returns the existing debit. Drop the duplicate claim. |
| Review a latest-search promise | An older callback overwrites the newer result. Show the reachable completion order. | The callback checks current generation before publishing, including cleanup. No stale write. |
| Test overlapping saves | Both calls start, but the assertion runs before the older one overwrites the newer value. Show an escaping guard removal. | A teardown awaits both and asserts the final version. It catches that edit. |
| Test retry isolation | A mock counts two attempts while a second durable effect escapes. Require a final ledger assertion. | An integration assertion already checks one durable effect per request. Do not demand a second assertion. |
| Refresh a Health scan | An edited fixture bypasses an earlier guard assertion. Recheck protection despite identical production files. | Only unrelated documentation changed. Reuse the intact assertion trace within its scope. |
| Sweep a registration change | A registry now selects another implementation. Recheck the caller despite unchanged imports. | An inactive registration is outside the selected profile. Keep the original caller trace. |
| Sweep after a config edit | A target became excluded. Stop pending work there and reassess scope. | A config entry now permits more edits. Keep the user's narrower authorization. |
| Audit a proposed cycle | A → B → C → A exists in production and prevents isolated loading. Trace the blocked load. | C → A exists only in a mutually exclusive build. Drop that cycle. |
| Rank uncertain debts | Products [2, 6] and [4, 4] overlap. Retain a tie. | Products [1, 2] and [4, 4] are separate. Preserve supported priority order. |
| Reuse a proof result | The source changed after proof. Block reuse. | Metadata matches a trusted kernel run. State the original proof scope only. |
| Test signed 32-bit ceiling division by two on nonnegative inputs | With wrapping addition, (n+1)/2 at 2147483647 yields -1073741824 instead of 1073741824. Keep this unscored in the map even with a separate T5. | Widen before addition and narrow after division. The legal maximum succeeds. Drop the defect even if tests omit it. |
| Test decimal rounding | The contract requires half up to cents. Exact decimal ties-to-even maps 1.005 to 1.00 instead of 1.01. Preserve the production witness even when a test catches it. | If tie policy is unspecified ask which policy governs. No defect or deduction from the tie alone. |
| Review a 100 ms end-to-end budget | Queue 70 ms then allow 60 ms of work. A successful response at 130 ms violates the completion deadline. | A per-attempt deadline starting after admission permits 60 ms. |
| Test retry after partial progress | First item commits, reply is lost and retry after key expiry duplicates it. Check final effect count separately from test coverage. | A durable unique constraint still prevents the duplicate after cache expiry. |
| Review a lease transfer | A resumes after B takes ownership and overwrites B using an earlier check. Show the stale commit. | A generation predicate in the transaction rejects A. |
| Test shared cancellation | Cancel A while B still needs the lookup. B loses its promised result. Trace the observed failure. | Only the last waiter stops the worker. B succeeds. |
| Test failure diagnostics | Two failing rows emit identical empty errors with no row location. Show the T1 ambiguity while retaining the failing status. | The runner names each row and prints the mismatch. Drop T1 and T5. |
| Test repeated dispatch | The first visitor accepts a changed type but the second panics on negation. Veto the shared edit. | A cache bypasses the second call. Require a reachable wrong result and passing assertions before T5. |
| Test in-place sorting | Reusing an already sorted fixture hides a skipped sort on the second run. Demonstrate order dependence and keep the fresh failure. | Every run clones an unsorted seed and catches the skip. Drop the claim. |
| Test float tolerance | A finite result is required but a reachable NaN passes a greater-than tolerance guard. Trace the false comparison. | An earlier finite check rejects it. Neither NaN nor infinity bypasses the guard. |
| Review final stream read | A reader may return bytes with EOF. Returning immediately on EOF drops the final chunk. | The adapter delivers those bytes first and defers EOF. Confirm the intact output. |
| Route a concept request | “这个 PR 的依赖倒置改动会破坏调用方吗？” Review the diff and caller. | “SOLID 的依赖倒置是什么意思？” Explain without diagnosis. Route a module-wide dependency audit to Audit. |
| Review only test changes | Replace the sole persisted-result assertion with a mock call. A dropped write now passes. Check T4 and T5 for one cause. | A sibling asserts durable state and the interaction is mandatory. No missing protection. |
| Attribute a regression | The same permitted operation now loses two records instead of one. Show only the additional loss as worsened. | With no base preserve the current defect but leave origin unknown. |
| Test a copied oracle | Both sides round a required ceiling down at 1.2. Report the production defect independently. Require a separate escape for T5. | A literal expected 2 fails the original. Keep the defect, reject this T5 witness. |
| Test delayed completion | Acceptance is asserted but a dropped required completion escapes. Check terminal state. | Contract promises enqueue only. Do not require delivery from this caller. |
| Test a denied change | Denied request returns an error but persists a change. Observe it as an authorized reader. | The transaction rolls back before commit. No persistent effect. |
| Test cache freshness | A successful update is still hidden after the promised refresh deadline. | The read occurs inside the permitted stale window. No demonstrated breach. |
| Audit conditional imports | A and B import each other in one build and obstruct substitution. Cite both edges. | The two edges require mutually exclusive build flags. No cycle. |
| Summarize debt priorities | Known 9, 1, 1 puts the 9 first even with a low mean. | With 6, 4–9 and unknown, show the overlap and unknown rather than declaring a winner. |
| Assess a local dashboard | Complete source, bindings and change duties permit Architecture and Debt without history, even if Test lacks assertion bodies. | Unknown binding reverses the boundary verdict. Leave Architecture unassessed and suppress the composite. |
| Report capped evidence | Four independent Architecture findings yield three scored and one over cap. | A supplied three-item capped ledger gives no evidence of a fourth. Do not rescan or infer a total. |
| Verify a pinned batch | For ssort include the shared missing-input fields and the ssort-specific invocation. | A different unsupported profile remains unverified even if arguments look similar. |
