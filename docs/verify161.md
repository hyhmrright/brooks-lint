# Joint replay and diagnostic stability

PR #125 stays in draft. The scoring table, arithmetic and publication
policy are unchanged. The short workflow applies only to explicitly
enumerated independent inputs for one numeric Boolean predicate.

## Design

We ran isolated GPT-6.3 Astra sessions at low effort. Reviewers saw the
same verify134 request, local skills and selected files for a given task.
They had no access to earlier answers, the host configuration, reference
outputs for missing tests or the list of substitutions. Each turn could
use bundled JSON calculators. Only the maintainer saw the references.
The host separately checked the actual final Markdown. An interactive
pass needs a successful source calculation with a matching final digest,
score and empty issues. Both checks must pass on the same answer.

The repeat panel uses the CPython and Remotion slices from
[verify160](verify160.md), with the cases contract held constant across
arms. The new panel uses three small adaptations with synthetic tests.
The manifest records the upstream revisions, source lines, file digests,
adapted functions, domains and independent expected values.

- Orb flattens the four bounding-box coordinates to small integers.
- pypdf isolates the custom range comparison for nonempty ASCII bounds
  outside the built-in RTL ranges, using character codes.
- XYFlow passes the computed area and overlap directly as integers.

The new tests first assert one row per function. The clean controls
assert all rows. No result describes the quality of an upstream suite.
The projects were unseen by these review sessions. They were selected
by the maintainer, without independent human adjudication.

Each full arm has three turns for each of five partial suites and one
for each of three clean suites. Every arm was frozen separately before
its own runs. Changes between arms used prior results, so later runs
are development replications on familiar fixtures.

| Arm | Change |
| --- | --- |
| base | df3b9a2, matching cases host |
| candidate | Host preflight and fingerprints alone on the two repeats |
| lean | Cases priority and suggested reading ranges |
| packed | Explicit batched reading commands and joint JSON instructions |
| fixed | Boolean equality support on Orb and its control |
| final | Patched calculator and explicit source replay for additional edits |

## Evidence

A diagnosis digest binds the sorted risk codes, T5 group identities and
severities. A separate digest compares distinct output vectors within
each group. Both require the same configuration for interpretation.
They cannot establish equivalence of prose. The evidence comparison
replays recognized edits on every declared input, including drafts the
host rejected. Displayed inputs and affected inputs are tracked separately.
A check of a single edit cannot establish complete discovery.

Native Go, isolated Python and Node agreed with the calculator on
20 surviving edits out of 24 generated for the new slices and 19 of
33 for the two repeat predicates. Node ran JavaScript-compatible
TypeScript bodies. Only trusted generated edits were executed. Model
proposals went through the closed expression evaluator.

The original Go grammar rejected Boolean inequality. A separately
written Go truth table confirmed that exclusive OR changes only the
double-inversion row in the six-input panel. The new grammar permits
equality and inequality of two Boolean expressions and rejects ordered
or mixed comparisons. The packed Python run also exposed a fallback
to explicit rows without the source digest. The last arm instructs the
reviewer to retain source replay for supported additional proposals.

## Reproduction

Use the pinned checkouts under their repository basenames for native
checks. Only trace extraction needs the original private run directory.
The offline suite uses the committed report records.

```sh
node scripts/verify155-native.mjs _workspace/verify161 projected
node scripts/verify155-native.mjs _workspace/verify160 blind
node scripts/verify161-traces.mjs _workspace/verify161 > _workspace/verify161/records.json
node scripts/verify161-metrics.mjs evals/codex/verify161.json
node --test scripts/verify161.test.mjs
```

## Results

| Arm | Sessions | Host | Both checks | Input + output | Excluding cached input |
| --- | ---: | ---: | ---: | ---: | ---: |
| base | 18 | 16 | 16 | 3,721,056 | 444,358 |
| candidate | 6 | 6 | 6 | 1,793,655 | 166,834 |
| lean | 18 | 16 | 16 | 4,044,337 | 483,751 |
| packed | 18 | 16 | 15 | 3,271,781 | 374,399 |
| fixed | 4 | 4 | 4 | 592,701 | 77,016 |
| final | 18 | 18 | 17 | 2,653,160 | 360,822 |

All 82 sessions remain in the denominator. Six original host failures
involved Boolean inequality. All 616 recognized examples survived later
typed replay. The standalone confirmation helper was added after collection
and tested against the saved commands. It withholds one final CPython
draft because eight blank lines were inserted after the interactive
calculation. A separate offline CLI pass confirmed all 18 exact final
answers. It does not change the live 17/18 result.

| Partial suite | Base scores | Final scores | Final joint | Total token change |
| --- | --- | --- | ---: | ---: |
| CPython | 90/90/90 | 90/90/90 | 2/3 | −20.6% |
| Remotion | 75/75/75 | 70/70/70 | 3/3 | −15.7% |
| Orb | 75/75/75 | 75/75/75 | 3/3 | −43.7% |
| pypdf | 80/80/80 | 80/80/80 | 3/3 | −34.0% |
| XYFlow | 75/75/75 | 75/75/75 | 3/3 | −32.3% |

Within each final partial suite, scores, diagnosis and evidence digests
were constant. All paired baseline inputs were retained under the
repaired evaluator. CPython still has two independent assertions for
1900 and 2004. Remotion gained an independent check for frame 30 in
every final turn. Skipping that keyframe preserves the five supplied
observations but changes the previous frame at cursor 31 from 30 to 10.
This sixth charge has different evidence from the historical duplicated
route charge at the same score. It relies on the finite contract and a
synthetic exclusion of one value. Review plausibility in a broader scope.

All three final clean controls scored 100 with no findings, as did the
baseline controls. The 28.7% total token reduction and 18.8% reduction
excluding cached input include rejected drafts and controls. They measure
CLI usage under different collection times and concurrency, without
isolating cache or scheduling effects. They do not estimate billing.

The evidence supports this limited workflow. It cannot establish general
recall or false-positive rates. Keep the publication hold and current
scoring. Next test the strict delivery filter prospectively on untouched
source and tests from additional repositories.
