# Per-round retention and fresh transfer checks

Keep #125 in draft. Leave scoring, thresholds and the calculator unchanged.

## Development repeats

We reused the [verify162](verify162.md) base records, locks, full original
files, prompts, model and three isolated sessions per project. The unit of
comparison is one distinct output vector per project **and round**. Count
replayable examples even from rejected reports. A match in another round
cannot compensate for a missing vector. These are development repeats
on known failures. The denominator measures retention of observed examples,
not recall of all genuine defects.

| Arm | Strict | Paired | Largest spread | Input + output | Less cached input |
| --- | ---: | ---: | ---: | ---: | ---: |
| Historical base | 14/15 | 62/62 | 15 | 3,048,174 | 334,173 |
| Previous batch | 15/15 | 58/62 | 0 | 3,105,109 | 346,862 |
| Retain | 15/15 | 60/62 | 0 | 3,021,421 | 341,956 |
| Compact | 15/15 | 62/62 | 0 | 3,047,168 | 341,982 |

Retain made endpoint equality, powers and scaling explicit. It missed a
reflection in motion and a threshold substitution in bild. Compact checked
both independently and put the literal report separator and digest rules
in the initial read. Relative to batch, total tokens fell 1.9% and tokens
excluding cached input fell 1.4%. Compared with historical base the total
fell only 1,006 tokens and the uncached count rose 2.3%. Cache state,
concurrency and answer length vary. These counts cannot establish a
repeatable cost reduction.

| Compact project | Paired | Score in each round | Tokens |
| --- | ---: | ---: | ---: |
| TheAlgorithms/Python | 35/35 | 45 | 725,311 |
| motiondivision/motion | 7/7 | 95 | 549,086 |
| anthonynsimon/bild | 16/16 | 89 | 665,076 |
| mahmoud/boltons | 4/4 | 95 | 479,930 |
| shopspring/decimal | 0/0 | 100 | 627,765 |

Each project had a single evidence digest across the three compact runs.
The decimal control had no findings. All 99 compact examples survived
bounded replay. Neither check certifies prose or the independence of charges.

## Additional projects

The maintainer selected scopes and saw the code. Reviewers worked in
separate contexts with complete pinned Git files, original tests and no
answer key or previous report. No project code ran. The initial blind
sessions used Retain. Compact repeated both Python projects and added
one new Go project. Only first encounters count as fresh. Do not pool
these projects into the 62-vector denominator.

| Project | Arm | Strict | Scores | Tokens |
| --- | --- | ---: | --- | ---: |
| CPython | Retain | 0/3 | 80/85/90 | 1,024,921 |
| Django REST framework | Retain | 3/3 | 100/100/100 | 358,311 |
| CPython | Compact | 1/3 | 85/85/75 | 1,325,972 |
| Django REST framework | Compact | 3/3 | 100/100/100 | 475,442 |
| go-money | Compact | 1/3 | 94/94/94 | 828,419 |

- CPython tests 2000 through 2003 directly. The 1896–2004 domain
  distinguishes ordinary leap years, century exclusion and the 400-year
  override. Five drafts disagreed with the host's source grouping. Even
  the accepted report separates two changes that both admit 1900.
  Independent charges remain unresolved. Both arms had a ten-point spread.
- The four independent HTTP status inputs were all asserted. This narrow
  clean control produced no findings. Both repeated Python projects cost
  more tokens under Compact.
- In go-money the negative amount bypasses the fallback. The AST rejects
  the blank line between the guard and fallback. Before collecting any Go
  reviews we limited mutation to line 40 and required tracing all three
  original assertions. Two drafts passed host replay without a matching
  observed joint receipt. Neither counts as strict.

All 85 additional examples replayed. First encounters passed 4/9 strict
checks. Compact passed 5/9 on the expanded panel and 20/24 including the
development repeats. These outcomes preclude promotion. Adjudicate shared
obligations independently and verify final delivery on new projects before
reconsidering the scoring system.

## Replay

Run the offline report and tests from the checkout.

```sh
node scripts/verify163-results.mjs
node --test scripts/verify163.test.mjs
```

The fixture stores every answer, usage, trace hash, recognized checks and
frozen locks. The [previous protocol](verify162.md) describes limitations
of trace extraction and live collection. The runner accepts an optional
third argument of holdouts or expanded. The collector takes the development
and fresh evidence directories, with extended under second in the latter.
The SHA-256 of the Retain SKILL.md was
`8618d26bf8a08204129cc5b8a6ea3c540e8ecd4efec50ac2fb5ef719626aee3f`.
Compact uses the committed skill. Keep original traces private.
