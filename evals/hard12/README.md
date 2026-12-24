# Hard12 · second 3.1 candidate

See the [run report](abc-v1.md), [answer ledger](abc-v1.csv),
[frozen protocol](protocol.md) and [pre-run registration](registration.json).
This is a development experiment. The underlying changes are real merged
PRs. The evaluator supplied the contracts, Python probes and excerpts.

| Review | Paired behaviors | Test | What the excerpt observes |
| --- | --- | --- | --- |
| [H01](https://github.com/pallets/click/pull/3434) | Empty and whitespace-only usage | [H03](https://github.com/pallets/click/pull/3208) | Shadowed option plus sibling |
| [H02](https://github.com/pallets/click/pull/3678) | Standard and custom help destinations | [H04](https://github.com/pallets/click/pull/3021) | Normalized prompt text |
| [H05](https://github.com/python-attrs/attrs/pull/1509) | Alias timing and generated constructor | [H07](https://github.com/python-attrs/attrs/pull/1513) | State after exceptional scope exit |
| [H06](https://github.com/python-attrs/attrs/pull/1678) | Opaque property and live proxy | [H08](https://github.com/python-attrs/attrs/pull/1165) | Named tuple reconstruction |
| [H09](https://github.com/pytest-dev/pluggy/pull/695) | Alias filtering and unhashable exclusions | [H11](https://github.com/pytest-dev/pluggy/pull/772) | Parameter rows withheld |
| [H10](https://github.com/pytest-dev/pluggy/pull/646) | Registry identity and hook removal | [H12](https://github.com/pytest-dev/pluggy/pull/844) | Static method argument suffix |

## Reproduction

Run `python3 scripts/hard12_test.py` at repository root to verify the
frozen kit offline. The registration hashes use SHA-256 over Python
`json.dumps(value, sort_keys=True).encode()`. The kit maps build.py,
cases.json, oracle.json and protocol.md to their text. Each exported
directory maps relative paths to file text. Guidance hashes follow A,
B Review, B Test, C Review, C Test. A is the quoted checklist joined
with newlines. Other arms map paths relative to skills/ for the selected
skill and _shared at the pinned revisions. The runner hash covers the
local live driver and read-only provider retained with raw evidence.

Use the [export instructions](protocol.md) to rebuild the evidence. Inside
a disposable offline sandbox without secrets, review the pinned source
and run `python3.11 replay.py OUTPUT` from this directory. This executes
third-party code. Python isolation flags alone provide no security boundary.
The [oracle](oracle.json) stores displayed Python results in default,
control, optional secondary and optional excerpt order. H11 has no
executable rows. Never expose these keys to a diagnostic session.
Live calls require separate authorization and a new registration.
