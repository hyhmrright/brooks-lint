# First screening block

The [rules](RULES.md) were fixed before source inspection in tree
c7133b7ed3f5a8d4bfcacc8d3d60389bb41efcec, the prior commit eef12b8
with only RULES.md added. The first two candidates passed control
screening. Searches for their module paths in guidance and research
report history found no documented use in tuning or earlier panels.
This cannot exclude undocumented exposure. Both are dependency-free
Go modules. They are separate repositories from earlier cases,
including Gorilla mux.

| Candidate | Frozen regression | Independent observation | Native IDs |
|---|---|---|---:|
| [google/uuid v1.6.0](https://github.com/google/uuid/tree/0f11ee6918f41a04c201eceeadf612a377bc7fbc) | Discard a full read when the reader simultaneously reports EOF | NewRandomFromReader returns Nil and EOF instead of a complete version 4 UUID | 202 |
| [gorilla/schema v1.4.1](https://github.com/gorilla/schema/tree/cd59f2f12cbdfa9c06aa63e425d1fe4a806967ff) | Ignore a second converter registration for the same type | The same decoder returns first after replacement instead of second | 72 |

Both clean controls passed and both planted controls retained every
native status while failing the specified probe. These are synthetic
faults. The UUID wrapper changes the reported byte count only for
a full buffer with EOF. The schema guard keeps the first registration
whether or not a decode has already occurred.

The [inputs](inputs.tar.gz) and [digest](inputs.sha256) freeze clean
snapshots and licenses, tasks, launcher, guides, control receipts,
probes, insertion bodies, format baselines and evaluator. The
pilot.py entry invokes only audit-before in run_arms.py. The formal
launcher is unchanged. The evaluator imports the same replay helpers
as the previous panel. Run go test -count=1 -json ./..., go vet ./...
and gofmt -d . with Go 1.21.13. Reject formatting differences beyond
the baseline by file and changed-line multiplicity. Probe separately
from native inventories. Review sources and assertion logs manually.

Each participant has a fresh single-commit tree, temporary home and
Codex home. Search, plugins, hooks and multi-agent work are disabled.
Separate launcher directories exclude faults, probes and previous
submissions. Workspace-write allows some host reads, so inspect logs.
