# Behavior retention experiment

Freeze before collecting answers. Use verify134's request, balanced weights,
three isolated Codex runs per arm and pinned files in verify140-projects.
Compare 8291516 against the candidate. Repeat SSH, S2 and Hono separately
as known regressions. No answer sharing between runs.

Count a duty once per run if a single legal edit passes all scoped assertions,
changes the required output on the stated input and reports both values
correctly. Compare Webcolors lower guard, upper guard and interior result,
and Turf remainder, positive wrap, negative wrap and unwrapped return.
Group a threshold with its corresponding wrap. Track distinct evidence
separately. Review additional valid duties separately. Reject caught, invalid,
unchanged or wrongly computed examples. Leave uncertain cases pending.
Require no lost baseline hits per matched round, no extra false positives,
no pending cases and at most five points of range per project. Also compare
the sets behind tied scores. The sample cannot establish generalization.

## Observations

The 36 isolated Codex CLI answers used gpt-6.1-terra with low reasoning.
The first candidate used 7ef335d. After an incorrect baseline assertion
in the known panel, 3629af7 exposed the actual caller operands. The repeat
uses the same scopes and is a regression check, not another new holdout.
Trace verification used analyzeBlind with verify134's request and retained
incomplete reports. The committed answers omit local paths.

| Scope | 8291516 or prior verify139 | First candidate | Caller repeat |
| --- | --- | --- | --- |
| Webcolors | 85, 85, 90 | 85, 90, 90 | 90, 80, 90 |
| Turf | 90, 90, 90 | 90, 90, 90 | 90, 90, 90 |
| SSH | 85, 85, 80 | 80, 80, 80 | 80, 80, 80 |
| S2 | 55, 50, 50 | incomplete, 50, 50 | 50, 50, 50 |
| Hono | 75, 75, 75 | 70, 75, 75 | 75, 75, 75 |

The repeat matched the generated 4, 10 and 5 groups in every known
report after JSON decoding. The strict final Markdown check accepted
eight of nine against the generated groups. One SSH answer padded two
spans. The first S2 answer incorrectly treated (0+7)/7 as zero despite
correct helper outputs. The first Hono answer also supplied a separate
interior separator edit. Its disappearance remains a retention question.
Stable generated groups alone do not prove retention outside that set.

Webcolors lost the interior return in round two of the first comparison
and throughout the repeat. Two additional constant-arm mutations in the
repeat do not restore that duty. Turf retained both wrap directions but
missed remainder and unwrapped return coverage. Its final answer included
an invalid negative-line placeholder alongside a valid edit. Equal totals
do not establish equal evidence. The recall and range gates fail and
false-positive non-increase is unproven. Keep formal scoring unchanged.

The stricter header and format-only checks were added after collection.
Their results are offline checks of final text, not claims about live use.
Run `node --test scripts/verify140.test.mjs scripts/check-witness.test.mjs`.
With pinned crypto, compress and hono checkouts under one directory, run
`node scripts/verify140-native.mjs DIRECTORY | cmp - evals/codex/verify140-native.json`.
Only reviewed generated edits on pinned snippets enter Go or Node. The
TypeScript declaration is replaced with a JS signature. No model-supplied
edit is executed. Of 26 edits, 24 survived with matching first distinguishing
outputs, one SSH threshold was unchanged and one S2 return was caught.
