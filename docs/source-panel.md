# Automatic source grouping and independent reviews

Each project contributes one new entry. The nine isolated Codex reviews
(gpt-6.1-terra, low reasoning) received pinned source and test files,
a named scope and source-derived line numbers. The requests covered T1–T6.
They excluded mutation plans, outcomes and earlier reports. The review scope
in Django covers TestISODurationString only. Other tests provide context.

| Entry | Balanced scores | Spread |
| --- | --- | ---: |
| Go Clamp | 85, 90, 85 | 5 |
| Python duration_iso_string | 65, 70, 80 | 15 |
| TypeScript clamp | 80, 80, 75 | 5 |

All nine scores matched the parsed severities. Equal totals hide disagreement.
The first two TypeScript reviews both scored 80 and flagged equal bounds,
but only the first flagged fractional truncation. All three flagged equal
bounds. Two Python reviews proposed a sign change for zero. The other
identified a different zero-duration failure. The probes below verify
specific changes only. No overall precision estimate follows from this panel.

## Experimental protection rates

The planner extracts candidate obligations from guards and TypeScript
Math.min and Math.max calls. A source digest, entry, byte offset, kind and
expression identify a site. Both forced outcomes share a guard. A strict
comparison relaxed to include equality joins the innermost enclosing guard.
One escaping change defeats protection for that site. Separate extrema on
one line remain distinct. A site can still implement multiple promises.

The initial plan had 12 changes across seven sites. After seeing first-round
reports we added four equality changes. This is a retrospective challenge.
The original results are recovered by removing just those changes and
verifying the original archive hash. Both plans ran twice with identical
serialized results. The normalized rate counts fully detected sites once.

| Scope | Initial | With equality | All domain assertions |
| --- | ---: | ---: | ---: |
| samber/lo Clamp | 2/2 | withheld | withheld |
| django/django duration_iso_string | 2/2 | 1/2 | 2/2 |
| denoland/std clamp | 3/3 | 2/3 | 3/3 |

- Go used the extracted function with the standard cmp.Ordered constraint
  and integer inputs. Neither equality edit changed any of 18 outputs.
  Both sites remain unresolved. This says nothing about other types or faults.
- Python produced a leading minus for zero when the sign check included
  equality. Four original examples missed this. Seven inputs include zero
  and both signs of one microsecond.
- TypeScript threw RangeError for equal bounds when the guard used >=.
  The 19 rows include four transcribed upstream cases and finite integer
  probes. Signed zero, NaN and infinities are outside this replay.

The runner executes implementations and replays selected input/output
assertions (three Go, four Python, four TypeScript). It does not run full
upstream suites. Numeric results use the middle sorted value for ordered
bounds. Duration expectations are explicit strings. Invalid bounds check
only the exception class. Complete detection on these domains leaves
unmodeled behavior open.

Repeating selected assertions twenty times gave identical results. Fitting
assertions greedily to initial differences also scored 100% everywhere
on that plan. The fitted controls missed both observable equality changes.
Thus a known probe set is easy to fit. Additional independent cases matter.
The file pins reject changed detections and deleted failures given a trusted
reference. They cannot prevent biased input selection or a replaced reference.
Keep these rates separate from the standard Health Score.

## Replay

Run `node scripts/source-panel.mjs` offline. With local raw traces append
`--verify DIR`. For fresh opt-in sessions append `--discover PARENT MODEL`.
PARENT contains repositories named lo, django and std with the commits
in evals/codex/source-projects.json available to git show.

For opt-in execution of the reviewed revisions, run the following twice,
once without the final flag for the initial plan. Use an isolated environment
with trusted tools. The original runs used Go 1.27.5, Python 3.15.3, Deno
2.9.9, Node 26.15.0 and the TypeScript 5.9.3 parser.

```sh
node scripts/run-source.mjs PARENT /absolute/path/to/typescript --boundaries
```

See [Python outcome challenges](outcome-panel.md) for the prospective follow-up.
