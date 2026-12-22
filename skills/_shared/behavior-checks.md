# Choosing a behavioral witness

For stream reads, timed budgets or shared work use [runtime.md](runtime.md).
Trace the actual entry point through casts, defaults, guards and dispatch to the
promised effect. Prove input reach or a validation duty before reporting.
Keep uncertain cases conditional. Helper probes alone cannot establish reach. Label predictions.

- Straddle cutoffs after conversion and rounding. Substitute forward at real
  precision. Rule out unreachable equality.
- Isolate terms with other ORs false or ANDs true. Respect correlations and
  short circuits. Toggle caller gates. Distinguish skipped calls from masked
  outputs through observable effects.
- Seed state, repeat success then reject. Contrast omitted, default and
  custom settings. Check retained state, aliases and next use on the same instance.
- Fail first, after a successful prefix and last. Compare progress, state
  and error to promised atomicity. Never assume rollback.
- Check binding, type and build constraints. A compile failure proves no escape.
  Compare the same legal input across versions. Replay every relevant assertion,
  sibling assertions, helpers and shared expectation. One detector vetoes only that
  edit. Try an interior value to distinguish boundary failures.

## Retries and overlapping work

For retries trace commit, lost reply and redelivery under the same key.
Check uniqueness scope, expiry, transaction and durable effect count against
a distinct request. For overlapping A then B, complete B first. Check publication,
cleanup and error guards. Rule out serialization, cancellation and version
checks. Require a feasible harmful schedule and a promised ordering.

- **Test oracle.** Use controlled completions or a failure at the specified
  boundary. Follow the assertion through the awaited result or returned
  promise. Check the final state and effect count after both operations
  settle. An independent teardown or framework hook may already surface
  failure. Sleeps and isolated call counts cannot establish ordering.
