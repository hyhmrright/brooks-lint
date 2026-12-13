# What a Boolean parser should reject

We reran Python Decouple and added two repositories absent from earlier
panels, Gookit Goutil and Valibot. All three distinguish invalid strings
from successful false values. The adapters preserve ValueError, a non-nil
Go error and a Valibot issue respectively. They collapse error details.
Only literal string calls with before and after observations enter replay.
The full reports include other types and findings.

## Experimental design

Each arm used three independent gpt-6.1-terra sessions at low reasoning
effort. They received source decisions and tests without mutations, seed
values, other reports or observations. The first 18 sessions compared the
existing guide and an extra prompt to check both sides of the vocabulary.
In Valibot the literal protocol captured empty factory arguments instead
of dataset values. Six follow-up sessions clarified the protocol in both
arms. Keep the original results, including unsupported claims. Three
additional Decouple sessions used the revised guide with the original
prompt. This is a within-domain comparison on small scopes.

The generator extracts Python literal tables, Go switch cases and string
members of TypeScript arrays. Each parser needs a reviewed insertion
point and test adapter. There is no general parser for arbitrary code.
Each seed produces 18 edits per project. Two omit supported words, and
each direction has two partitions for each of four changes that admit
extra aliases, prefixes, suffixes or fragments. Shuffle the pools by seed
without sharing the plan with discovery. Fragments and aliases can overlap
in behavior. Only changes surviving the scoped upstream tests enter
discovery denominators. One correct assertion can detect several changes.
Output matches alone cannot establish a unique cause.

The local probe pass derives words and near misses from one project's
vocabulary. The transfer pass adds accepted strings from the other
projects, always using the target's observed result. It never assumes
another project's contract applies. These probes are separate from the
model reports. Neither pass sees the hidden alias pool.

Experimental protection gives each parser ten equally weighted policies.
Each direction has an omission control and four change families. The
single-slot comparison counts detection of the first edit of each family.
The stricter comparison requires both partitions when available. Hold
the inputs optimized for the first slot fixed across the second seed.
The partial control adds all positive-direction witnesses. The full
control adds all witnesses and must achieve full protection by construction.
Added assertions are simulated using observed outcomes. The default
Health Score still counts findings by severity.

## Reproduction

Run `node scripts/alias-panel.mjs` offline. The pinned evidence includes
both seeds. To verify original traces use `--verify` with five directories
in the order below. Historical arms used the guide at 374a625 except
for the final Decouple arm. New sessions use the active checkout.

Execution needs trusted clones named python-decouple, goutil and valibot
under PARENT at the commits in `evals/codex/alias-projects.json`. Set
BROOKS_PYTHON to Python 3.13 with pytest 8.4.2, and BROOKS_NODE_MODULES
to an absolute node_modules path with Vitest 3.2.4. Cache the pinned Go
module dependencies first. The Python adapter runs 13 pytest cases.
Go runs TestStringToBool and a probe through the public ToBool wrapper.
Valibot runs all 49 runtime tests plus a probe using the default action.
No database, service or type checking is involved. Temporary directories
are not security sandboxes. Only reviewed snapshots and generated edits
run as code. Report values enter through JSON data.

```sh
SEEDS=$(node -p "require('./evals/codex/alias-observations.json').seeds.join(',')")
node scripts/alias-panel.mjs --execute PARENT "$SEEDS" > observations.json
diff -u evals/codex/alias-observations.json observations.json
```

Omit the seeds for a fresh rotation on frozen reports. For an explicitly
authorized live experiment, collect the five arms and use their printed
directories for execution.

```sh
for arm in baseline contrast typed-baseline typed-contrast guide
do
  node scripts/alias-panel.mjs --discover PARENT "$arm" MODEL
done
node scripts/alias-panel.mjs --execute PARENT BASE CONTRAST TYPED_BASE TYPED_CONTRAST GUIDE
```

## Observed results

Each cell counts the three-round union of surviving edits, once per edit.
The last column adds source probes and peer spellings to the contrast arm.

| Target | Seed | Baseline | Contrast | Contrast with probes |
| --- | --- | ---: | ---: | ---: |
| Decouple | A | 3/15 | 9/15 | 13/15 |
| Goutil | A | 3/13 | 7/13 | 12/13 |
| Valibot, runtime inputs | A | 8/15 | 10/15 | 14/15 |
| Decouple | B | 4/15 | 8/15 | 13/15 |
| Goutil | B | 3/13 | 8/13 | 13/13 |
| Valibot, runtime inputs | B | 9/15 | 8/15 | 14/15 |

Valibot's original six sessions had no replayable inputs, so both arms
matched zero. The table uses the separate six-session follow-up. Even
there contrast lost one hit under seed B. All remaining misses after
probes involved aliases. Contrast alone detected six of eleven surviving
alias edits on each seed. Cross-project spelling transfer supplied extra
coverage in Go on A. It cannot invent synonyms missing from all projects.

The revised guide with the baseline prompt gave 7/15 on each Decouple
rotation, including two of four alias edits. On the original positive-only
[Decouple panel](token-panel.md), the new baseline, contrast and guide
arms matched 2, 5 and 3 of 12 respectively. One guide report grouped
several inline examples per finding. Dropping multi-example findings
would reduce the guide result to 1/12. Replay now retains each supported
literal span with its finding and span number. This was a post hoc
measurement fix applied across all arms. It never changes deductions.

| Target | Balanced baseline | Balanced contrast |
| --- | --- | --- |
| Decouple | 70 / 79 / 70 | 55 / 65 / 60 |
| Goutil | 85 / 80 / 85 | 84 / 69 / 64 |
| Valibot, runtime inputs | 70 / 70 / 80 | 80 / 50 / 80 |

The guide-only Decouple follow-up scored 75 / 70 / 78. All 27 reports
agreed with recalculated arithmetic. Contrast widened the Go range from
5 to 20 points and the runtime TypeScript range from 10 to 30. Better
discovery did not consistently improve full-report stability.

Across 30 policies, protection requiring both partitions was 6/30 with
existing tests, 18/30 with positive controls and 30/30 with full controls
on each seed. Inputs tailored to slot zero on seed A earned 30/30 on
that slot, 11/30 across both slots and 9/30 across both slots after
reshuffling. The experiment distinguishes these controlled levels and
exposes single-slot targeting. Both seeds use the same candidate pools.
Public pools can be memorized, and these results do not establish general
resistance to gaming, precision or performance on other business domains.

The [obligation panel](obligation-panel.md) replays the two high-spread
arms and checks score stability on new sessions and unrelated domains.
