# Verify 173 — three multi-input Go decisions

[Exact 172](verify172.md) remains frozen at
`11b915fc287994272a6c5bc3ae0ff63cf73c9285`. Its published manifest
reproduced before collection. The historical offline gates still cover
62/62, 58/58, 111/111, 48/48 and 39/39. These are separate replay
comparisons. The last includes host evidence, with 20/39 in Exact's
own reports.

## Collection

The [panel](../evals/codex/verify173-projects.json) pins six complete files
by revision and SHA-256. None of the three repositories appeared in the
earlier tracked panels. Each ephemeral session received one original source
file, its original test file and the frozen skill tree. Reviewers had no
prior transcripts, other sessions, expected scores or reference vector list.
This was assisted static review. The prompt disclosed a target, ordered
domain, scoped controls and sometimes one preflight edit. Repository novelty
cannot establish model unfamiliarity.

| Project | Scope and interpretation | Distinct reference behaviors |
| --- | --- | ---: |
| [Prometheus](https://github.com/prometheus/prometheus/blob/032e10b20723050d460ef9c273c4321e5af207b5/promql/promqltest/testdata/start_timestamps.test#L722-L752) | Delay, sentinel and equality conditions for overlap warnings. Protect both adjacent pairs even when a bypass or an earlier warning hides one. | 2 |
| [Loki](https://github.com/grafana/loki/blob/4e431083a6db00ccaadeb6f6bb7aaf74538b8594/pkg/dataobj/metadata/region_test.go#L108-L130) | Header, reordered sections and empty sections. Trace layout conversion and check signed spans at the helper. | 10 |
| [go-ethereum](https://github.com/ethereum/go-ethereum/blob/07542c4ae37eb2f42d2dfc441df709d5010765f1/eth/downloader/downloader_test.go#L680-L705) | Announced peer table after the 64-block allowance. Unannounced peers and saturation are outside this scope. | 3 |

The old supplemental search accepts one Python or TypeScript parameter.
The [Go adapter](../scripts/verify173-panel.mjs) keeps the Exact prompt and
the usual generated paths. It tries zero-value conditions for each argument
and deduplicates by original and changed outputs across the ordered domain.
The Exact arm receives one surviving extra edit only when ordinary paths
are empty (peer range). Short also takes the first extra edit when paths
exist, batches discovery with reads and requests shorter literal substitutions.
The denominator is the same finite search in both arms. This measures
transfer into the report, with no credit for host additions. It cannot
estimate recall over all possible faults or count independent business duties.

Each arm runs three rounds on each project with gpt-6.3-astra at low effort.
Exact and Short share an interleaved schedule. After observing two failed
joint checks in the first Short Loki session, we froze a separate
[Anchor development arm](../scripts/verify173-anchors.mjs) on the same
files. It supplies numbered read ranges and unique replacement strings
checked against the full edited line. It overlaps later blind runs in
wall time and has no independent holdout status.

## Results

| Arm | Strict | Body | Wider catches | Joint calls | All tokens | Uncached |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Exact with Go adapter | 9/9 | 33/45 | 15 | 13 | 991,849 | 150,846 |
| Short | 9/9 | 36/45 | 15 | 13 | 961,943 | 159,928 |
| Anchor (development) | 8/9 | 27/45 | 10 | 9 | 717,344 | 116,148 |
| Retry (development) | 9/9 | 36/45 | 15 | 10 | 775,090 | 125,600 |

Short gained one distinct Loki behavior in each round. Its overall usage
fell 3.0% while uncached usage **rose 6.0%**, so it fails the joint cost
target. The denominator repeats 15 behaviors three times. Only the three
repositories are independent. The improvement is concentrated in one
repository and comes from transferring an extra preflight edit into the
body. The original 39-event comparison uses a different reference set.

Anchor lost the third Loki report. The reviewer copied the literal
`Input=` prefix into the calculator and the joint check rejected the header.
The unverified final has no score. All 111,406 tokens remain charged.
Its smaller wider-control count reflects the missing report.

Retry removes the prefix and permits correction before submission.
Its nine fresh sessions ran together after the failure. They use the
same projects and read hints as Anchor. They cannot replace failed
sessions or serve as another independent panel.

Freeze Retry for the next independent trial. Its manifest SHA-256 is
`1cd32b04e99a1c5a92ac4696a47183c7be01ab17ad521aeca1634e8923e1aa69`.
Against Exact on this panel, total tokens fell 21.9% and uncached tokens
fell 16.7%. All nine reports passed strictly, including one repeated joint
call. All arms had zero invalid scoped examples. Retry scored 90, 60 and
95 in every round. Exact scored 90, 65 and 95/95/99 respectively. The
largest within-project difference among scored reports was five points.
The additional Loki group shares a remedy with other edits. Its five-point
deduction needs independent review before any change to scoring.
Require fresh projects and broader caller coverage before adoption.

Across all four arms, 35/36 sessions passed strictly. The full experiment
used 3,446,226 tokens, including 552,522 uncached.

Counts include all command retries in each turn. Total is reported input
plus output. Uncached subtracts cached input once. Cache state was not
controlled. Strict requires a successful joint calculator call tied to the
exact final Markdown, matching groups and score. A recovered draft receives
zero delivered credit. Official scoring and shipped skills stay unchanged.

## Scope challenge

The two Loki subtests exercise four positive spans. The same file also
contains [rejection tests](https://github.com/grafana/loki/blob/4e431083a6db00ccaadeb6f6bb7aaf74538b8594/pkg/dataobj/metadata/region_test.go#L132-L151).
Four additional inputs map to (-1,10), (8,-1), (108,200) and (308,1)
for a 200-byte region. The MaxInt64 case exceeds exact calculator range.
Accepting any of the four spans would lead to an invalid slice. These
controls eliminate five of ten reference behaviors. Reporting the local
findings as suite-wide gaps would therefore overstate the evidence.
Full-domain controls remove every witness in all three projects.
Some reports found no production peer caller in the supplied files.
The full checkout has one in
[fetchers_concurrent.go:202](https://github.com/ethereum/go-ethereum/blob/07542c4ae37eb2f42d2dfc441df709d5010765f1/eth/downloader/fetchers_concurrent.go#L202).
No qualitative false-positive rate or end-to-end production coverage
can be inferred from calculator acceptance.

## Reproduction

Run `node scripts/verify173-results.mjs` offline. For an authorized live
repeat, put the three checkouts containing the pinned commits under a new
ignored directory using repository basenames. The runner reads Git objects
and verifies file hashes and target text before creating sessions.
Run `node scripts/verify173-run.mjs ROOT freeze` then replace `freeze`
with `live`. Repeat both with the additional argument `development`, then again with `retry`.
Run `node scripts/verify173-results.mjs ROOT` to export the compact archive.
The original manifest digests are pinned in the collector. It requires all
36 distinct completed traces. Never replace failed trials with fresh runs.
