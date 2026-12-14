# Checking repeated diagnoses against executable changes

This experiment extends the [equivalence panel](equivalence-panel.md).
It leaves the shipped guides and score unchanged. Two new JavaScript
projects cover axis ticks and numeric bounds. Each had three isolated,
read-only Codex sessions (gpt-6.1-terra, low). The model saw selected
source lines, scoped tests and the evidence format. It did not see the
mutation inventory. These are short, selected scopes with a supplied
checklist. They cannot measure unconstrained project-wide discovery.

## What counts

A witness must name a unique edit at its cited site, match the original
and changed outputs and survive the scoped tests. Only reviewed templates
run. The resolver compares a limited set of equivalent spellings, including
reversed primitive comparisons, local logical assignments and a Python
negated character class that stops at the first delimiter. It preserves
arithmetic grouping. Unsupported claims retain their deduction.

The primary inventories contain 14 and 7 edits. Fixed probes were refined
against the mutations before inspecting reports. Additional challenges
were selected after reading reports and include symmetric counterparts.
Report-derived inputs supplement the probes. Treat the expanded results
as retrospective. For each proposed group with multiple surviving edits,
the script requires a single input whose original output distinguishes
every survivor. Pairwise overlap alone fails. A shared assertion supports a
grouping decision but cannot prove semantic equivalence on other inputs.

The control uses only the original resolver and primary edits against
the same expanded coverage denominator as the experimental resolver.
The comparison measures changes in pending deductions. It cannot isolate
the effect of spelling normalization from that of additional templates.
Acceptance also requires all conditions from the previous panel, including
complete and identical verified duties, no pending cases, and spreads of
at most five for both the experimental score and residual deductions.

## Results

| Scope | Raw scores | Primary verified / survivors | Expanded verified / survivors | Pending before → after | Score spread before → after | Residual spread after |
| --- | --- | --- | --- | --- | --- | --- |
| CleanPath | 75,70,80 | 3/5 | 10/12 | 5,3,2 → 2,1,0 | 4.29 → 5.71 | 10 |
| simple_html_strip | 70,75,85 | 2/4 | 8/10 | 4,3,1 → 0,1,0 | 4.62 → 2.22 | 5 |
| remap | 75,70,80 | 1/3 | 9/11 | 4,5,3 → 1,0,1 | 3.57 → 3.33 | 5 |
| tickStep | 80,80,80 | 0/11 | 9/25 | 4,4,4 → 0,0,0 | 0 → 0 | 0 |
| mathClamp (ambiguous scope) | 60,80,80 | 3/3 | 7/7 | 5,1,1 → 1,1,1 | 16.67 → 0 | 0 |
| mathClamp (declaration supplied) | 30,60,30 | 3/3 | 14/16 | 11,5,11 → 0,1,9 | 5.05 → 11.18 | 45 |

The previous three scopes retain all six verified edits. Their pending
findings fall from 30 to 6, yet CleanPath's spread increases. One remap
claim replacing the input with its absolute value fails the actual suite.
Two Python groups lack a common assertion.

The tickStep reports score identically. All primary survivors escape
exact verification in the findings. The first report also mentions
mutations in the map, which earns no finding credit. A third-round claim
about changing a positive lower endpoint fails an existing equal-endpoint
test in the ascending direction. The reverse case survives. Five proposed
groups lack a common assertion. The new primary and exploratory suites
keep 34 output changes from test-detected edits blocked. This finite
control count cannot establish an overall false-positive rate.

## Contract check

The first mathClamp prompt ambiguously allowed omitted options. Two runs
inferred that the entire object could be omitted. The upstream declaration
requires the object and at least one bound, using either current or legacy
keys. The original suite itself mixes keys in precedence tests. Preserve
those tests but exclude mixed, empty and absent objects from the second
arm's witness domain. The first arm remains visible as a prompt failure.

The three additional sessions used a revised prompt and the pinned
declaration. Nine additional symmetric templates were calibrated on
the first such report, then held fixed for the other two. Both changes
to the model input and the expanded edit inventory limit comparison
with the original arm.

The omitted-object claim disappeared in all three reports. The
adjudicator verified 14, 7 and 5 edits respectively. The last round
introduced different conditions, leaving nine findings pending. The
large increase in spread shows the cost of calibration on the first
report. Keep the default scoring policy unchanged.

No scope passes. Pooling rounds covers all known gap groups in CleanPath,
simple_html_strip and the contract-aware mathClamp arm. It still misses
the fractional range group for remap and nine groups for tickStep.
Pooling cannot establish independent repeatability.

## Reproduction

Run `node scripts/grammar-panel.mjs` and
`node --test scripts/grammar.test.mjs` offline. The returned rounds
distinguish verified edits from blocked claims. The missing list contains
gap groups with no verified claim in any round. The accepted flag also
requires correct score arithmetic and a supported grouping. The ambiguous
scope is always excluded.

For live replay use isolated, trusted clones under a common parent by
repository basename at the commits in the grammar95 project manifests.
The script checks file hashes. The small synchronous adapter executes the
pinned test bodies, redirects imports, uses strict equality for AVA's
`t.is` and respects the expected failure. The original and all 29 tickStep
and 20 mathClamp variants were also cross-checked locally with Vitest
3.2.4 and AVA 5.3.1 respectively. Failure counts agreed. These runner
versions differ from the upstream dependency ranges. Signed zero is
excluded from the witness protocol.

```sh
node scripts/grammar-panel.mjs --execute "$parent" > replay.json
cmp replay.json evals/codex/grammar95-observations.json
node scripts/grammar-panel.mjs --execute "$parent" --paired > paired.json
cmp paired.json evals/codex/grammar95-paired-observations.json
"$BROOKS_PYTHON" -B scripts/grammar_cases.py "$previousParent" > extra.json
cmp extra.json evals/codex/grammar95-extra.json
```

The previous parent and Python, Go and Vitest setup follow the
[equivalence replay instructions](equivalence-panel.md#reproduce).
Use `--verify "$originalTraces" "$pairedTraces"` with private original
traces. New opt-in runs use `--discover "$parent" "$model"` or
`--discover-paired "$parent" "$model"`. Append the resulting trace
directory to the corresponding execution command to score those reports.

The [discovery follow-up](discovery-panel.md) separates source-generated
proposals, map evidence, scored findings and historical retention.
