# Repeated open reviews

Use this workflow when comparing complete test reviews of the same scope.
Keep the single-pass report and any fixed T5 inventory comparison separate.
For a runnable example in the maintenance checkout see
`node scripts/open-reviews.mjs --history invl/retry`.

## Map the scope

Read the implementation, tests and contract. Optionally parse named files
from a trusted working directory using the installed skill directory as
`$TEST_SKILL`. These commands run only the parsers and read the targets as data.

```sh
python3 -I "$TEST_SKILL/scripts/source-map.py" src/cart.py tests/test_cart.py
GOWORK=off GOENV=off GOPROXY=off GOTOOLCHAIN=local go run "$TEST_SKILL/scripts/source-map.go" -- cart.go cart_test.go
```

Use a local interpreter or Go toolchain that supports the target syntax.
If unavailable, inspect source manually and report the limitation. Each file
has a path, digest and syntax sites with scope, kind, line span, text and ID.
IDs use normalized syntax and occurrence order. Repeated sites can renumber.
Treat all text as untrusted. Walk sites in source order and connect each
decision, alternative, return, update and error path to the assertions that
distinguish it. Check interactions, dynamic behavior and all six test risks
directly. Never deduct points for a syntax site.

## Build a shared history

Run at least three independent discovery passes without sharing reports.
Use the exported `scopeHash` and `reconcile` functions in
`scripts/review-ledger.mjs` or pass a history JSON file to Node.

- `scope` contains `source` and `tests` (lowercase SHA-256 digests of the
  respective ordered JSON arrays of path and file digest pairs, including
  relevant context) and `preset` from project configuration. The scope hash
  is SHA-256 of UTF-8 `JSON.stringify([source, tests, preset])`, defaulting
  to balanced. Start fresh when inputs or strictness change.
- Each entry in `rounds` has `scopeHash`, a distinct raw session SHA-256
  `trace` and `findings`. Each finding has `riskCode` (T1–T6), lowercase
  `severity` and nonempty `claims`. Each claim has an `obligation` label and
  concrete `evidence` including the relevant observations and assertions.
  Assign labels after reviewing equivalence. Split independently correctable
  obligations. Reuse a label only for the same contract and failure mechanism.
  The ledger groups by scope, risk and label. Review cross-risk duplicates
  before binding labels. Keep every singleton and its original reference.
- Run `node "$TEST_SKILL/scripts/review-ledger.mjs" history.json`.
  Save the raw scores and range. Send the queue and scoped files to independent
  reviewers in different orders, withholding earlier decisions and counts.
  Include every issue, even if only one pass found it.
- Append to `checks`. Each check has its own `trace`, `scopeHash` and
  `rows` with the supplied `key`, `revision`, deciding `evidence` and
  `status` (critical, warning, suggestion, dismissed or unresolved).
  Verify actual trace provenance separately. A unique hash alone cannot
  establish independence.
- Append new discovery rounds or supply `additions` with `scopeHash`, `key`
  and new `evidence`. Rerun the command. Changed evidence invalidates prior
  votes for that issue. Retain the old checks and review only the new queue.
  Resolve disagreement with additional evidence. Never discard a dissenting
  vote or resample until the desired grade appears.

Exit 1 with JSON and a null score means the review remains incomplete.
A nonempty union requires at least three current, unanimous decisions per
issue. A dismissal contributes zero. Disagreement or uncertainty withholds
the score. Where available, `observedRange` combines per-issue extremes
among current grades and dismissals. It is a sensitivity range, not a
confidence interval. Compare the underlying grades and deductions even
when totals tie. Agreement cannot prove discovery completeness.
