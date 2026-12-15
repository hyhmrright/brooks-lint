# Go evidence replay and blind comparison

The [decision protocol](verify124.md), reports' input hashes, native outcomes
and both prompts were frozen at `52b52df` before collection. Each arm used
three separate read-only Codex sessions per project with gpt-6.1-terra at low
reasoning effort. The collector retried sessions with transport errors.
Only complete traces with a recorded skill read count. Raw traces stay local.

## Independent comparison

The 61 frozen substitutions covered 14 distinct surviving classes on Snappy
and eight on KSUID. A repeat native run was byte-identical. All twelve
accepted traces matched their final answers and prompt hashes. Four initial
sessions reported routing reconnects and were excluded before scoring.

| Project | Prompt | Raw scores | Spread | Stable / union | Pending findings | Rejected tuples |
|---|---|---|---:|---:|---:|---:|
| Snappy | Previous | 80, 75, 85 | 10 | 1 / 1 | 9 | 0 |
| Snappy | Partition pass | 70, 60, 85 | 25 | 0 / 3 | 13 | 1 |
| KSUID | Previous | 79, 85, 80 | 6 | 0 / 0 | 11 | 0 |
| KSUID | Partition pass | 75, 80, 75 | 5 | 0 / 0 | 14 | 0 |

Both projects failed. Zero verified KSUID classes reflects an input format
mismatch. Reports encoded a single method receiver as a nested pair.
The raw tie in rounds one and three included unresolved text. Neither arm
settled any frozen evidence score. Correct score arithmetic did not prevent
unstable discovery.

## Separate post-collection replay

We reviewed 28 additional literal substitutions, accepted a single KSUID
receiver wrapper and stripped exact unchanged Snappy context from one-line
changes. The extended catalog is conditioned on both arms' answers. Its
counts cannot establish independent recall or precision.

| Project | Prompt | Stable / union | Pending findings | Rejected tuples | Experimental scores |
|---|---|---:|---:|---:|---|
| Snappy | Previous | 3 / 6 | 0 | 1 | 90, 90, 90 |
| Snappy | Partition pass | 1 / 14 | 0 | 3 | 85, 85, 90 |
| KSUID | Previous | 0 / 9 | 5 | 0 | 84, pending, pending |
| KSUID | Partition pass | 2 / 8 | 0 | 9 | 90, 85, 85 |

Five KSUID continuations still require review. The candidate had nine
incorrect KSUID output claims. For example, changing the increment to
`1+u[1]%3` leaves the high word zero for payload 1. The result is 2,
although the report predicted 3. On Snappy the candidate had two tuples
caught by the test and one incorrect output. Rejected tuples never receive
credit and block acceptance even when a diagnostic score can be computed.
Both candidate score series still have a tie with different verified classes.
Keep the prompt experimental and production scoring unchanged.

## Earlier projects

The nine reviewed additions on groupcache and MySQL were selected after
seeing those reports. Recompiling the original 42 edits reproduced all their
outcomes. Rechecking the earlier verified spans against the larger catalog
preserved every direct hit in its original round. The replay also binds a
second inline input and output pair to a verified edit only when replay
confirms both values. This covers structured code spans, not arbitrary prose.

Pending findings fell from 8 to 2 on groupcache and 9 to 0 on MySQL.
The hash-minus-one edit failed TestHashing. Its secondary witness remains
unresolved, as does a separate table of inline mappings. A rejected edit
and an unresolved finding can overlap.

MySQL had four stable classes among seven observed across the three reports.
All three experimental scores were 90. Each pair disagreed on the behavior
of the width guard. Losing a class and gaining another cannot be detected
by comparing duty counts alone.

## Reproduction

Run `node scripts/verify124-results.mjs` for the pinned comparison, separate
post-collection analysis and historical replay. Pass a private evidence
directory containing baseline/blind and candidate/blind to check trace
digests, guide reads and final answers. For native replay, place repositories
under their base names at the pinned commits in a common directory. Use a
64-bit Go toolchain and compare each output against its namesake JSON.

```sh
node scripts/verify124-native.mjs "$repos" > verify124-native.json
node scripts/verify124-native.mjs "$repos" --supplement > verify124-supplement.json
node scripts/verify124-replay-native.mjs "$repos" > verify124-replay.json
```

Only reviewed literal substitutions are compiled. A passing scoped test
establishes survival on that test alone. The finite grid can miss other
distinctions. No autonomous recall estimate applies to the whole repositories.
