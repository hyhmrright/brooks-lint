# TypeScript decisions and blind review

Six isolated gpt-6.1-terra sessions (low reasoning) reviewed the pinned
implementation and tests across T1–T6. Three repeated the URL scope from
[entry replay](entry-replay.md). Three reviewed the previously unused
`blakeembrey/change-case` entry `noCase`. Each session saw line numbers,
a request to pair promises with source decisions and an arithmetic reminder.
The new scope used manually selected lines 86 and 89. Sessions received no
test results, mutations or other answers. All six local traces matched.

| Entry | Balanced scores | Spread | Finding counts |
| --- | --- | ---: | --- |
| withoutTrailingSlash | 60, 70, 70 | 10 | 8, 6, 6 |
| noCase | 75, 69, 80 | 11 | 5, 7, 4 |

All printed totals agreed with the scorer. The preceding URL spread was
15. The two 70s disagree about empty queries, fragments and root handling.
All three new URL reviews identified explicit false, ordinary path removal,
first fragment selection and repeated query delimiters. Three rounds and
a bundled prompt change cannot establish a causal improvement.

## Native comparison

The previous effects generator emitted no edits for `noCase`. Its join
argument uses a nullish fallback. The new rule removes each operand in
turn and changes the operator to logical OR. TypeScript checked each variant.
The independent expected values use four lists of words and four options
(absent, empty, hyphen and double colon). Null in the recorded domain means
an omitted option. The initial domain had three lists. We added Test String
after observing that literal in the reports to replay their exact example.
This is a retrospective match. The earlier FooBar witness had the same effect.

| Change | Failed upstream tests out of 21 | Failed with one extra assertion out of 22 |
| --- | ---: | ---: |
| Drop the fallback | 13 | 13 |
| Ignore the supplied delimiter | 14 | 15 |
| Use logical OR | 0 | 1 |

The new assertion expects `foobar` from FooBar with an empty delimiter.
Both baselines pass. All three reports also predict that Test String changes
from `teststring` to `test string` with that option. The offline matcher
checks literal operator tokens, call and ordered output tokens against
a surviving change. It cannot interpret prose or certify the whole finding.
No other claims were adjudicated by this matcher.

Two runs per suite produced byte-identical records. The upstream suite
detects two of three distinguishing signatures. Under the retrospective
partition in `evals/codex/decision-mappings.json`, honoring an explicit
delimiter includes empty values. That decision fails if either change
escapes. The default is protected, yielding 1/2 decisions upstream and
2/2 with the extra test. Separating empty and nonempty overrides would
yield 2/3 upstream. The pin prevents silent remapping after review. It
cannot establish the unique correct denominator.

On the reused URL evidence, 17 decisions are protected, one escapes and
two remain unknown. One rejected edit also remains visible. The decision
rate is withheld. These experiments leave the Health Score unchanged.

## Reproduction

Run `node scripts/decision-panel.mjs` offline. Use `--verify TRACE_DIRECTORY`
for the original private traces or `--discover PARENT MODEL` for a new
authenticated review with both pinned Git repositories under PARENT.
The repository names and file hashes are in `evals/codex/decision-projects.json`.

Native runs execute reviewed upstream code in temporary directories.
Use Node 26.15.0 and a trusted TOOLS directory containing TypeScript 5.9.3
and Vitest 3.2.4 under node_modules. Run
`node scripts/run-decision.mjs PARENT TOOLS` and repeat with `--strengthened`.
Compare stdout with decision-effects.json and decision-strengthened.json
respectively. For the optional AST unit test set BROOKS_TEST_TYPESCRIPT to
the absolute TypeScript package directory.

See [automatic source grouping](source-panel.md) for the three-language follow-up.
