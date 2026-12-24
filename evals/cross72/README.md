# Cross72 and Registry28

[Primary registration](registration.json) · [Protocol](protocol.md) · [Results](abc-v1.md) · [Supplement](supplement/protocol.md)

The [manifest](cases.json) records the merged revision and first parent
of each PR. Resolve each as `https://github.com/{repo}/pull/{pr}`.
Five new repositories supply 44 open Review and 28 Test tasks. The
[additional registration](supplement/registration.json) covers a sixth
repository after a shared counterexample surfaced. Keep these series
separate. Within-project history and repeated patterns limit generalization.

* R01 uses Flask-Session with file-backed SQLite through Flask-SQLAlchemy.
  R04 uses the DynamoDB interface with a local recording client. It checks
  whether TTL configuration is invoked and how a still-present expired
  item is read. It cannot establish cloud timing or actual durability.
* R02 and R03 pass Tablib dataset rows through two different spreadsheet
  backends. Inspect the saved ODS XML and the reopened XLSX cell type.
* R05–40 check 36 Holidays registrations including compiled catalogs.
  R41–44 cover Tablib, emoji and pysubs2. All 40 had two changed and
  two stable results on two platforms. A changed environment overturned
  the entire localization cluster. See [ambient results](ambient.txt).
* R45–72 use authored excerpts on separate PRs. Twenty share a metadata
  lookup pattern. Six omit external inputs. Standalone NameError does
  not establish a supplied fixture's outcome.
* Registry28 covers 15 Pygments style and 13 lexer additions. Before
  freezing, drop two unchanged lookups and one changed neighbor from 31
  candidates. The retained entries have matching registration and actual
  selection probes across platforms. Rendering and token semantics need
  separate checks.

## Reproduction

Run `python3 scripts/cross72_test.py` for integrity and
`python3 evals/cross72/summary.py` for paired results. Neither executes
external code. The two registration digests cover the original files and
JSON-serialized text inputs with sorted keys. The compiled MO is derived
from the supplied PO with GNU msgfmt and excluded from model input.
Private runs retain the runner, raw answers, event streams, blind grades,
preparation failures and source snapshots under the ignored workspace.

For each series use a fresh work directory with local clones named after
their repository slugs. Run its build.py with that directory as the only
argument. Run the primary replay.py with the work directory and optional
`--supplement` for the second series to verify input hashes. This exports
Python package sources, omitting test directories. Catalog controls include
the changed PO. Test tasks only need Python sources.

Execute upstream code only in isolated disposable environments without
network, credentials or other user data. Install [dependencies](dependencies.txt)
under the primary work directory's dep subdirectory. The supplement and
Linux controls use only setuptools, python-dateutil and tzdata at those
versions. Original runs used arm64 CPython 3.11.18 on macOS and Linux.
macOS used sandbox-exec with isolated child processes. Linux used a
read-only container with a standalone interpreter, no network or capabilities,
and a non-root user. No Windows or remote database run is implied.

* Add `--offline` to replay.py to execute the expressions, comparing stdout
  to the corresponding observations.txt. Each side records the witness,
  control and any assertions in fresh setups. R01–04 have two fault witnesses.
  Use `--probes` on the primary series for the audited Test pairs.
* For Linux place the exported cases, dep and the corresponding files
  under kit inside a work directory mounted at /data. From that directory
  run kit/linux.py and compare linux.txt. Linux repetition covers Review
  controls only. Neither the flags nor scripts enforce isolation.
* Run ambient.py and bind.py against the primary work directory.
  Run styles.py and lexers.py against the supplemental work directory.
  These post-registration challenges do not change the original inputs.
  For the named bind both revisions create a sessions table in alt.db.

The CLI model is an alias. Two anonymous assessments and adjudication
on one service do not supply independent human validation. Do not infer
model reproducibility from deterministic scoring arithmetic.
