# Separate path receipts from shared corrections

Keep #125 in draft. This experiment changes neither the shipped instructions
nor the scoring, grouping or acceptance rules. The two arms differ in where
the instructions appear and in their wording. The experiment cannot isolate
the effect of placement alone.

## Protocol

Repeat the nine [Scope](verify164.md) projects with three isolated low
effort gpt-6.3-astra reviews per scope. Add one previously unused project,
fitnr/convertdate, with two related decisions. Both use the complete pinned
Python source and original test file. Only Ledger is a first encounter for
that repository. The maintainer chose the scopes after inspecting the files.
The reviewer received no controls, group counts, expected grades or prior
answers. Project code never ran.

Romme reaches line 101 for 15, 20 and 23. Mädler reaches line 104 for
20 and 23. Years 3, 7 and 11 bypass both returns. Year 15 also bypasses
the Mädler return. Replaying it as a negative control there would test
the wrong contract. verify165-panel.mjs freezes the domains, controls,
commit and file hashes. The two scopes share tests and count as one
repository.

Ledger kept the previous request. In the skill at 0587700 replace the
paragraph beginning “For Boolean ranges” up to “Use --joint without”
with the following text, including a final newline. The resulting SHA-256
is `8e1653b119fcfca94a9b19b33f4d8c7c3e9f16924b4bd273d7b1f89d3b9fa2c6`.

```text
For Boolean ranges use paths with --brief. Batch extra edits in history.
Treat the last groups object as an ordered checklist. Copy each key's
entire tuple array in order into its own T5 finding, including multi-route
keys. Never repartition by witness, remedy or business rule. Check finding
count and tuple order before --joint. In the suite map separately identify
shared corrective assertions, including partial overlap. Flag unresolved
independence for review. Keep the standard score and make no claim that
the number of groups proves the number of independent gaps.
```

Separate restored the Scope skill and appended the instruction in
verify165-panel.mjs to the reviewer request. The collector compares the
entire user message because the original prompt is a prefix of the new one.

## Host review

After strict replay, reviewOverlap in range-plan.mjs maps each input in
the minimum cover to the original group IDs and zero-based edit indexes.
It also checks every pair across the entire domain. A complete overlap
means one input detects every edit in both groups. A partial overlap
means some edits share a witness but no input detects them all. For the
generated Mädler probes, 128 detects all six edits in two groups. Additional
edits may require more inputs. Any overlap, ambiguity or mismatch between
the number of disjoint minimal sets and the group count calls for review.
The diagnostic has no scoring authority. Even disjoint sets cannot by
themselves establish independent business requirements.

## Results

| Arm | Strict | Largest within-scope spread | Tokens | Less cached input |
| --- | ---: | ---: | ---: | ---: |
| Scope on nine projects | 25/27 | 5 | 5,731,283 | 601,601 |
| Ledger on nine projects | 22/27 | 5 | 6,080,961 | 603,779 |
| Separate on nine projects | 27/27 | 5 | 4,214,620 | 529,375 |
| Ledger including convertdate | 22/33 | 5 | 8,351,732 | 775,388 |
| Separate including convertdate | 33/33 | 10 | 5,314,369 | 679,847 |

Both new arms retained 62/62 historical project-round vectors on the
five development projects. Separate used 26.5% fewer tokens on the matched
nine projects and 12.0% fewer after subtracting cached input. Cache state
varies. All 243 Ledger and 263 Separate examples replayed individually.
The decimal and HTTP negative controls stayed clean. These checks cannot
establish unchanged false positives across other projects or validate
each independent deduction.

Ledger failed joint replay once each on motion and bild and every time
on CPython and both new scopes. Separate scored 75/80/80 on CPython,
80/80/75 on date-fns, 65/60/60 on Romme and 75/70/65 on Mädler.
All twelve of those strict reports require overlap review. CPython
needed two additional assertions in each round. Mädler needed four,
four and five. The last two Mädler drafts added a group for removing
the second conjunct. Only the last also rejected valid leap years by
moving the remainder comparison past four. Neither strict delivery nor
score stability proves that a new group warrants another deduction.

Eight Separate sessions logged HTTP 403 reconnect errors. The runner
rejected them despite terminal responses. Only these sessions were
rerun, covering HTTP rounds 1 and 2, all go-money rounds and all
Mädler rounds. Their original answers also matched the host in a
separate diagnostic. Excluded usage was 1,180,730 tokens, bringing
Separate to 6,495,099 with retries. On the nine matched projects,
including retries gives 4,883,018 tokens. The original Mädler
responses scored 75/70/75. Keep transport failures separate.

## Targeted follow-up

After inspecting the six new Separate answers, append a request to try
dropping each Boolean operand and moving each remainder comparison past
the first reachable positive residue. This Boundary arm repeats only the
two convertdate decisions. Keep its six sessions separate from the blind
panel. All six passed strict replay. Scores stabilized at 55/55/55 and
70/70/70. However, only 34 of the 58 observed Separate behavior vectors
reappeared in their corresponding rounds. Session usage increased from
1,099,749 to 1,170,521 tokens. These vectors measure replayed output
changes on the same domains. They are distinct from the historical 62.
Reject this optimization. Next check deterministic supplemental discovery
against both inventories before considering any scoring change.

## Replay

Run `node scripts/verify165-results.mjs` and
`node --test scripts/verify165.test.mjs`. The frozen records preserve answers,
observed checks and usage. Raw traces stay private. The opt-in runner uses
ledger and separate under verify162, verify164/repeat, verify164/remaining
and verify165 with the default, ranges, remaining and republican panels
respectively. Boundary uses boundary under verify165 with republican.
The collector modes collect and boundary read those directories.
