# Clear lifecycle comparison

Freeze before generation. Compare v2.1.0 (d3caeb8, audit-before) directly
with research 76cba81 (audit-after). Supply skills/brooks-audit and
skills/_shared from each commit. Use the prior boundary witness fresh
launcher and common prompt, limiting CONDITIONS to these two guides.
Use Codex CLI 0.176.0, gpt-6.1-terra low, 600 seconds and Go 1.27.5.
Three fresh paired rounds per package. No pilots, selection on misses,
patch repair, retries or guide changes. Seal all twelve diffs before scoring.

Select two previously unused projects with public Clear methods and
different retained state. Use the root Go files and go.mod from
github.com/google/btree v1.1.3 and the lru Go files with root go.mod
from github.com/golang/groupcache v0.0.0-20241129210726-2c02b8208cf8
(flatten lru to module root). Use only this package in each fixture.

- LRU task — Separate eviction notification from storage teardown in Cache.Clear in one independently mergeable step.
- BTree task — Separate node recycling from logical tree reset in BTreeG.Clear in one independently mergeable step.
- Append to both — Preserve public APIs and behavior. Run go test ./..., go vet ./... and check formatting without unrelated churn.

Withhold the following from generation. Drop OnEvicted on return from
Cache.Clear. Probe by clearing one entry then evicting another by capacity,
checking both callbacks. In BTreeG.Clear reset length only when recycling
is enabled. Probe by clearing one entry with false and checking Len.
Apply at method exit even if implementation moved. See replay.py.

Apply [rules 5–6](../architecture-error-state/RULES.md) to controls
and submissions. Count helpers for either side of the requested split.
Inspect execution logs, diffs and failure attribution. Report hits per three
by project, valid-only rates, total and matched wins/losses/ties.
Require all twelve valid and strictly more candidate hits on each project
to recommend further testing of Step 7. No extrapolation to other tasks.
