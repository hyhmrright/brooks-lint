# Cross-language replay across independent review rounds

Six isolated Codex sessions (gpt-6.1-terra, low reasoning, three per
project) reviewed the pinned files in `evals/codex/replay-projects.json`.
Both repositories are new to this panel series. Each session received
source decisions, the local test guide and the literal witness format.
It saw no changes, controls, prior answers or execution results. This is
source-guided discovery. The same model ran every round.

| Entry | Balanced scores | Unique surviving policies per round | Common | Union |
| --- | --- | --- | --- | --- |
| python-string-utils booleanize | 85 / 85 / 80 | 1 / 1 / 1 | 1 | 1 of 4 |
| Radash toInt | 75 / 75 / 68 | 2 / 3 / 4 | 2 | 4 of 6 |
| strcase ToScreamingDelimited (prior compact traces) | 50 / 35 / 55 | 10 / 12 / 7 | 6 | 13 of 13 |

Recomputed scores agreed with all six new reports. Go is a retrospective
check of the [compact arm](grid-panel.md). Count one vote per surviving
policy per round with a unique matching changed output. Preserve references
to every finding. A matching output can arise from a different edit.
For example, Python mixed-case evidence matched the output of a protected
case removal, yet a narrower change really did survive. Keep disputed
claims in the review queue. The second TypeScript round matched a third
policy despite tying the first round on score.

## Protection experiment

Run the original scoped tests on every reviewed edit, verify the baseline
and require a distinguishing control per policy. Each detected policy
contributes one equal share. The suite score uses only actual test failures.
For simulated additions compare observed outputs with baseline expectations.
Count a policy once only if detected on both sets, allowing different
assertions to detect each variant. Keep the denominator fixed before reading
reports. Report assertions use all supported baseline-correct literals,
including ambiguous ones. They measure hypothetical detection capacity.

| Assertion set | Python | TypeScript |
| --- | --- | --- |
| Existing suite | 2/6 | 2/8 |
| Suite plus first half of original controls on original variants only | 3/6 | 4/8 |
| Suite plus all original controls on original variants only | 6/6 | 8/8 |
| Same full original controls required to pass both sets | 2/6 | 3/8 |
| Suite plus all three reports' baseline-correct assertions on both sets | 2/6 | 4/8 |
| Suite plus controls designed for both sets | 6/6 | 8/8 |

The challenge changes the ten surviving variants and retains the four
protected ones. It was designed after discovery started and is a stress
test, not a second blind sample. For instance, a leading space exposes
strip but misses rstrip. The last row is a positive control by construction.
The paired measure exposes overfitting to one variant list. Anyone with both
lists can still target them. Repeat findings, unsupported outputs and wrong
baselines earn no extra credit. A constant suite score across reports
follows from its fixed inputs. These two small scopes cannot establish
general stability, discrimination or resistance to gaming. TypeScript
policies characterize observed parsing behavior, including radix handling,
without asserting every behavior is contractual. Health Score is unchanged.

A separate follow-up replay checks mixed case and exact boolean type
in Python and sign and rounding in TypeScript. It matches 2/2/2 and
0/2/2 policies respectively across rounds. These post hoc changes never
enter the primary counts or the paired score.

## Reproduction

Run `node scripts/replay-panel.mjs` offline. Hashes bind reports, source
pins and observations. The optional `--verify TRACE_DIR` checks original
local sessions. Raw sessions stay private.

For execution, use trusted clones named python-string-utils and radash
under PARENT with the listed commits available. Use Python 3, Node and
an absolute path to TypeScript 5.9.3 in BROOKS_TEST_TYPESCRIPT. The
adapter runs the four Python unittest methods and the five scoped
TypeScript test bodies using Node strictEqual in place of Chai for primitive
values. It transpiles without type checking. It executes pinned code in
temporary directories without a security sandbox. Only reviewed substitutions
enter source. Bounded JSON scalar arguments travel through standard input.

```sh
node scripts/replay-panel.mjs --execute PARENT > observations.json
diff -u evals/codex/replay-observations.json observations.json
```

For an explicitly authorized fresh discovery run, use the printed directory
as RUN_DIR. The second command verifies traces and replays the new claims.

```sh
node scripts/replay-panel.mjs --discover PARENT MODEL
node scripts/replay-panel.mjs --execute PARENT RUN_DIR
```

The [Python token panel](token-panel.md) reruns the original booleanize
changes and compares two prompts across three Python projects.
