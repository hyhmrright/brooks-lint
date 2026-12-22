# Choosing a behavioral witness

For stream reads, timed budgets or shared work use [runtime.md](runtime.md).
Trace the actual entry point through casts, defaults, guards and dispatch to the
promised effect. Helper probes prove only reachable paths. Label predictions.

- Straddle thresholds after rounding and conversion. Substitute real inputs
  forward at actual precision. Unreachable equality refutes strictness changes.
- Isolate a term with other OR terms false or AND terms true. Respect correlations
  and short circuits. Toggle caller gates on identical inputs. Distinguish a
  skipped call from masked output with a visible write, panic or callback.
- Seed unrelated state. Repeat success then reject. Check returns, retained state and aliases.
  Contrast omitted, default and nondefault values across a transition on the
  same instance. Verify required retention or reset on next use.
- Fail first, after a successful prefix and last. Compare state, progress and
  error to promised atomicity. An error implies no automatic rollback.
- Check binding, type and build constraints. A compile failure proves no escape.
  Compare both outputs on the same legal input. Replay against every
  relevant assertion including sibling assertions, helpers and shared expected values.
  One detector refutes that escape. Check other edits independently. If two
  fail at a boundary, look for a distinguishing interior value.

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
