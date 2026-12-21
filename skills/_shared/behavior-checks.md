# Choosing a behavioral witness

Use the applicable checks for the disputed obligation. Stop once the cause
and its observable consequence are distinguished. Keep the decisive trace
in the finding and label predictions separately from executed results.

- **Threshold.** Try the nearest permitted values below, at and above the
  cutoff after casts, rounding and unit conversion. Work back to real inputs
  and substitute forward in the implementation's precision. If equality is
  impossible, a strictness edit alone cannot change the result.
- **Compound condition.** Hold the other terms at values that let the changed
  term decide the result (false for OR, true for AND). Respect short circuits
  and correlated inputs. Follow the selected arm through the final return or
  effect. A different intermediate value can still produce the same result.
- **Gated callers.** Compare original and changed behavior with the gate
  active, then inactive on the same input. Separate a skipped call from a
  masked return. Even when both return false, a write, panic or callback
  can escape. Claim only effects actually reached by that caller.
- **State and defaults.** Seed an unrelated member, repeat an accepted
  operation, then try a rejected one. Inspect both the return and retained
  state after each. Contrast omitted, explicit default and a distinct valid
  override where supported. Check aliases through the original reference.
- **Failure.** If the contract promises atomicity or partial progress, trace
  failure before the first write, after a successful prefix and at the last
  write where applicable. Compare visible state, returned progress and error
  with the promise. Do not infer rollback from an error return or demand
  atomic external I/O without a guarantee.
- **Lifetime.** Configure a nondefault value, perform the transition and use
  the same instance through its next public operation. Contrast retention
  with a required reset. A fresh instance or a default value can hide loss.

For a proposed regression test, trace the actual entry point through defaults,
guards, conversions and result handling. A direct helper probe demonstrates
only its own contract unless that path is reachable from the claimed caller.
Replay the same isolated edit against sibling assertions, including indirect
checks and helpers shared with the expected result. One catching assertion
refutes that escape even with different input. Check any remaining edits
independently. Missing evidence leaves the wider claim open.

For a proposed substitution, first check binding, type and build constraints.
A compile failure cannot demonstrate a surviving runtime fault. Compare both
outputs on the same legal input. If two changes fail at the boundary, try an
interior value where only one should fail before attributing a common cause.

## Retries and overlapping work

Use only when the contract depends on timing or repeated delivery.

- **Lost acknowledgement.** Trace one logical request through commit, lost
  reply and retry. Count durable effects under the same key. Check actual
  uniqueness scope, expiry and transaction boundaries. A second attempt
  alone proves no duplication. Contrast a distinct legitimate request.
- **Out-of-order completion.** Name two operations on the same resource.
  Start A then B, complete B then A. Check the guard at publication, including
  cleanup and error handlers. Test whether serialization, cancellation or
  version checks rule out that order or its effect. Require latest-wins only
  when promised. A race finding needs a feasible schedule and visible harm.
- **Test oracle.** Use controlled completions or a failure at the specified
  boundary. Follow the assertion through the awaited result or returned
  promise. Check the final state and effect count after both operations
  settle. An independent teardown or framework hook may already surface
  failure. Sleeps and isolated call counts cannot establish ordering.
