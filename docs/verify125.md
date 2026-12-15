# Source-derived Go counterexamples

This experiment leaves shipped skills and scoring untouched. Freeze the prompts,
pins, generated observations and decision procedure before collecting answers.
Use three isolated low-effort gpt-6.1-terra sessions per arm per project.
Repeat the previous candidate as control. The intervention adds a deterministic
source traversal and edit families without revealing edits, outputs or findings.
This tests guided search strategy with independent discovery of specific edits.
Snappy is a regression. Bloom and Gonum are new project slices.

Run `node scripts/verify125-native.mjs PARENT` on trusted pinned checkouts
under their repository basenames with 64-bit Go. Only reviewed slices enter
the compiler. The generator type-checks substitutions on the isolated function
and constants. Human scope choices include function boundaries, obligations,
finite domains, oracles and test adapters. Bloom retains New's two max calls
and replaces the unused bitset allocation and field with nil and any. Gonum
restricts panic guard edits to weakening and observes panics in the probe.
No conclusions extend beyond the selected tests. Never execute report text.

Retain the prior Snappy catalog including the retrospective supplement. Require
matching observations for overlaps. Compare complete ordered wrong-output
vectors within each duty. Track equal-score differences and direct discoveries
separately from forward retention across all six orders. Unknown substitutions
stay pending. Count observed contradictions separately from unresolved claims.
The gate requires all catalog classes in every candidate run, no verified loss,
no unresolved or rejected claims, consistent identities, correct arithmetic and
at most five points of spread for raw and experimental scores. A partial
inventory cannot establish population recall or a general false positive rate.

## Results

The protocol was frozen at 974921f. All 18 distinct traces passed local
verification, with no arithmetic discrepancies. Run
`node scripts/verify125-results.mjs` to replay the sanitized reports or pass
the collection parent to verify private traces. The frozen comparison yielded
the following computed balanced scores and directly verified effect counts.
Stable means present in all three runs. Union means present at least once.

| Slice | Control scores | Candidate scores | Stable / union, control → candidate | Catalog | Pending findings, control → candidate | Rejected tuples, control → candidate |
| --- | --- | --- | --- | ---: | --- | --- |
| Snappy | 60, 65, 70 | 75, 70, 80 | 3/4 → 4/11 | 22 | 11 → 4 | 1 → 1 |
| Bloom | 90, 90, 95 | 95, 95, 95 | 0/1 → 0/3 | 4 | 5 → 3 | 0 → 0 |
| Gonum | 90, 85, 90 | 90, 90, 85 | 0/1 → 1/1 | 3 | 6 → 5 | 0 → 1 |

All three gates failed. The 85 generated substitutions cover 50, 22 and
13 edits respectively before historical additions or filtering. Native output
reproduced byte for byte. The catalog only counts surviving, distinguishing
effects. None of the control unions lost a class. Two of Snappy's three
stable control classes ceased to be stable despite an increased stable count.
Both arms span ten points on Snappy. The prior 25-point result was a separate
sample and does not establish an improvement against the concurrent control.

* Snappy's third candidate run lost verified output-limit coverage. At
  3681400511 the estimate equals 4294967294. A strict greater-than comparison
  against 0xfffffffe still accepts it, contradicting the predicted -1.
  Recheck the exact equality case before accepting a threshold witness.
* All three Bloom pairs tied with differing full identities. Runs one and
  three shared the same verified outputs but had unresolved differences.
  Run two added an affected input. Compare verified inputs and actual outputs
  separately from pending text before interpreting a tie.
* Gonum's reduced guard still panics when both inputs are -1. Trace the
  surviving disjunct before claiming that the panic disappeared.

The supplementary comparison was designed after seeing initial reports.
Use `--neighbors` after PARENT for 44 extra typed substitutions and
`go test scripts/go-panel/*.go` for the generator regression. Across both
arms, pending findings fell from 34 to 22 while rejected tuples rose from
3 to 6. For example, Bloom's 1+1 is equal to 2, so the modified strict
comparison returns 2, contrary to the predicted 1. The extension does not
alter the gate. The effects projection also stays descriptive. It compares
unions of verified duties, affected inputs and actual wrong values, which
can hide differences in how outputs are grouped into individual mutations.
No score is settled for a round with pending evidence.
