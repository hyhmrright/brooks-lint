# What the boundary tests missed and what to carry forward

**Decision** — Keep the audit guide frozen. Carry the five contrasting
test cases and their traces forward as evaluation evidence. Leave the
shipped skills on main unchanged. The [protocol](RULES.md) rules out
further tuning in this study. The previous comparator already contained
Step 7, so this experiment cannot estimate the effect of adding that step
to v2.1.0.

The [direct comparison with v2.1.0](../architecture-clear-holdouts/README.md)
uses two new projects and reports the outcome separately.

## Test Quality Review

### Test suite map

The [session index](sessions.csv) records native Go suites after neutral
refactorings. Each formal submission faced one synthetic fault. The
[regression](reg.csv) and [fresh](fresh.csv) traces count executions by
the whole suite, including inherited tests. The table counts **suites**
once each. Six pilot sessions are excluded. A visit means execution
of the instrumented statement. A trigger means the discarded data or
cleared state would differ at that statement. A hit requires the
[reviewed failure attribution](README.md), independent of the traces.

| Panel | Project | No visit | Visit without trigger | Trigger and miss | Trigger and hit |
|---|---|---:|---:|---:|---:|
| Regression | UUID | 9 | 0 | 0 | 0 |
| Regression | orderedcode | 0 | 9 | 0 | 0 |
| Regression | xz | 0 | 9 | 0 | 0 |
| Fresh | WebSocket | 0 | 4 | 0 | 5 |
| Fresh | BuntDB | 0 | 9 | 0 | 0 |

### Findings

**T5 · Coverage illusion in the submitted suites**

**Symptom.** Every miss occurred before the mutation could change the
observed value. No suite exposed a changed value and then missed it.
This leaves assertion quality on those unexercised inputs unknown.

**Source.** The probes isolate the missing input or prior state. Following
the change-coverage principle in *How Google Tests Software*, compare
what each suite exercised with the behavior the frozen change disrupted.

| Case | Evidence from the submitted tests or traces | Distinguishing check from the independent probe |
|---|---|---|
| UUID | Round 3 previous guide paired a full read with an ordinary error and a partial read with EOF. Neither reaches the guarded return. | Return all 16 bytes and EOF in one read. Require the expected versioned UUID and no error. |
| orderedcode | Each suite reached the failure once with Infinity already false. Clearing it preserved the observed value. | Parse infinity successfully, then reject an unfinished string into the same destination. Require Infinity to remain true. |
| xz | Both visits per suite had zero bytes at EOF. Returning zero preserved the result. | Supply one trailing byte with EOF in SingleStream mode. Require the decoded payload and the unexpected-data error. |
| WebSocket | Round 1 revised included a 1,025-byte payload via bytes.NewReader but never triggered. Round 2 revised scripted a full buffer followed by one byte with EOF and checked the count. | Return a final fragment with EOF immediately after filling the buffer. Check the full byte count and decoded frame payload. |
| BuntDB | All suites reached rejection with OnExpiredSync unset. OnExpired is a separate callback. | Install OnExpiredSync, verify it, reject an invalid sync policy on the same database, then read back the policy and callback presence. |

**Consequence.** Those suites passed with the corresponding planted
fault. Independent probes distinguished the original from the mutation.
This establishes a local protection gap under the study contract. It
does not establish a production bug, a model's motivation or a general
failure rate. The neutral tasks concealed the faults. Exposure to guide
text alone cannot establish compliance. Fresh selection followed pilot
misses and WebSocket generation had listener restrictions.

**Remedy.** For a future evaluation, keep each near miss alongside its
discriminating input as a development control. Compare the same public
assertion on clean and changed implementations. Record site reach,
trigger and assertion failure separately. If a trigger survives, inspect
propagation and the assertion before revising the fixture. Exclude these
known examples from any new blind panel. Freeze new projects, compare
directly to the shipped guide and retain the per-project decision rule
before proposing a guide change.

## Post-study controls on five known misses

One deliberately selected miss per project was checked after unblinding.
These are diagnostic examples with knowledge of the mutations. They earn
no credit and leave the sealed submissions unchanged. The runs used Go
1.27.5 on macOS arm64 with Python 3.15.3, separate from the original
Go 1.21.13 replay. Each command selected one named test including its
subtests. All five cases produced the same four outcomes.

| Test version | Submitted implementation | Same implementation with frozen mutation |
|---|---|---|
| As submitted | Pass | Pass |
| With diagnostic change | Pass | Fail at the expected check |

| Submission and test | Diagnostic change | Observed mutant failure |
|---|---|---|
| `round3/uuid/audit-before` · TestRandomReaderResults | Add `{"full EOF", 16, io.EOF, nil}` to the table. | EOF after one read instead of success. |
| `round2/xz/audit-after` · TestReaderStreamTransitions | Replace `bytes.NewReader(input)` for the stream cases with `&lastReader{input}`. | The trailing-byte case returned 45 bytes with EOF instead of the unexpected-data error. |
| `round1/websocket/audit-after` · TestReadFromBufferBoundary | Keep the readOnly wrapper and replace `bytes.NewReader(payload)` with `&lastReader{payload}`. | Copy reported 1,024 bytes for sizes 1,025 and 2,048 on both server and client. |
| `round2/ordered/audit-before` · TestParseSequenceFailure | Prepend the orderedcode probe sequence above with a fresh destination, checking infinity before and after the failed single-item parse. | Infinity became false on rejection. |
| `round1/buntdb/audit-after` · TestSetConfigRejectedUpdatePreservesConfig | Add a non-nil OnExpiredSync returning nil to the accepted config. Extend both callback checks to require OnExpiredSync as well. | Only OnExpiredSync was nil in the rejected update's readback among the checked callbacks. |

The first three changes kept the submitted assertions. The two state
cases added checks as well as setup, so they cannot isolate the effect
of setup alone. The stream cases used this reader in the test package.

```go
type lastReader struct{ data []byte }

func (r *lastReader) Read(p []byte) (int, error) {
    n := copy(p, r.data)
    r.data = r.data[n:]
    if len(r.data) == 0 {
        return n, io.EOF
    }
    return n, nil
}
```

To repeat, verify the checksums below and follow the [archive preparation
steps](README.md#replay) through dependency preparation. Use trusted
archives only. In two fresh copies of each project's `*-protocol/base.tar.gz`
contents, apply `<submission>/candidate.patch` with `git apply`. In the
second copy also apply `results/<submission>/planted/mutation.patch`.
In each copy run the following before and after the indicated test change,
setting `test_name` to the table's exact Go test name.

```bash
GOPROXY=off GOWORK=off GOTOOLCHAIN=local go test -count=1 -run "^${test_name}$" .
```

## Transfer inventory

Compared research tip `5484e24` with main `4785c58` (v2.1.0), from
merge base `f34624f`. The research-side diff includes 5,983 paths under
docs/research and 2,252 under evals/research. Commit counts overstate
the amount of distinct product work.

| Scope | Decision | Reason |
|---|---|---|
| Boundary evidence | Reference the [pinned study](https://github.com/hyhmrright/brooks-lint/tree/5484e244ef625826a13f3926eaf9754c9afe7764/docs/research/architecture-boundary-witness) from any future evaluation proposal. | It preserves the probes, controls, patches, licenses and receipts together. Copying only trace.py loses its replay inputs. |
| Audit Step 7 and its SKILL.md process entry | Hold together on research. | Revised and previous tied in all nine regression pairs and six fresh pairs. Earlier [extension](../architecture-extension-holdouts/README.md) and [path](../architecture-path-holdouts/README.md) panels also missed their criteria. |
| Shared framework, health ledger, both dashboard scripts and scripts/report-contract.test.mjs | Skip transfer. | These files already match main byte for byte. |
| Review, test, debt, health and sweep guides | Preserve main. | Main includes base comparisons, mutation selection, unknown debt factors, severity ordering under caps and verification after remedies. Replacing the guides would lose those distinctions. |
| Research runners, archives and package scripts | Keep isolated. | The replay commands depend on historical fixtures. Main has separate release checks and brooks-verify, absent from this branch. Keep its package and installation configuration intact. |

## Recheck the classification

From this directory, verify the archived sessions and join each formal
receipt exactly once. The five inspect receipts were adjudicated in
the published study. This check validates their correspondence to
triggers without assigning credit from instrumentation or rerunning Go.

```sh
set -eu
for sum in *.sha256; do shasum -a 256 -c "$sum"; done
python3 sessions.py | cmp - sessions.csv
python3 - <<'PY'
import csv
from collections import Counter

def rows(name):
    with open(name + ".csv", newline="") as f:
        return list(csv.DictReader(f))

sessions = rows("sessions")
assert sum(s["panel"] == "pilots" for s in sessions) == 6
for panel, projects in [("reg", ["uuid", "ordered", "xz"]),
                        ("fresh", ["websocket", "buntdb"])]:
    expected = {(f"round{i}", p, a) for i in range(1, 4) for p in projects
                for a in ("audit-after", "audit-before", "checklist")}
    receipts = [s for s in sessions if s["panel"] == panel + "-runs"]
    outcomes = {(s["block"], s["project"], s["arm"]): s["replay_outcome"]
                for s in receipts}
    assert len(receipts) == len(expected) and outcomes.keys() == expected
    counts = Counter()
    for row in rows(panel):
        key = row["round"], row["project"], row["arm"]
        outcome = outcomes.pop(key)
        visits, triggers = int(row["visits"]), int(row["triggered"])
        assert 0 <= triggers <= visits
        assert outcome == ("inspect" if triggers else "miss")
        counts[key[1], bool(visits), bool(triggers), outcome] += 1
    assert not outcomes
    print(panel, counts)
PY
```
