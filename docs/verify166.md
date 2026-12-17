# Deterministic supplemental discovery

Keep #125 in draft and leave the shipped skills, scoring and strict checks
unchanged. The host explores possible omissions separately. No supplemental
group automatically earns a deduction.

## Experiment

Repeat the two [convertdate scopes](verify165.md) and add encode/httpx
(4xx and 5xx through Response.is_error) and moment/luxon (Gregorian
exceptions through DateTime.isInLeapYear). The new repositories are first
encounters for Host only. Scope selection followed inspection. The host
pinned Git commits, complete original files, line anchors, domains and
controls before collection. Only direct assertions within the stated scope
count. Luxon excludes invalid dates and uses the TypeScript grammar for an
unchanged JavaScript expression. Project code never ran.

Each arm used three isolated low-effort gpt-6.3-astra sessions per scope.
Reviewers received no host controls, prior answers or supplemental probes.
Host requested one discovery pass with independent edits allowed. Fixed
restricted the report to generated calculator substitutions. Both requested
the ordinary provisional score and separate review of shared assertions.
The collector checks the exact request, final answer and observed joint
receipt. All 24 reports passed strict replay and all 314 examples survived
the scoped controls. These checks cannot establish independent deductions
or a population false-positive rate. A fully controlled HTTP range yields
zero supplemental vectors. The historical 62/62 and clean decimal and
HTTP controls come from replay of the unchanged verify165 arm.

| Scope | Host scores | Fixed scores | Host tokens | Fixed tokens |
| --- | --- | --- | ---: | ---: |
| Romme | 55/60/55 | 80/80/80 | 802,209 | 379,527 |
| Mädler | 75/65/70 | 90/90/90 | 624,846 | 374,162 |
| HTTPX | 70/80/75 | 80/80/80 | 810,461 | 334,781 |
| Luxon | 70/80/70 | 85/85/85 | 452,625 | 366,206 |

Fixed used 1,454,676 tokens against 2,690,141 (45.9% less), or 226,936
against 252,980 after subtracting cached input (10.3% less). Cache state
varies. The two convertdate scopes used 753,689 against Separate's
1,099,749. No live rerun of the other nine projects is included.

## What survived

The host varies divisors, residue limits, Boolean operands and interval
edges. It rejects edits caught by original controls, finds the first changed
output and verifies each witness with the existing calculator. It compares
both outputs over every input in order before collapsing duplicate vectors.
The calculator classifies additions and rechecks them under their assigned
keys. Original reports remain intact. Every scope requires overlap review.

| Same-round reference | Fixed report alone | With initial probes | With extended probes |
| --- | ---: | ---: | ---: |
| Separate | 18/58 | 58/58 | 58/58 |
| Boundary | 18/51 | 51/51 | 51/51 |
| Host | 45/111 | 102/111 | 111/111 |

The inventories overlap. Never add their denominators. The initial probe
families were developed with the previous experiments and the HTTP edge
family followed inspection of the first Host responses. Nine Host vectors
were still missing. After inspection, extend the search to the next binary
period, offsets from positive controls, factors of the next period boundary,
inverted residue tests and interval limits at observed positive controls.
The 111/111 result is retrospective. Validate on unseen scopes before
adopting any change. Fixed scores rose as the report scope narrowed.
Stable scores here cannot justify dropping the separate evidence or
promoting this arm to production.

## Replay

Run `node --test scripts/verify165.test.mjs scripts/verify166.test.mjs`
and `node scripts/verify166-results.mjs`. Append `probes` to inspect
the complete host tuples grouped by route. The opt-in verify162 runner
uses arms host and fixed with supplemental under _workspace/verify166
and luxon under its js subdirectory. Each root needs pinned repositories
and locks.json from freezeReplay for its panel. The results script's
collect mode rebuilds the frozen records from private session logs.
