# Paths62

[Primary protocol](protocol.md) · [Registration](registration.json) · [Report](abc-v1.md) · [Supplement](supplement/protocol.md)

The [manifest](cases.json) pins integrated PRs and first parents from five
previously unused repositories. Resolve a PR at
`https://github.com/{repo}/pull/{pr}`. Use the recorded integrated revision,
including any merge resolution. Cases share history within repositories.
The supplementary series uses a sixth repository. None of these sources
appears in a previous real PR manifest.

* R01–04 cover JSON replay selection and replacement, filename aliasing
  and migration, SQLite file routing and shared-memory lifetime, and
  persistent filesystem side effects. Each has two faults. R04 probes
  directory existence across instances, a weaker claim than database
  recovery. Only the file path part of R03 survives process exit.
* R05–36 passed two changed and two stable input checks before registration.
  The probes use distinct input values, sometimes on the same branch.
  They cannot certify the rest of the patch. A preliminary parser example
  was dropped before registration because it also lost quoted backslashes.
  The report separates subsequent counterexamples from preflight results.
* R37–62 are authored Test excerpts on separate real patches. The first
  thirteen share a directory API pattern. Five cases omit external values.
  The NameError in isolated replay only establishes standalone behavior.
* [Vocabulary18](supplement/registration.json) was registered during the
  primary run after early control challenges. It tests set membership,
  CLI output, preserved ordering of all other entries, unknown names
  and deprecated entries. Natural ordering was checked separately against
  the project's sort rule. A single vocabulary is a narrow negative control.
  Keep both quality and cost separate.

## Reproduction

Run `python3 scripts/paths62_test.py` and
`python3 evals/paths62/summary.py` for offline integrity and paired gates.
These commands never execute upstream code. To reconstruct the source
exports, use an empty work directory containing full clones with their
repository basenames from the manifest. Use a separate directory for
the supplement and set kit to its subdirectory.

```sh
kit="$PWD/evals/paths62"
python3.11 "$kit/build.py" "$work"
python3.11 "$PWD/evals/paths62/replay.py" "$work"
```

Use the primary replay script with the additional flag `--supplement`
for that series. The builder excludes test directories and
exports package Python sources and Cookiecutter version text. A constant
platformdirs version stub replaces build metadata identically on both
sides. Only changed Python paths are listed for open Review.

For executable verification, first provision the pinned dependencies
in `$work/dep` for the primary set. Run the matching replay script with
`--offline` in an external disposable, network-disabled sandbox with
no credentials, a clean environment, ordinary non-root macOS permissions
and a fresh writable directory per statement. The flag enables execution
and provides no isolation itself. The original run used Python 3.11,
isolated children, blocked network and limited filesystem access.
Compare stdout with observations.txt. The first two values per side are
the witness and control, then each assertion with fresh setup. For R01–04
both expressions target faults. The supplementary probes use only the
standard library and exported code.

The [registration](registration.json) hashes JSON-serialized inputs with
sorted keys. Raw CLI events, answers, blind assessments, runner and
failed preparations stay in the ignored workspace. The public ledger
contains response digests, blind outcomes and audit fields. Reproducing
the ledger math does not reproduce model judgments. The model alias
and two assessments on the same service provide no independent human
validation or immutable backend pin.
