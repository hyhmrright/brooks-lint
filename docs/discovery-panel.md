# Separating discovery from replay

This follow-up to the [grammar panel](grammar-panel.md) revisits three
pinned scopes. tickStep previously named helpers in the task while the
entry instructions excluded helper-only edits from scoring. The new
request explicitly includes them, asks for a decision-first pass and
records separate probes in the test suite map. The mathClamp arm keeps
the required options object and type declaration. CleanPath still observes
the route path at the next handler.

Nine isolated, read-only Codex sessions (gpt-6.1-terra, low) used the
same source snapshots and tests as before. The model received candidate
sites and a review strategy. It did not receive the executable edit list,
generated examples, previous findings or scores. These are repeated blind
sessions on known projects. Multiple prompt changes prevent causal
attribution to any one instruction.

## Search independent of reports

The generator proposes edits at supplied source sites using comparison
boundaries, omitted updates, guard substitutions, fallback operations,
argument perturbations and alternate field assignments. Binding requires
one reviewed edit with the same line and resulting statement. Neither
candidate text nor model output is executed. Unbound proposals receive
no credit. A separate search evaluates every reviewed edit, including
those the generator could not propose.

The argument grids combine bounded numbers and thresholds from literal
square roots, exclusive option families, and pairs of raw and decoded
paths. Only the proposal rules are shared across projects. Each entry
still needs an input domain and an execution adapter. This is not an
estimate of coverage outside these inventories.

| Scope | Grid size | Source proposals | Bound survivors / all survivors | Bound blocked | Assertions | Protected groups after each assertion |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| tickStep | 3000 | 38 | 20/25 | 1 | 7 | 4 → 7 → 10 → 13 → 15 → 16 → 17 → 18 |
| mathClamp | 350 | 28 | 14/16 | 4 | 7 | 4 → 6 → 7 → 9 → 11 → 12 → 13 → 14 |
| CleanPath | 84 | 6 | 3/12 | 1 | 3 | 1 → 3 → 4 → 5 |

The greedy cover uses only the grids. The frozen record includes the full
search digest, selected inputs, negative controls and common witnesses.
The 17 selected assertions were also checked locally in temporary suites
with Vitest 3.2.4, AVA 5.3.1 and Go. All originals passed and all 63
edits failed after strengthening. Expected values come from the pinned
implementations and require contract review before adoption. Repeating
an assertion cannot earn additional credit.

## Reporting

The score uses the [earlier experimental formula](equivalence-panel.md)
and unchanged group inventory. Pending findings retain their deductions.
Only independently verified findings count toward report recall.
Map-only evidence, earlier verified edits and generated candidates are
separate. A pooled hit cannot establish that a new review independently
rediscovered an issue. Historical replay compares earlier inputs, original
outputs, edit identities, test failures and every changed output.

The stricter acceptance check additionally requires correct arithmetic,
common witnesses for proposed groups and no survivor missed across all
three reports and maps. It never uses the supplemented archive to pass a
review. Three tickStep groups still lack a shared assertion on the grid.

## Observations

| Scope | Recomputed scores | Experimental spread before → after | Verified report edits | Reports plus maps | With history and generation |
| --- | --- | --- | ---: | ---: | ---: |
| tickStep | 45, 70, missing | 0 → unavailable | 10/25 | 14/25 | 25/25 |
| mathClamp | 55, 85, 85 | 11.18 → 0 | 9/16 | 9/16 | 16/16 |
| CleanPath | 75, 85, 80 | 5.71 → 0 | 4/12 | 4/12 | 11/12 |

No scope passes. The third tickStep report explicitly declined to score
without a stronger contract. Its 13 verified probes contribute only to
map recall. The change of focus recovered helper evidence but lost all
nine earlier tickStep call-site hits in independent findings. Across
the three scopes the new reports independently recovered ten of 33
earlier verified edits. All 33 remain available through exact replay.
The assisted inventory covers 52 of 53 surviving edits. The remaining
CleanPath variant tests a guard comparing the initial route and URL path.

Equal experimental scores conceal different mathClamp duties across
rounds. Each CleanPath round retains a pending deduction, and the
reported duties omit two known groups. Neither result establishes stable
full diagnoses. All six generated candidates bound to test-detected
edits remain excluded. These controls cannot establish a population
false-positive rate.

### Separate checks

Two additional reviewed Go edits were selected after the reports.
Resetting the initial route and omitting the continuation both survive
the status-only test. The latter leaves the recorder at HTTP 200 even
when no downstream observation exists. The probe now records JSON null
in that case, distinct from an empty path, and rejects multiple calls.
These cases do not change the table.

Three further tickStep sessions used an explicit characterization
contract requiring preservation of observable numeric behavior. The
reports verified 14 of 25 surviving edits, including all three threshold
comparisons. Two scores were 35. One session reported incomplete coverage
and withheld the score. Its verified findings remain visible, with no
imputed score. This stronger contract is an experimental assumption
and makes no claim about the upstream API. No shipped score or guide
changes in this experiment.

## Reproduction

Run `node scripts/discovery-panel.mjs` and
`node --test scripts/discovery.test.mjs` offline. For live execution place
trusted clones named d3-array, math-clamp and chi under a common parent
with commits from the grammar95, grammar95-paired and semantic94 project
manifests. Use the previous panel's local Go and Python setup.

```sh
node scripts/discovery-panel.mjs --grid "$parent"
node scripts/discovery-panel.mjs --execute "$parent" > replay.json
cmp replay.json evals/codex/discovery96-observations.json
node scripts/discovery-panel.mjs --verify "$originalTraces"
node scripts/discovery-panel.mjs --characterize --verify "$characterTraces"
node scripts/discovery-panel.mjs --characterize --execute "$parent" > second.json
cmp second.json evals/codex/discovery96-preserved.json
"$BROOKS_PYTHON" -B scripts/discovery_followup.py "$parent" > extra.json
cmp extra.json evals/codex/discovery96-continuation.json
```

The grid command also replays the prior matrices. Original traces stay
private. For a separate opt-in collection use
`--discover "$parent" "$model"`, then
`--execute "$parent" "$newTraces"` for that run's results.

The [entry-first follow-up](entry-panel.md) compares independent passes,
checks repeated diagnoses and measures transfer to five archived scopes.
