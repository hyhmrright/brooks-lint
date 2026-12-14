# Source checklist and contract evidence

This experiment reuses the three pinned [text projects](verified-text.md).
The first two arms retain the original 18 reports. Nine new isolated Codex
reviews (gpt-6.1-terra, low) receive the second prompt plus a source-derived
list of lines and decisions. The list includes protected cases. It omits
test results, mutations, expected outputs and earlier reports. The prompt
also asks reviewers to account for each decision and record uncertain
examples separately. This is assisted discovery on known projects.
The archive's guided flag selects the runner's open report format.

## What counts

An exact hit must still bind a literal edit and both output strings to a
replayed survivor. The comparison checks the earlier inputs, outputs,
edits, failure counts and deltas after expanding the matrix. Every retained
hit keeps its first round. Carrying it forward never earns another hit.
Rounds 1–3, 4–6 and 7–9 correspond to the original, systematic and
source-assisted arms. Equal computed scores are compared across all nine
rounds using the original severity, grouping and edit identities. Unbound
findings use symptom text, so paraphrases can trigger a difference.

The following manually chosen rules automatically check fixed grid
witnesses. They establish a test gap within the specified scope. They
cannot establish a production bug or absence of coverage elsewhere.

- Go's Join comment promises to recover the original arguments in sh.
  For eight single characters the quoted form parses in a shell word
  list and the raw form fails syntax checking. Only fixed, allowlisted
  words reach /bin/sh -n. No command runs. A raw tab or newline loses
  a standalone argument. These ten witnesses share two failure modes.
- Python's test_ltsv.py declares valid label characters. Removing an
  underscore, dot or hyphen alters a valid label. Leaving an exclamation
  mark after default sanitization contradicts the documented replacement
  of all symbols and the invalid-character fixture. Whether an adjacent
  run needs one replacement per character remains open.
- The router comparison examples do not settle normalization of the
  basepath itself or repeated trailing slashes. Both edits stay pending.

These rules cover 14 of 17 observable survivors. A supported edit has at
least one contract witness. Individual claims about other inputs and
severity still require review. Pending cases cannot pass the gate or
count as proven false positives. Scored hits and observations anywhere
in the answer are measured separately. Neither changes the Health Score.

## Results

| Arm | Stable Go hits / 10 | Stable Python hits / 4 | Go scores | Python scores | Router scores |
| --- | ---: | ---: | --- | --- | --- |
| Original | 0 | 1 | 85/85/80 | 65/60/70 | 80/90/95 |
| Systematic | 0 | 4 | 90/80/80 | 65/75/75 | 100/95/100 |
| Assisted | 9 | 4 | 85/90/75 | 70/75/65 | 100/100/100 |

Stable hits in the table require a scored T5 example in every round.
After inspecting formatting misses we applied the same expanded matcher
to all 27 reports. It handles double backticks, punctuation after spans,
and deletion of a unique literal punctuation token within a flat regex
class. The resulting statement and both outputs must still match.
The original strict matcher gives 1, 1 and 8 stable supported hits out
of 14 respectively. Expanded matches are exposed separately under
`expandedHits` and never change the original score or acceptance gate.
Two Go reports have seven fields for the greater-than example. Both
remain unmatched. Two Python examples in assisted round two claim
underscores despite omitting the replacement argument. Their baseline
contradictions remain visible even outside the mutation catalogue.

No arm passes. The assisted Go and Python score ranges span 15 and 10
points. Router scores are identical but both contracts remain unresolved.
There were no exact matches to test-blocked edits. Incomplete evidence
and unclassified findings preclude a false-positive guarantee. This
exploratory comparison needs replication on independent projects.

## Replay

Run `node scripts/inventory-panel.mjs` offline with a POSIX shell installed.
Using the [same trusted clones and runtime versions](verified-text.md#reproduction),
run the following with BROOKS_PYTHON pointing to the pytest interpreter.

```sh
node scripts/inventory-panel.mjs --execute "$parent" > replay.json
cmp replay.json evals/codex/inventory100-observations.json
```

The opt-in live command `--discover "$parent" "$model"` writes fresh local
reports. Use `--verify "$dir"` with the original private trace directory
to check the nine archived sessions. One interrupted router session was
retried. Fresh runs will have different hashes.

See [decision-level scoring](evidence-groups.md) for the assisted replay and two additional projects.
