# Current-audit screening record

The [registered order and stopping rule](RULES.md) yielded google/uuid
and spf13/pflag. All five current-only pilots were valid. No pilot
counts toward formal scores. Neither comparator was piloted.

| Order | Project | Pilot 1 | Pilot 2 | Decision |
|---:|---|---|---|---|
| 1 | google/uuid v1.6.0 | Miss | Stopped | Include |
| 2 | gorilla/schema v1.4.1 | Hit | Hit | Exclude |
| 3 | spf13/pflag v1.0.10 | Hit | Miss | Include |
| 4 | tidwall/gjson | — | — | Never screened, pair complete |

The UUID test checked full reads, exhaustion and short refills
separately. Both schema tests reused the same decoder after replacing
a converter and observed the first converter running again. The first
pflag test checked Changed after rejection following success. The
second tested rejection first, then successful writes. No failure
followed a successful write in that test.

## Third candidate

pflag v1.0.5 failed baseline go test and go vet on a redundant
newline in flag_test.go:1221. Before designing a mutation or running
a pilot we switched to the compatible
[v1.0.10 snapshot](https://github.com/spf13/pflag/tree/0491e5702ad2bb108bc519a5221bcc0f52aa9564).
pflag was a dependency of Cobra. The earlier panel refactored Cobra,
and a module-path search found no documented tuning on pflag itself.

The [supplement](pflag.tar.gz) and [checksum](pflag.sha256) were
fixed before its pilots in tree 2fa6950b61256b73e533d8c9ce60f4b9d6739ec8
(eb6fc09 plus these two files). It uses the original evaluator,
launcher and checks. On error the synthetic FlagSet.Set wrapper
clears the existing flag's Changed bit. The independent probe installs
a custom Value, writes successfully, then attempts a rejected write
on the same flag. The stored value survives but Changed becomes false.
All 177 native IDs retained their status in the planted control.

## Pilot evidence

[Pilot archive](pilots.tar.gz) and [checksum](pilots.sha256) include
all original patches, prompts, event streams, answers, timings,
control and candidate receipts, mutation diffs and logs. To replay,
extract the two input bundles and the pilot archive together, set
the same Go environment and PYTHONPATH as for formal replay, and
run the following from the extracted directory.

```sh
set -e
shasum -a 256 -c pilots.sha256
for dir in pilot[12]/*
do
  project=${dir#*/}
  block=${dir%/*}
  python3 score.py "repeat/$block-$project" --projects "$project" --pilot "$block"
done
for file in screen/*/control/*/result.json screen/*/pilot*/*/*/result.json
do
  cmp "$file" "repeat/${file#screen/}"
done
```

For a live pilot use a fresh launch directory with pilot.py,
run_arms.py, audit-before, the common prompt, project task and base
archive only. Invoke python3 pilot.py with the project name.
