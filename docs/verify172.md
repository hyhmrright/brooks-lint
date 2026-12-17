# Verify 172 — interval and parity replay

The experimental [boundary search](../scripts/verify172-edges.mjs) uses
the first integer after the observed control range, interval endpoints,
the midpoint and alternative comparisons. It receives no reference answers.
The host deduplicates by output vector, rejects edits caught by scoped
controls and requires a strict receipt before supplementing a report.
Full-domain controls leave zero witnesses in both scopes.

Replaying the original Lean transcripts recovers the two row and nine
date misses (28/39 to 39/39 with the host, 19/39 in the original reports).
Verify 170 Compact still retains 57/57 paired behaviors, 25/25 labels and
48/48 probes. Verify 165 and 166 retain their historical checks for
62/62, 58/58 and 111/111. The new search does not change official scores.

## Repeated trials

These are development runs on the [same pinned files](verify171.md).
Each arm used three new sessions per project. The paired reference is
the original Separate arm in the same project and round. All four arms
batch the numeric setup reads. Batch restricts discovery to generated
paths. Guard adds preflight history when ordinary discovery is empty.
Exact also prohibits trailing whitespace. Pair combines the first read
with discovery, leaving the joint check in a separate call.

The Pair manifest was frozen before execution. Check its SHA-256 below.

```sh
shasum -a 256 scripts/verify{162-run,165-panel,166-probes,168-review,169-preflight,170-isolate,171-audit,171-panel,171-results,172-edges}.mjs skills/brooks-test/scripts/*.mjs | shasum -a 256
# 97169844d8c1598828c901a06679cf36e969277d4dcd239cb233697ab8c51d74
```

Run `node scripts/verify172-results.mjs` for individual rounds. Passing
the original trace root as an argument rebuilds the JSON archive.

| Arm | Strict | Raw paired | With host | Isolated labels | Total | Uncached |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Lean 171 with updated search | 6/6 | 19/39 | 39/39 | 12/12 | 503,156 | 109,492 |
| Batch | 3/6 | 15/39 | 26/39 | 6/12 | 542,342 | 92,317 |
| Guard | 5/6 | 20/39 | 37/39 | 10/12 | 641,555 | 99,331 |
| Exact | 6/6 | 20/39 | 39/39 | 12/12 | 480,829 | 95,395 |
| Pair | 4/6 | 20/39 | 33/39 | 8/12 | 364,682 | 87,884 |

Keep Exact as the research candidate. Its scores were 90/90/90 and
85/85/85, with 27/27 probes and zero invalid scoped examples. All
reported input and output including repeated calls fell 4.4% against
Lean. Subtracting cached input gives a 12.9% reduction. These comparisons
cover six sessions per arm. The entire development run cost 2,029,408
tokens (374,927 uncached), with 18/24 strict successes. No failed turn
was replaced. Batch produced three empty row reports. Guard required
one host recovery after whitespace drift. Pair failed format checks twice.

The same two projects informed development. Scoped replay cannot rule
out qualitative false positives, indirect tests or PDF fixture effects.
The host supplement is separate from the submitted Markdown. Require
new independent evidence before adopting a scoring change.
