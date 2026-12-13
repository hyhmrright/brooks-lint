# Can a perfect branch result survive a different family of changes?

Three new scopes from three repositories cover semantic version ordering,
string length validation and URL normalization. The experimental rates
below have no effect on the balanced Health Score.

## Protocol

The project manifest pins revisions and every supplied file. The input and
oracle tables in `scripts/semantic-design.mjs` were fixed before inspecting
the scoped tests or blind answers. They cover 100 ordered version pairs,
95 string and bound combinations and 56 URL and flag combinations. The
Python oracle includes the reported reason for negative bounds, an
implementation observation that needs contract review before diagnosing T5.
The domain and expected results still require independent authorship.

The source-only planner forces each selected guard or conditional expression
in either direction. For Go, the original guard is still evaluated to retain
its bindings. The withheld arm drops one operand of a binary logical
expression or exchanges two call arguments, including Python keyword values.
These edits are syntactic candidates. They can change evaluation order or
fail type checking. Only use them on reviewed targets. The panel checks
TypeScript argument swaps against the isolated helper declarations.
One string/boolean exchange failed TS2345 and was excluded with its evidence.
Unexpected build, execution or baseline failures stop collection.

Within each arm a group is the set of changes distinguished by exactly the
same nonempty input index set. Every member must fail a scoped test for
credit. A novel withheld group has no matching visible signature. A shared
signature can occur in both arm totals. Never sum those totals as distinct
behaviors. An empty difference is unresolved even when a test failed.

| Scope | Native tests | Valid edits | Visible caught | Withheld caught | Novel escaped / novel | Unresolved edits |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| golang/mod Compare | 9 | 18 | 9/10 | 5/6 | 1/3 | 2 |
| python-validators/validators length | 8 | 9 | 2/4 | 5/5 | 0/5 | 0 |
| unjs/ufo withoutTrailingSlash | 45 | 21 | 10/10 | 8/8 | 0/6 | 2 |

Two native executions agreed on every output and every detected/escaped
decision. For Go edit 4 (zero-based), one test failed on the first run and
two on the second. The suite includes a shuffled sort test. Both observations
are archived. A failing-test count would give unstable credit in this case.
The novel Go escape swaps the major components. Comparing v0 with v1 then
returns 1 instead of −1. All valid versions in the scoped table use major 1.

## Selection bias and blind review

Simulate an author choosing exact assertions from the visible groups in
source order, taking the first distinguishing input for each group still
uncovered. No held-out differences enter that choice. The resulting 8, 3
and 6 assertions respectively reach 100% on the visible arm. Their withheld
rates are **100%, 40%, 75%**. Repeating each selection twenty times changes
nothing. Empty and exhaustive simulated suites yield 0% and 100% on both
arms. These controls replay recorded outputs. The original rows above use
real tests. The public archive cannot serve as a secret challenge for future
tuning. Refresh the scopes and reserve new families for that purpose.

Nine isolated Codex sessions (gpt-6.1-terra, low, three per scope) used
the merged #79 test guide and scoped files without mutation plans, expected
answers or prior reports. Each trace was checked locally. Recomputed scores
use the shipped balanced deductions.

| Scope | Findings per round | Recomputed scores | Range |
| --- | --- | --- | ---: |
| Compare | 19, 8, 8 | 5, 60, 60 | 55 |
| length | 5, 5, 7 | 75, 79, 65 | 14 |
| withoutTrailingSlash | 3, 4, 5 | 85, 80, 75 | 10 |

The second length report printed 80. Its four warnings and one suggestion
deduct 21. Go reports varied in how far they followed parsing helpers and
how finely they split invalid identifiers. Even equal counts included
different diagnoses. The three scopes are too few to infer population
accuracy. These reports are model observations without independent human
labels.

After inspecting initial answers, we manually selected one additional
change per scope and executed each against the same tests and oracle.
All three passed the original tests while changing the expected result.

* Comparing the first major to itself makes v0 and v1 compare equal.
* Omitting the maximum bound lets a one-character string pass a zero maximum.
* Joining query parts with an empty delimiter changes `/?x?y` to `/?xy`
  with query preservation enabled. Both generated arms had reached 100%.

These targeted follow-ups remain separate from the frozen scores. A high
rate cannot establish that a test suite covers the contract.

## Replay

Run `node scripts/semantic-panel.mjs` offline. For a new run with the pinned
clones under PARENT (repository basenames), use the commands below. Review
the files and tools first. Native execution runs upstream code in temporary
directories with no upstream package configuration. This provides no
security isolation. Go runs the semver test file, Python uses a minimal
package exporting the pinned validator and error, and Vitest loads the
three trailing-slash functions and their regex. Collection used Node 26.15,
Go 1.27.5, Python 3.13.18 with pytest 8.4.2 and TOOLS/node_modules containing
TypeScript 5.9.3 and Vitest 3.2.4.

```sh
node scripts/run-semantic.mjs PARENT TOOLS PYTHON > results.json
node scripts/run-semantic.mjs PARENT TOOLS PYTHON --followup > followup.json
# Optional authenticated Codex experiment
node scripts/semantic-panel.mjs --discover PARENT MODEL
# Verify archived reports against their original private traces
node scripts/semantic-panel.mjs --verify TRACE_DIRECTORY
```

For one run use the challenge CLI in
[open reviews](../skills/brooks-test/open-reviews.md) with an independently
held SHA-256 of its compact JSON. Inputs may be finite numbers, strings,
booleans or null. Outputs are finite numbers, strings or booleans. A pin
protects against later edits only when its source is trusted.

The [entry-level replay](entry-replay.md) checks whether the three targeted
changes can be generated automatically and rotates the withheld signatures.
