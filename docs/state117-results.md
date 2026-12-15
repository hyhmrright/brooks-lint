# State changes and explicit separators

This development replay revisits two [previous queues](gate116-results.md).
The catalog was selected after reading the reports. It provides no independent
estimate of recall or false positives and changes no published score.

Run `node scripts/state117.mjs` for offline replay. With the previous pinned
checkouts and toolchain, append the checkout parent directory to regenerate
and compare all observations. The only edits executed are reviewed constants
in the script. Report text is used exclusively for lookup.

| Scope | Edits | Caught by scoped tests | Verified queued examples (control / checklist) | Caught examples | Still open |
| --- | ---: | ---: | ---: | ---: | ---: |
| hyperframe Flags.add | 5 | 2 | 2 / 3 | 0 | 13 |
| TanStack getFunctionNameInfo | 7 | 2 | 4 / 2 | 1 | 13 |

Counts refer to individual examples or queue entries without an edit.
One finding can supply multiple examples. A caught edit contradicts that
specific witness and leaves other witnesses to be checked separately.

- Clearing flags before raising ValueError changed three of twelve calls.
  Adding the rejected value changed four. Repeating a valid insertion while
  intersecting the set with that member lost the other member in two calls.
  The scoped tests missed all three changes.
- Three ways of forcing a dot for explicit underscore calls produced the
  same ten output differences in thirty calls. Omitted arguments remained
  unaffected. The three edits count as a single observed behavior in this
  domain. Two global replacements on underscore inputs were caught.

An exact edit needs matching inputs and both outputs. The TypeScript runner
type-checks the extracted function and runs three scoped assertions. Python
runs four selected methods. Neither runner measures the full upstream suite.
Keep unresolved reports open and freeze future probes before new collection.
