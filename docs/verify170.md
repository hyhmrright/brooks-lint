# Verify 170 — independent evidence for mixed edits

The [host audit](../scripts/verify170-isolate.mjs) runs after strict delivery.
It checks every submitted edit against the inventoried controls. Across the
bounded domain it records which obligations each edit changes. Multiple
edits for one obligation support one diagnostic label. A mixed edit supplies
no independent charge. For unresolved labels on simple divisibility returns,
try decimal and binary cutoffs, then alternate periods and residues. Keep
a proof only if it survives the controls and changes exactly one label over
the entire domain. Leave other labels pending. Proofs stay in the audit,
outside the submitted report, recall denominator and standard group score.

On the previous Card Validator panel, a cutoff at 100 independently
exposes rejection of a valid sum. For SymPy, `i % 4 != 1` accepts 3.
The wider ISSN audit retains a single mixed edit. A cutoff at 256 rejects
264 and an extra residue accepts 12. These are intermediate values.
A reachable public example and a distinct test obligation still need
review before changing any deduction. A finer partition in the
[tests](../scripts/verify170.test.mjs) exercises the unresolved case.

## Frozen comparison

Before selection, hash the runner, instructions, probes, adjudication,
preflight, isolation and bundled calculators in that order with
`shasum -a 256 scripts/verify{162-run,165-panel,166-probes,168-review,169-preflight,170-isolate}.mjs skills/brooks-test/scripts/*.mjs`.
The resulting manifest SHA-256 was
`dc4849b9c12846da7cad224a213b975cc1984e41bc002041f4c872805f71403f`.
The offline suite caught a collision with Verify 163's arm name.
Renaming only the new selector from `compact` to `compact170` gives
`a8fc1de94a9d5d3d8a27b1b0688ddf3f0b7507d17138a41ca7829874258ffd16`.
Recollection checked all original prompts and left every field except
the arm name unchanged.

The [panel](../scripts/verify170-panel.mjs) pins seven unmodified files
from four repositories. Three share TheAlgorithms as owner. This is a
purposive sample of supported decisions. Complex callers are traced
statically and only the final predicate is mutated.

- Django Localflavor checks the PESEL weighted sum before validating the
  birth date. The birth-date error requires sum 200 to pass the checksum.
  Sum 110 passes, 106 fails and malformed inputs bypass it.
- JavaScript card validation doubles even indices from the left. After
  type, numeric, length and prefix guards, 30 passes and 29, 34, 125 fail.
- TypeScript leap years include Boolean controls beyond 1800–2200.
  Nonthrow assertions alone cannot detect a changed Boolean. Separate
  ordinary leap and non-leap years, century exceptions and restorations.
- Python doctests cover popcounts 0 through 3. Type and sign failures
  bypass the return. The bounded audit includes 64 set bits.

Each arm runs three isolated sessions per project. Separate discovers
without supplied edits. Block and Compact verify identical host inputs
from [Verify 169](verify169.md). Compact requests shorter prose and
targeted reads. Only Separate measures independent discovery. Expected
vectors come from deterministic exploration and do not measure all
possible defects.

| Arm | Strict | Probe vectors | Paired Separate vectors | Max spread | Total tokens | Uncached |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Separate | 12/12 | 36/48 | 57/57 | 10 | 2,322,846 | 249,145 |
| Block | 12/12 | 48/48 | 36/57 | 5 | 1,113,678 | 225,485 |
| Compact | 12/12 | 48/48 | 36/57 | 0 | 1,164,494 | 198,880 |

All 169 submitted examples survived scoped replay. This leaves qualitative
false positives and unexamined indirect tests open. Both assisted arms
had 15 mixed edits across rounds. Existing isolated edits covered all
their labels, so this panel needed no extra proofs. Compact scored
85/90/89/95 in panel order every round. PESEL still has three provisional
groups for two isolated labels.

The command runner rejected 3/5/4 sessions respectively on initial
WebSocket 403 events. All switched to HTTPS before model output.
The opt-in collector checks that specific event sequence, one final answer,
one completed usage record and the exact interactive joint check.
Original runner completions were 9/12, 7/12 and 8/12. The strict column
measures final content including these fallback traces. No new session
was launched. All reported input and output including repeated commands
total 4,601,018 tokens. Uncached subtracts cached input only.

Compact saved 11.8% uncached against Block but used 4.6% more total.
Both missed 5 PESEL, 5 leap and 11 popcount behaviors found independently
in corresponding rounds. Compact also missed Block's extra odd-popcount
case in round two. Against 25 round-specific independent labels,
Block retained 22 and Compact 21. Both missed the century exception
in round three. Compact missed the odd-popcount rejection every round,
Block in rounds one and three. Absence of pending mixed edits says
nothing about obligations absent from the report.

Keep #125 in draft. Before promotion, check paired
retention beyond the frozen probe set and require both cost metrics to
improve on a fresh panel. Keep the experimental label audit separate
from any scoring rollout.

Replay with `node scripts/verify170-results.mjs`. For authorized live runs
use the Verify 162 runner with suite `isolation`, original checkouts and
`locks.json` from `isolation(arm).map(p=>freezeReplay(p.config))` under
`_workspace/verify170/<arm>`. Preserve raw traces for all arms before
running `node scripts/verify170-results.mjs collect`.
