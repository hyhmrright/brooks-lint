# Cross-domain AST checklist experiment

Freeze three previously unused repositories, source maps, mutation templates,
input grids, references and both prompts before collecting reports. Use three
isolated low-reasoning Codex sessions per project per arm. Autonomous discovery
sees source and tests. The assisted arm also sees the AST checklist. Neither
receives edits, test results or grid answers.

For each proposed assertion require a valid input, agreement of the original
with the reference, the reported expected value and a changed output at the
reported site on an edit surviving all scoped tests. Count a behavior once
per round. Group variants only within a source site and family with identical
output differences on reference-valid frozen inputs. Cross-check all report
inputs. Keep caught-only, unmatched, malformed, contradictory and ambiguous
claims separate. A proposed assertion can expose a weakness without proving
the prose diagnosis or the exact edit described by the model.

Compare union, two-round and three-round recall. Never promote an earlier
hit to a new discovery. Keep incomplete diagnoses in the comparison and
distinguish equal scores with different evidence. Require no lost baseline
hits, no increase in contradicted claims, no unresolved evidence, correct
arithmetic, consistent complete diagnosis and a computed range at most five.
Go duration thresholds are characterization controls. Python uses iterative
factorial only. TypeScript uses the number calculator with integer bases.

## Results

Commit `49c1449` froze the protocol before 18 gpt-6.1-terra runs at low
reasoning. The existing Go and Python AST readers supply scoped sites.
A TypeScript reader also follows directly returned closures. The source
checklist contains 24, 17 and 8 sites respectively. Specialized mutation
templates cover only a subset. The experiment changes no shipped defaults.

| Project and entry | Autonomous scores | Assisted scores | Spread before / after | Three-round duty hits before / after |
| --- | --- | --- | --- | --- |
| docker/go-units HumanDuration | 92, 60, 95 | 89, 92, 88 | 35 / 4 | 1 / 6 of 7 |
| keon/algorithms factorial | 70, 74, 95 | 65, 70, 94 | 25 / 29 | 1 / 3 of 4 |
| dinerojs/dinero.js countTrailingZeros | 98, 85, 90 | 85, 90, 93 | 13 / 8 | 0 / 2 of 3 |

Of 39 frozen variants, scoped tests caught 18. The 21 survivors formed
14 finite groups. The assisted union retained all 11 autonomous hits
and added one. All 12 assisted hits occurred at least twice. The complete
three-round count increased from 2 to 11. These figures refer only to
the original grid and measured assertions. Separate stress inputs one
to three milliseconds beyond a rounding boundary split the Go line 23
pair. That group remains disputed and blocks acceptance. No project
passed the full gate.

All score headers agreed with recomputation. Severity alone can move the
score substantially. In the Python assisted arm the third report rated
six findings as suggestions. A retrospective sensitivity control charges
every T5 suggestion as a warning while preserving the finding count.
Python then scores 65, 70, 70. The equal 70s have different evidence.
Go and TypeScript assisted ranges both grow to 20 and 25 respectively.
The control does not determine acceptance. There were no equal raw totals
within these three-round arms. A synthetic equal-score replacement test
also checks the collision detector. Diagnosis identities keep severity,
verified duties and unresolved symptom text. Conservative differences
may include wording alone.

## Evidence limits

Of 110 proposed assertions including repetitions, 57 distinguished a
surviving frozen variant at the cited line. A separate 24-edit replay
supported another 49. Four concern the existing factorial results for
0 or 1 modulo 1, where the code returns 1 instead of the documented
residue 0. No other expected result contradicted a reference-consistent
baseline in either arm. This checks the proposed assertion's utility.
The specific prose mutation, severity, false-positive rate in new
populations and precision of the whole diagnosis still require review.

Go durations are approximate. Python integral floats retain their lexical
type. The TypeScript adapter transpiles pinned source and calculator
operations and checks the eight upstream expectations using Object.is.
Its numeric mutations include termination guards and do not establish
type correctness for other calculators. The replay runs only reviewed
transformations and passes reported arguments as bounded data.

## Reproduction

Run `node scripts/ast-transfer.mjs` offline or add `--verify "$traces"`
to verify private blind and assisted traces. Set BROOKS_TEST_TYPESCRIPT
to an absolute trusted TypeScript compiler file and BROOKS_PYTHON to
a Python interpreter for execution. Use trusted clones containing the
commits in ast104-projects.json under their repository basenames.
Replay used Go 1.27.5, Python 3.13.18 and Node 26.15.

```sh
node scripts/ast-transfer.mjs --execute "$parent" > replay.json
cmp replay.json evals/codex/ast104-observations.json
node scripts/ast-transfer.mjs --challenge "$parent" > later.json
cmp later.json evals/codex/ast104-challenge.json
```

For opt-in live experiments, run
`node scripts/ast-transfer.mjs --discover "$parent" "$model" blind`
and repeat with `assisted`. Link the two printed run directories under
a new private directory as blind and assisted. Run
`node scripts/ast-transfer.mjs --compare "$parent" "$directory"` to
validate traces and execute a fresh shared matrix. No previous follow-up
observations are reused.
