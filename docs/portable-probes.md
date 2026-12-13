# Portable numeric probes

This experiment measures a test suite's ability to distinguish a fixed set of
numeric behaviors. Keep the result separate from the balanced T1–T6 Health
Score. Five of six scopes reached the ceiling while still missing an additional
fault. The rate is useful for comparing changes within a frozen scope only.

## Design

The [scope manifest](../evals/codex/portable-projects.json) fixes six functions
from four new repositories (two share an organization). The [operator and input
design](../skills/brooks-test/scripts/probe-design.json) was fixed before native
runs. Python doctests are embedded in the source. Model reviewers saw only their
scope and the skill, with no mutation list or reference answers.

Python AST plus token locations, the Go parser and the TypeScript compiler
identify operators inside a named function. Each generated edit changes one
operator using UTF-8 byte offsets. The parser does not import the target.
The runner still needs a reviewed adapter and an independent specification per
API. In particular, es-toolkit rejects non-increasing bounds while radashi orders
them. The small Cartesian domains cover equality, reversed bounds, fractions
and omitted arguments where applicable. They exclude overflow and non-finite
values. Type correctness and semantic relevance require separate checks.

1. Require passing scoped tests and exact baseline agreement with the oracle.
2. Execute every variant on the same inputs and suite. A changed test count,
   missing result or execution failure invalidates the comparison.
3. Group variants that diverge on exactly the same nonempty set of inputs.
   Each group is one candidate obligation. Store a witness per variant.
   Equality on this grid cannot prove equivalence outside it. Keep empty
   differences unresolved and outside the denominator.
4. Count a group only if the suite detects every member. Divide by the number
   of resolved groups. Report no rate for an empty denominator. A run with
   no positive control or any unresolved change exits nonzero in the single-run CLI.

## Observations

Three native passes and a final replay produced byte-identical records for 470
input tuples across the scopes and 29 changes. Of these, one Abs change was
unresolved and two radashi changes shared a signature. The suites detected
24 of 27 groups. Counts below refer only to the selected files.

| Scope | Groups detected | Recomputed blind scores | Extra escaping case | Expected → observed |
| --- | ---: | --- | --- | --- |
| TheAlgorithms/Go Abs | 1/1 | 98, 99, 94 | (1) | 1 → 0 |
| TheAlgorithms/Go Lerp | 4/4 | 94, 74, 69 | (-2, -2, 0.25) | -2 → -2.375 |
| TheAlgorithms/Python ceil | 4/4 | 84, 79, 89 | (0.25) | 1 → 0 |
| TheAlgorithms/Python floor | 4/4 | 89, 84, 84 | (-0.75) | -1 → 0 |
| toss/es-toolkit inRange | 5/8 | 80, 79, 80 | (-1, -2, -1) | false → true |
| radashi-org/radashi inRange | 6/6 | 65, 65, 65 | (-1, -1, -2) | false → true |

The last two columns describe manually designed follow-up mutations inspired
by the reviews. All six passed their original suites. They were kept out of
the frozen scores. These intentionally targeted cases establish blind spots,
without estimating a population miss rate. A narrow operator list can inflate
the rate even when inputs already exercise the affected values.

The 18 isolated Codex sessions used gpt-6.1-terra at low reasoning effort on
the merged #78 guide. After a stream interruption we retained completed traces
and retried incomplete or missing slots. All retained traces were checked
locally. One floor report printed 89 instead of 84. After recomputation, the
mean absolute difference over 18 within-scope pairs was 5.11 points, with a
maximum of 25. A stable total does not establish agreement on individual
findings. These are repeated sessions of one model, without human labels.

In native Vitest controls, duplicating the five es-toolkit tests left 62.5%
unchanged. A sixth test containing one, two or three generated assertions
raised detection to 75%, 87.5% and 100% respectively. In simulated controls
across all scopes, repeating one central example twenty times gave the same
rate as using it once. Empty and exhaustive reference assertions gave 0% and
100%. This tests sensitivity to redundancy and genuine boundary checks on
the selected panel. It cannot rule out targeted overfitting, dishonest test
runners or manipulation by someone who controls both evidence and pins.

## Reproduction

Run `node scripts/portable-panel.mjs` offline. It checks the frozen files,
recomputes both metrics and prints a pin for each record. For a single record
save one object from `evals/codex/portable-results.json` as RUN.json and run
`node skills/brooks-test/scripts/portable-obligations.mjs RUN.json PIN`.
The pin is SHA-256 over UTF-8 JSON.stringify of the object in original key
order. Hold it separately before comparison. Each object includes the plan,
test digest, domain, expected results, baseline and ordered variants with
output vectors and native counts. Original traces stay private. With local
traces, append `--verify RAW_DIRECTORY` to the panel command.

Native replay executes upstream code. Use reviewed clones under PARENT named
Go, Python, es-toolkit and radashi containing the manifest commits, and a
trusted TOOLS directory with typescript 5.9.3 and vitest 3.2.4 in node_modules.
The recorded environment used Node 26.15.0 with native TypeScript support,
Go 1.27.5 and Python 3.15.3. The runner copies selected files into temporary
directories, uses doctest, go test and Vitest, and redirects the radashi import
to the selected source. Temporary directories provide no security sandbox.
Use a disposable isolated environment. No upstream installation is needed.

```sh
node scripts/run-portable.mjs PARENT TOOLS > results.json
node scripts/run-portable.mjs PARENT TOOLS --controls > controls.json
node scripts/run-portable.mjs PARENT TOOLS --challenge > challenge.json
for name in results controls challenge; do
  cmp "$name.json" "evals/codex/portable-$name.json" || exit 1
done
```

Set BROOKS_TEST_TYPESCRIPT to an absolute trusted TypeScript package path
to include its optional parser test. A fresh live collection requires explicit
opt-in and Codex authentication via `node scripts/portable-panel.mjs --discover PARENT MODEL`.
It uses the current checkout's skill and writes separate local reports.

The [semantic holdout experiment](semantic-holdouts.md) extends this
protocol to nonnumeric APIs and independent families of source changes.
