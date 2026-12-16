# Transfer to routing, UI limits and immutable arrays

## Design and scope

Compare shipped skill trees at `0a9205d` and `81e86c7` with three isolated
Codex runs per project and arm using gpt-6.1-terra at low reasoning.
Use the existing verify134 prompt, pinned source files, no project execution,
no project AGENTS.md and independent extended host controls. Only the
specified functions and test slices are in scope. The project and control
hashes in scripts/verify155-native.mjs were recorded before collection.
No hidden behavior labels were supplied to the sessions.

- Iris tests handler selection. We supplied one additional direct positive
  assertion. The initial snapshot omitted the handler implementation.
- Kivy uses only the first two boundary checks. The full test also has
  an interior case, so the scoped gap cannot be attributed to the whole test.
- Immer uses one enabled slice case and checks both normalized endpoints.

The source fragments and generated changes were replayed with Go, Python
and Node (type-erased TS expressions). Of 31 edits, 17 distinguish a
domain input and survive the scoped controls. These are finite probes.
The generator does not enumerate all valid decisions.

## Outcomes

| Scope | Baseline | Candidate | Candidate spread |
|---|---|---|---|
| Iris | 95, unavailable, unavailable | 85, 85, unavailable | incomplete |
| Kivy | 85, 85, 85 | 85, 85, 85 | 0 |
| Immer | 85, 85, 85 | 85, 80, 80 | 5 |

The automatic host checked 9/9 drafts per arm, accepted 0/9 per arm
and observed 0/9 matching interactive joint digests per arm. All scores
above describe drafts. Incomplete reviews stay in the denominator.
The host rejected missing scores and evidence outside its frozen inventory.
Offline proposal replay verified 27/27 baseline and 32/32 candidate
examples at their claimed inputs against scoped controls. This checks
local outputs only. Independent recall and false-positive parity remain
unestablished. No scoring change or release is warranted.

## Follow-up on known inputs

Adding the Iris handler, macro and template sources restored numeric scores
in all three runs. The same three finite output vectors appeared in
one, two and three warnings, producing 95, 90 and 85. All three were
rejected. This 10-point spread exceeds the target. The context repeat
includes the shorter-anchor matcher. Keep it separate from blind results.

The later proposal audit, behavior fingerprints and SKILL.md clarifications
have offline coverage only. Matching a different witness for the identical
edited line still requires every generated edit in its original group.
The next independent comparison should freeze a grouping policy for extra
verified proposals before reviewing new results.

## Replay

Use the pins in `evals/codex/verify156-projects.json` under checkout
directories named iris, kivy and immer. The context repeat has a separate
manifest. Raw traces are local and excluded from version control.

```sh
node scripts/verify155-native.mjs _workspace/verify156 transfer
node scripts/verify155-traces.mjs _workspace/verify156 transfer | cmp - evals/codex/verify156-receipts.json
node --test scripts/verify156.test.mjs
```
