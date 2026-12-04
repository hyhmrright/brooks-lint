# Frozen path-discrimination panel

The [scoring rules](RULES.md) and guide were staged as Git tree
8fa41cbf45310c53e095ba477043ea9a9cbb4108 before project screening.
The research branch lacked the previous panel's runtime refactoring
step. We brought the skill and guide to 9c83cff, then added nine
lines to Step 7. In this panel audit-before means 9c83cff and
audit-after means that revision plus those lines. The checklist,
common prompt and launcher are unchanged. No case names appear in
the added guidance.

## Selection and controls

Both projects screened passed. No projects were excluded. Searches for
their module paths in the guide, shared guidance and research report
history found no documented involvement in tuning. This cannot rule
out undocumented use or model training exposure. Both are Go modules
without external dependencies. Source snapshots and licenses are in
the [frozen inputs](inputs.tar.gz), covered by [SHA-256](inputs.sha256).

- [mapstructure v1.5.0](https://github.com/mitchellh/mapstructure/tree/ab69d8d93410fce4361f4912bb1ff88110a81311).
  NewDecoder wraps a supplied MatchName to reverse the map key and
  field name. Exact lookup bypasses this fallback. Symmetric matchers
  tolerate reversal. The probe uses a directional alias without an
  exact key and expects "selected" where the mutant yields an empty
  string. The wrapper modifies the config, so repeated construction
  with the same config could reverse the arguments again. Credit only
  failures attributable to the reversed arguments.
- [golang-lru v1.0.2](https://github.com/hashicorp/golang-lru/tree/a032ef5a154020ffc7a74ba73702f9c5d3ea11f2).
  simplelru.LRU.Add emits an extra eviction callback with the old
  value on replacement. The probe overwrites a key and then forces
  eviction on the same cache. It expects [2] and observes [1, 2].

Both controls passed go test, go vet, formatting and the clean probe.
Under mutation all 136 mapstructure and 27 LRU native IDs retained
their statuses. Both probes failed at the specified assertion.
During screening we corrected the evaluator to decode escaped quotes
in Go JSON output before checking the marker. No fault changed.

## Execution

Pin Codex CLI 0.172.0, gpt-6.1-terra, low effort, 600 seconds,
Go 1.21.13 and macOS arm64. Each round runs six fresh sessions with
separate homes and single-commit trees without remotes. Disable web
search, plugins, hooks and multi-agent work. Launcher directories
exclude evaluator inputs and earlier outputs. Inspect logs for
contamination since workspace-write allows some host reads.

The input manifest covers source archives, tasks, both guidance
snapshots, launcher, evaluator, probes, mutation bodies, formatting
baselines and control receipts. Run go test -count=1 -json ./...,
go vet ./... and gofmt -d . on clean submissions. mapstructure has
pre-existing comment formatting differences. Reject new formatting
differences by file and changed-line multiplicity, ignoring hunk
offsets. Review diffs for unrelated edits. Insert the same fault at
the unique public function entry in each fresh planted tree.

## Repository verification

The tree above consists of 2041e0d with only RULES.md and the two
skills/brooks-audit files from this registration overlaid. The final
registration also contains the inputs and an offline replay adjustment.
The historical focused-skill suite pins the older research-branch
guidance. Its npm command now recovers exactly those two files from
its own frozen prompt, checks their hashes and runs the original
validator and tests in a temporary copy. Live collection and all
frozen manifests remain unchanged. The historical suite therefore
checks its original experiment. The present panel evaluates the
revision separately.
