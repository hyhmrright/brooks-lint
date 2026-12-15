# Does assertion cross-checking stabilize independent test reviews?

Commit `ce0e6b7` froze the revised brooks-test entry point and guide, the
additional project, its measurements and the comparison before collection.
The control is the preceding draft `2603397`. Both arms start fresh, including
on repeated projects. Each receives the same source, scope, contract and
unguided request from `gate115-design.mjs`. No previous reports, answers,
mutations or test verdicts are supplied. Each arm uses three isolated
read-only gpt-6.1-terra sessions per project at low effort. This measures
unaided discovery. Retaining earlier evidence when available is a separate
workflow and cannot earn credit for unaided hits.

The first three scopes and inventories match [the previous experiment](verify126.md).
The fourth covers the complete TestIndex and its helper from
valyala/bytebufferpool. It checks the bucket for sizes up to and just above
the cap. The new finite domain also includes higher buckets. An accidental
decrement instead of saturation still gives 19 when the index reaches 20.
At 21 it gives 20, which violates the cap. The frozen runner measures 22
trusted edits of index against the original assertions and an independent
bucket calculation. Two native runs agreed byte for byte.

Use a trusted bytebufferpool clone under the directory named by `clones`
with the pinned commit available. Replay on a 64-bit Go host.

```sh
node scripts/verify127-native.mjs "$clones" > "$clones/replay.json"
cmp "$clones/replay.json" evals/codex/verify127-native.json
node --test scripts/verify127.test.mjs
node scripts/verify127-results.mjs
node scripts/verify127-results.mjs --retest
```

The results script accepts `--traces <private-run-directory>` to verify
trace hashes, guide text, answers and completed turns. The previous gate
and evidence identities apply without changing production scoring. Unknown
edits stay pending. Neither a matching score nor a shared source line
establishes matching diagnoses. A measured effect describes changed outputs
on the finite domain. It need not correspond to a separate report finding.

## What the first revision missed

The first revision separated the four S2 cutoffs from the four band
values in each run. Its last report also charged each direction of each
cutoff separately. The first report incorrectly predicted that row zero
failed on the original source. Although the helper returns zero, the
caller adds (0 + 7) / 7, so the total is 1. Changing the guard to n < 0
gives 2 and the existing assertion catches it. The frozen catalog had
left this claim pending. A separate Go replay confirmed the false positive.

The follow-up at `3dd7ec2` asks for an explicit baseline through the full
caller and checks for a shared rule before splitting examples. The two
Skill files were copied from the pinned follow-up snapshot used for 12
additional sessions. This comparison reuses the original 12 controls.
It is a retest on known cases, with no new holdout after the first
revision. Both revisions used the same thresholds and inventories.

For a separate check of the S2 examples run
`node scripts/verify127-s2.mjs "$clones"` with the pinned compress checkout.
The rows show the changed line, whether the test caught it, and changed
outputs indexed by the zero-based domain in verify126-design.mjs. Only
manually reviewed edits enter Go. Six alternative spellings of shifted
cutoffs produce the same effects as measured edits. The extra evidence
does not change the frozen results.

Both revisions also made the same error in SSH. With length 32767 and
limit 32768, the changed predicate becomes 32767 > 32767. It stays false,
so both versions return 32767. This unsupported example counts against
verification even though the primary score calculation is correct.

## Results

All 36 session traces matched their designated guide and all reported
totals matched balanced deductions. Scores are in collection order.
Stable counts are intersections across three runs. Union counts include
effects seen in any run. Counts use the frozen catalog throughout.

| Scope | Control scores | First revision | Follow-up | Stable / union, control → first → follow-up |
| --- | --- | --- | --- | --- |
| Snappy | 85, 75, 80 | 75, 75, 80 | 85, 85, 80 | 3/3 → 0/3 → 2/3 |
| SSH | 75, 85, 85 | 85, 80, 75 | 80, 75, 75 | 0/3 → 0/2 → 0/6 |
| S2 | 70, 55, 75 | 50, 55, 30 | 55, 60, 60 | 1/13 → 8/10 → 5/9 |
| Bytebufferpool | 90, 90, 90 | 75, 85, 80 | 95, 90, 90 | 0/2 → 0/1 → 0/1 |

All four follow-up spreads were five points. None passed the full gate.
S2 separated all four transitions and four values in each run. Its two
60s agreed on measured effects, as did Snappy's two 85s. The three S2
cutoffs with different spacing in run one were confirmed separately.
Four control effects were missing from the S2 union and one from the
buffer pool. A previously stable effect ceased to be stable in both
Snappy and S2. The two SSH 75s and two buffer pool 90s differed in
measured effects. The same SSH error in rounds two and three used
different spacing, leaving one rejected and the other pending in the
frozen check. A total of 14 follow-up findings remained pending.
Evidence therefore does not support unchanged recall or false-positive
rates. Keep the draft open and the production score unchanged.
