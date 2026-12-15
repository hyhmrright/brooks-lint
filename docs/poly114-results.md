# Typed Python and TypeScript evidence

The [primary protocol](poly114-protocol.md), project and execution data,
score reconciliation, prompts and decision functions were frozen as
tree `9ffcbd11a853ba1a7578a1a57267a3edd26890e0` (commit `4060956`).
All three repositories were absent from past evaluation manifests. Model
training exposure is unknown. We ran three isolated Codex sessions per
project and arm. Both arms received the finite grammar but no execution
results. The assisted arm also received duty names and instructions to
enumerate all survivors. All 18 reviews parsed and had correct arithmetic.

## Native scope

| Entry | Inputs | Assertions | Excluded for type | Caught | Unchanged | Surviving edits | Classes |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Arrow is_timestamp | 13 | 8 | 2 | 2 | 0 | 5 | 3 |
| Werkzeug _plain_int | 1,170 | 13 | 2 | 5 | 0 | 2 | 2 |
| Radix wrapArray | 40 | 8 | 2 | 7 | 1 | 3 | 3 |

Baseline values agreed with the finite oracles. Python uses a partial AST
type inference function, rejects unknown expression kinds, checks runtime
return types, fixes the Arrow clock and adapts the Werkzeug parameter table.
TypeScript uses a strict checker and replays value and reference assertions
with a small test adapter. This analysis covers pinned declarations and
selected tests. Replacement choices and contracts are hand-authored.
Finite-domain equality can miss differences elsewhere.

## Independent results

| Entry | Computed range, ordinary / assisted | Duty range | Every-round classes | Disproved claims | Unresolved spans |
| --- | --- | --- | --- | --- | --- |
| Arrow | 0 / 13 | 0 / 8 | 3 / 3 | 0 / 0 | 0 / 1 |
| Werkzeug | 0 / 5 | 0 / 5 | 2 / 2 | 0 / 0 | 0 / 2 |
| Radix | 5 / 5 | 5 / 10 | 2 / 3 | 1 / 2 | 0 / 1 |

**No primary comparison passed.** All seven witnessed duties were present
in each assisted round. Stable direct behavior recall improved from 7/8
to 8/8. No cumulative classes or exact edits were lost. Of 24 ordinary
proposals, 23 verified and one was caught. Of 41 assisted proposals,
35 verified, two were caught and four remained outside the grammar.
Disproved proposals increased in absolute count. These numbers exclude
unsupported prose and do not estimate population false-positive rates.

A change to the negative index guard also changes the tested -1 case.
Reversing a subtraction can give a negative JavaScript remainder.
Those failures were visible in the executed controls. The frozen policy
keeps a mixed finding pending even if one of its examples verifies. That
can add a second deduction to an already witnessed duty. Arrow varied in
the presence and grading of null and exact-type claims. Equal computed
scores still hid one pair of differing evidence sets each in Werkzeug and
Radix. The diagnosis checks include pending text, so wording can also
produce differences. The matched direct behavior classes alone were
stable in the assisted arm.

## Supplemental evidence

After inspecting these reports, we froze the additional probes and repeat
prompt as tree `6fcc62541cd03305a600d4021c308d92c1b70be7`.
The additional cases distinguish Python integer 1 from boolean true,
an exception from a normal rejection and an array alias from a copy.
Returning 1 instead of true survived the truthiness checks and changed
the result type on seven inputs. The guard bypass raises TypeError on null.
All four arrays could alias their input at index -2 while matching the
serialized value and passing the original tests.

Werkzeug's prefix match and newline-specific change both accept a trailing
newline. Only the latter survives. The prefix match also admits the tested
strings `1_23` and `0x7B`, which the subsequent integer conversion accepts.
One shared witness would have grouped a caught edit with a survivor.

### Nine further reviews of the same projects

Commit `9544155` records the second freeze. This is a repeat with more
specific prompts on seen projects. No collection retries occurred in
either experiment.

| Project | Report range | Frozen duty range | Stable classes | Verified / rejected / unresolved spans | Passed |
| --- | ---: | ---: | --- | --- | --- |
| Arrow | 5 | 0 | 5/5 | 22 / 0 / 0 | Yes |
| Werkzeug | 0 | 5 | 3/3 | 9 / 2 / 0 | No |
| Radix | 5 | 10 | 2/4 | 9 / 0 / 2 | No |

Werkzeug round two mixed two caught proposals with a surviving one.
Radix round two omitted direction. Round three cited line 21 instead
of 22 for both direction and period. The original comparison keeps both
spans unresolved. Cumulative exact hits were retained, but stable Radix
coverage regressed. The new descriptions expose specific edits, which
limits what can be inferred about autonomous discovery.

### Exploratory scoring after collection

The separate evidence view charges a confirmed duty once, records rejected
examples without a second charge, and withholds the score when evidence is
unresolved. For unknown locations only, a second view examines the two
adjacent lines in the pinned catalog. It requires a unique match and a
verified edit, input and output pair. Both corrected locations remain in
the output. The original scores, rejected claims and gates stay unchanged.

| Target | Direct scores by round | Reverified cumulative scores |
| --- | --- | --- |
| Arrow | 80, 80, 80 | 80, 80, 80 |
| Werkzeug | 85, 85, 85 | 85, 85, 85 |
| Radix | 80, 85, 80 | 80, 80, 80 |

Equal direct scores now agree on supported identities in this replay.
The cumulative view retains the missing direction evidence from the
first round. It does not count as a direct hit in the second. This
analysis was designed after inspection. An independent frozen run on new
projects is needed before adopting it as a default.

## Score reconciliation and replay

Run `node scripts/score-test-report.mjs review.md balanced` to emit the
review with the score recomputed from the final findings. Supply `-` to
read standard input. The command requires a complete Test Quality Review
with a single standard score line. Select the project's preset explicitly
when it differs from balanced. It checks the rewritten report again,
preserves finding text and never overwrites the input. In a replay of all
27 typed112 reports it changed only the erroneous 90 to 95. This tool
does not validate the semantic truth of a finding or change the default
skill deductions.

Run `node scripts/poly114-panel.mjs` to reproduce the offline comparison.
For native execution, provide a directory of Git clones named arrow,
werkzeug and primitives containing the pinned commits. Set
`BROOKS_TEST_TYPESCRIPT` to the absolute path of a trusted TypeScript
5.9.3 compiler module and `BROOKS_PYTHON` to Python 3.13. Use
`node scripts/poly114-panel.mjs --execute DIRECTORY`. The optional
`--verify DIRECTORY` also checks private Codex traces for the blind,
assisted and repeat sessions.
