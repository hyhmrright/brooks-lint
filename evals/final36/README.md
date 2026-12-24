# Final36

[Protocol](protocol.md) · [Registration](registration.json) · [Results](abc-v1.md)

The [manifest](cases.json) identifies each PR as
`https://github.com/{repo}/pull/{pr}`, with the integrated commit and
its first parent. All four repositories are new to this series. PRs
within a repository share code. Three cache cases share a backend.

- F01–03 have two target mechanisms each. The probes save two labeled
  responses, reopen SQLite and retrieve the first request. F04 checks
  delayed mutation within one call.
- F05–18 are prospective negative controls for introduced problems.
  A base defect fixed by the patch is compatible with that definition.
- F19–36 use separate PRs and authored excerpts. The first sixteen
  contain multiple assertions. Four omit a fixture. F31 distinguishes
  independent checks from setup performed by a sibling. F35–36 have
  one assertion each. Strata describe workloads, not inferred duties.

## Reproduction

In a fresh directory pointed to by `$work`, use local clones named
[requests-cache](https://github.com/requests-cache/requests-cache),
[prettytable](https://github.com/jazzband/prettytable),
[python-slugify](https://github.com/un33k/python-slugify) and
[python-json-logger](https://github.com/madzak/python-json-logger).
Run from this checkout.

```sh
python3.11 evals/final36/build.py "$work"
python3.11 evals/final36/replay.py "$work"
python3.11 evals/final36/summary.py
```

The first two commands export and verify the source and task hashes
without importing upstream packages. PrettyTable needs a generated
version module. Both sides use the same constant.

For executable replay use trusted dependencies in `$work/dep`.
The run used CPython 3.11.18, requests 2.34.2, urllib3 2.8.1,
url-normalize 4.0.0, attrs 26.1.0, cattrs 26.2.1, platformdirs 4.16.0,
text-unidecode 1.3 and wcwidth 0.9.6. Keep upstream sources, dependencies
and kit read-only in an isolated environment with networking disabled,
no credentials and a new writable working directory per probe.
The cache probes only deserialize their own freshly written data.

Inside that environment run
`python3.11 -ISB /kit/replay.py /exports F01 current 0`.
Use base and current with index 0 for the witness, 1 for the control,
then 2 onward for individual assertions. Compare with
[observations](observations.txt). Keep these and the [key](oracle.json)
out of respondent inputs. A missing name represents unavailable data.

The [ledger](abc-v1.csv) preserves blind judgments and source audit
separately. Cached input and quarantined controls count toward costs.
Grading is excluded. Scheduling and the service alias limit replication.

## Separate supplemental controls

After challenges reduced the available negatives, six more PRs were
[frozen separately](supplement/registration.json). Use a different work
directory with [outcome](https://github.com/python-trio/outcome) and
[cattrs](https://github.com/python-attrs/cattrs), and the same commands
with `evals/final36/supplement` for build and replay. Use attrs 26.1.0
and typing-extensions 4.16.0. N03 is a documentation correction in a
Python module, so the supplement includes a low-risk path. Compare
the [supplement ledger](supplement/abc-v1.csv) separately.

To replay post-run challenges pass `challenge` in place of the index
for an ID listed in the corresponding challenges.py. F12 also accepts
`reserved`. Source controls and post-run probes have separate roles.
Only the files listed under `files` in each registration were part of
that frozen kit.
