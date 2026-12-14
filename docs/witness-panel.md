# When stable deductions overstate the cost of a test gap

The [protocol](group-protocol.md), edit table, domains, prompts, project pins
and AST inventories were frozen as tree 796f6f27cae3ea3593214d05dc15bf5c2de9f3a8
before launching sessions. Commit 3c6d64d records that tree. The executor and
analysis were implemented during collection. The extra challenges and minimum
repair counts are exploratory. No shipped scoring rules changed.

## Frozen comparison

Three repositories absent from prior evaluation manifests supplied one entry
each. Each had three isolated Codex sessions per arm with the same pinned
source and tests. Only the assisted prompt included AST sites. Both requested
the full balanced T1 through T6 report and inline T5 assertions. No execution
or mutant access was offered to the model. The scope excludes other tests,
other inputs and other functions. Prior training exposure is unknown.

| Entry | Domain size | Direct union, blind → assisted | Stable hits | Raw spread | Adjusted spread |
| --- | ---: | --- | --- | --- | --- |
| go-colorful interp_angle | 2145 | 2 → 3 of 3 | 2 → 0 | 13 → 9 | 8 → 6 |
| inflect engine.ordinal | 1999 | 2 → 2 of 4 | 2 → 2 | 0 → 10 | 0 → 10 |
| VueUse clamp | 4851 | 3 → 3 of 3 | 2 → 2 | 5 → 30 | 0 → 25 |

None passed. Raw scores use recomputed severities. Go assisted round two
reported 80 for 79 points. All 18 reports parsed. Direct hits measure the
power of proposed assertions on the edited line. They cannot establish that
the prose described the same edit. All three caught controls and three
unchanged edits stayed out of the ledger. No parsed in-domain expected
value contradicted the oracle. These checks leave general false positives
unmeasured.

The per-arm union retained all prior direct hits. Go assisted round two
needed both earlier wraparound hits carried forward. Python missed both
large negative fallback edits in both arms. Three blind VueUse scores of
85 concealed three different pending diagnoses. Go had one more such pair.
A pending item can overlap a measured group. Keeping its original deduction
can overcharge, so these are experimental scores.

## Repair and expansion checks

| Entry | Per edit | Per group | First proposed repair | All repairs | Minimum assertions | Expanded groups | Expanded minimum |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Go | 85 | 85 | 95 | 100 | 1 | 7 | 2 |
| Python | 80 | 85 | 95 | 100 | 2 | 6 | 4 |
| TypeScript | 85 | 90 | 100 | 100 | 1 | 9 | 3 |

Repairs simulate exact assertions against native outputs. The first repair
uses the first distinguishing input for the first group. Minimum counts
use an exact set cover over the observed groups. For example, clamping
-9 to [-10,-10] catches all three surviving TypeScript edits. The Go
comparator accepts any near-zero actual result, so even returning zero
unconditionally passes the adapted original tests. The supplemental
executor preserves this defect. Python extracts the method, digit pattern
and suffix table without decorators. TypeScript transpiles only the
exported declaration. No generated response is evaluated as code.

After reading reports, 15 extra edits yielded 14 more survivors. Adjusted
blind spreads became 0, 0 and 5. Assisted spreads became zero at 65, 70 and
55 points. The same tests now score materially lower. A single assertion
often distinguishes multiple groups. For instance the Go zero-return
edit can explain probes written for a precision bug. The multiple field
counts probes matching several groups. Even one match cannot certify a
causal diagnosis. Keep this comparison separate from the original gate.
Future work should freeze public obligations independently of edit count
and require the claimed changed output before merging causal explanations.

## Replay

Run `node scripts/witness-panel.mjs` for offline pinned replay. Run
`node scripts/witness-panel.mjs --execute DIR` to check both matrices
against native execution. DIR must contain trusted clones named go-colorful,
inflect and vueuse with the commits in evals/codex/group107-projects.json.
Use Go, Python 3 and an absolute trusted BROOKS_TEST_TYPESCRIPT compiler
path. BROOKS_PYTHON optionally selects the interpreter. The adapted source
executes locally. Inspect pinned files first. Use `--verify DIR` to also
check private blind and assisted event traces under DIR in index-round
directories. Trace files stay local. Offline replay checks archived hashes,
prompt and skill metadata and arithmetic without regenerating model outputs.
