# Contract Verification Guide

### Step 1: Identify the source and obligation

Obtain the complete Python module, Bash script, Go file, Java class or CommonJS module at the revision under discussion. Record its path
and revision when available. A PR is optional. Never extract and rewrite a function
from a larger module to make it pass the checker's input rules.

Cite a requirement, policy, or independently supplied specification for this function.
Confirm the units, accepted input domain, and inclusive or exclusive endpoints.
If the available evidence admits multiple interpretations, report the missing
decision and ask for the governing contract. Copying the return expression into
the contract cannot establish that the implementation satisfies its owner's intent.

### Step 2: Encode the contract

For integer predicates, the checker accepts a module containing one plain function with one positional
parameter and one return statement. Module and function docstrings and plain
`int` and `bool` annotations are allowed. Compare either the parameter or `parameter % divisor`
with an integer literal on the right. The divisor must be a positive or negative
integer literal. Zero and variable divisors yield `unverified`. Use Python floor
remainder semantics. A nonzero remainder has the sign of the divisor. Combine
comparisons with Boolean constants, parentheses, and `and`, `or` and `not`. The mathematical domain is all plain
Python integers. Record any narrower application preconditions separately.

Save an independent integer contract with exactly four string fields. For example,
a shipping policy that grants free shipping at 5,000 cents or more might yield:

```json
{
  "function": "free_shipping",
  "parameter": "subtotal",
  "reference": "Shipping policy v2, section 4 (amount in cents)",
  "predicate": "subtotal >= 5000"
}
```

For a standalone typed Python `list[str] -> list[str]` deduplication function,
use the named contract below when the requirement calls for first-occurrence
order and both operation budgets. A string comparison unit is one visited
element in a list membership scan. A set membership query is one source-level
probe regardless of its hash-table implementation. The supported patterns
initialize empty local containers, iterate the input once, guard an append by
membership, and return the output. The set variant also adds unseen values
to the set. The checker matches every AST node, up to local renaming and an
optional docstring. A variant outside these patterns yields `unverified`.
Use a trusted installation including `scripts/Dedupe.lean`.

```json
{
  "kind": "stable-dedupe-v1",
  "function": "dedupe",
  "parameter": "items",
  "reference": "Your source of the ordering requirement and operation budgets",
  "output": "first_occurrences",
  "max_list_comparisons": "input_length",
  "max_set_queries": "input_length"
}
```

For a multi-file update with the supported field-match and patch workflow, use
`scripts/verify_batch.py` instead. Supply `kind: validate-before-write-v1`,
`function: main`, `failure: target_pattern_mismatch`, `required_writes: none`,
`target_contents: unchanged`, and a `reference` identifying the requirement as
JSON strings. This backend checks module initialization, helper and caller
together and never imports the reviewed source. A verified result covers a
rejected target match when a list comprehension or explicit append loop collects
every patch before writing. The supported early-flush form commits all metadata
before checking the README badge. The supported chained generators compute one
patch per pull, and the consumer writes it before the next pull. Both can leave
earlier files updated on a later mismatch. Check the reported failing target,
write order and byte changes against reachable inputs. Unknown workflows yield
`unverified`. A later external validator failure, a
write failure and a crash are separate obligations. Preserve the supplied disk
witness and write trace when reporting a counterexample.

For bump2version 1.0.1, pass a clean `bumpversion/cli.py` and
`kind: bump2version-default-version-before-write-v1`, `function: main`,
`failure: missing_current_version`, `invocation: --current-version 1.0.0 major TARGET...`,
numeric `required_exit: 1`, `required_writes: none`, `target_contents: unchanged`,
and a nonempty `reference`. Check the reported digests of all eight package
modules. The verifier expects the isolated CPython module entry point, default
literal search, no configuration or VCS, distinct regular UTF-8/LF targets,
successful I/O, independent diagnostic streams and no concurrent changes.
The release checks every target before replacing any. A missing match anywhere
causes the uncaught CLI error, an empty write trace and an unchanged disk. The
reviewed per-file mutant has a concrete three-target counterexample. The link
between Python and the Lean model is a reviewed source binding. Other options,
source packages, interpreter environments and commit-time failures require a
separate analysis.

For the configured version updater contract, run `verify_batch.py ARCHIVE CONTRACT.json`
with `kind: configured-version-before-write-v1`, `function: cli`,
`failure: required_target_pattern_mismatch`, numeric `required_exit: 1`,
`required_writes: none`, `target_contents: unchanged`, boolean `config_included: true`,
`profile: 001-blind-cli:version-updaters-v1` and a nonempty `reference`.
Pass the tbump 6.11.0 or bumpver 2024.1130 release wheel alongside its pinned
dependency archives. The checker hashes the archives without executing them.

Match the reviewed configuration and arguments before using the report.
The profile updates 1.0.0 to 2.0.0 on distinct literal filenames with no aliases,
concurrent changes, I/O errors, hooks or VCS operations. The TOML configuration
uses the version-updater fixtures from `docs/research/001-blind-cli/replay.py`.
Assume POSIX CPython 3.11 using the pinned dependencies and no other importable
code beyond the standard library. Data targets are single UTF-8 lines with LF.
tbump uses its default literal search and prepares every patch before executing
the configuration write. Its rejection proof covers any mismatch position in
the modeled list. bumpver uses its configured SemVer pattern. Its concrete
middle and last mismatch witnesses each report earlier writes; the model of
successful matches uses the exact fixture line. Include the entire configuration
file when checking the resulting disk and distinguish the reviewed source mapping
from the kernel-checked claim about the model.

The local staged repair of bumpver 2024.1130 uses this same contract and CLI
profile. Supply the rebuilt wheel alongside the original pinned dependencies.
Check its digest and the model name `bumpver-staged-2024.1130`. Materializing
the release's rewrite iterator prepares the data and configuration replacements
before the first write open. The rejection proof allows each target to have its
own pure matcher: any rejected target yields exit 1, an empty write trace and
the original disk. On successful inputs the prepared replacements are written
in order. Commit-time write failures require a separate contract.

For Punch 2.0.0, use the configured version updater contract with the original
or locally repaired `punch.py-2.0.0.tar.gz`. Supply the pinned six, Jinja2 and
host-specific MarkupSafe wheels beside it. Match the no-VCS `--part major`
fixture from `docs/research/001-blind-four/samples.py`, including its literal
data lines, executable configuration and version record. Other Python
configurations can execute arbitrary code and require independent analysis.
The original warns on the first rejected file, advances `punch_version.py`
and exits 0. The staged repair finishes every pure data check before it opens
any write handle. Its theorem gives exit 1, an empty write trace and unchanged
disk for a rejection anywhere in the list. Compare the model's exit, ordered
writes and bytes with the native replay in `docs/research/001-punch/`.

For rpl 1.18.1 use the same configured version contract with the original or
staged wheel and its pinned chainstream, chardet and host-specific regex wheels.
Match the invocation `--encoding UTF-8 --fixed-strings 1.0.0 2.0.0 FILE...`
on distinct, stable regular files. Upstream skips a zero-match file and still
installs the matching outputs in argument order before returning success. The
repair counts matches on the original inputs first. Any zero count yields exit
1, no target mutations and the original disk. Only after all checks pass does
the original replacement loop run. Check the ordered target renames and final
bytes against `docs/research/001-rpl/`. The fixture uses same-filesystem moves;
writes to scratch files and the preflight discard stream fall outside the target
write trace. This profile covers successful I/O and excludes concurrent changes.

For sedeuce 0.1.1 use the configured version contract with the reviewed wheel
and the exact no-backup command `sedeuce -i -- 's/1[.]0[.]0/2.0.0/g' FILE...`.
Each named, stable regular file must contain the old literal at least once.
On a mismatch upstream skips that file, deletes and recreates each matching
target in argument order, and exits 0. The staged repair renders into scratch
files, checks for a substitution in each target, then installs the prepared
outputs. A mismatch gives exit 1, no target deletes or writes, and the original
disk. Check both event types and final bytes using `docs/research/001-sedeuce/`.
The model covers distinct target paths, successful I/O and UTF-8 lines up to
the upstream reader's 128 KiB limit including the line terminator. Other sed
programs, backup suffixes and failures during installation need separate evidence.

For pyupgrade 3.19.1 use its separate missing-input contract with
`verify_batch.py WHEEL CONTRACT.json`. Supply `kind: missing-input-before-write-v1`,
`function: cli`, `failure: listed_input_absent`, numeric `required_exit: 1`,
`required_writes: none`, `target_contents: unchanged`, a nonempty `reference` and
`profile: pyupgrade --py311-plus --exit-zero-even-if-changed FILE...`. Place the
pinned tokenize_rt 6.2.0 wheel beside the original or preflight-repaired wheel.

The release processes each named input immediately. Preserve its certified
middle and last missing-file witnesses and check the ordered writes and final
bytes against the blind fixtures. Model an absent path separately from a present
empty file. The repair checks all named paths before the first rewrite. For
any missing input, the proof yields exit 1, zero target write opens and the
original disk independently of how present text would be rewritten. Check the
wheel and dependency digests, model name and invocation in the report. This
profile assumes isolated POSIX CPython 3.11, ordinary named files, successful
I/O on present files and stable paths throughout the command. Stdin, concurrent
filesystem changes and write failures require separate analysis.

For ssort 0.13.0 use the missing-input contract with `profile: ssort FILE...`
and the pinned pathspec 0.12.1 wheel beside the reviewed ssort wheel. On
distinct, explicitly named Python files the CLI preserves argument order,
counts missing paths as unsortable, and continues rewriting other files.
Check the first-missing witness against both subsequent write opens and the
final bytes. The local repair checks every discovered path before sorting.
Its proof establishes exit 1, an empty write trace and the original disk for
any absent input. Replay the eight native runs and both certificates in
`docs/research/001-ssort/`. The successful sort model covers the recorded
dependency-order fixture. Directory traversal, other flags, concurrent path
changes and I/O failures after preflight require separate evidence.

For reorder-python-imports 3.14.0 use the missing-input contract with
`profile: reorder-python-imports --exit-zero-even-if-changed FILE...`.
Supply the exact upstream or locally preflighted wheel alongside the pinned
classify-imports 4.5.0 wheel. The CLI reads named inputs in argument order
and opens a changed file for writing before reading the next file. A missing
input terminates the process with exit 1. Inspect both prefix-write witnesses
and the final bytes of all targets; an exit-code-only check misses those
changes. The repair stats every named input before entering the rewrite loop.
Its failure theorem covers any missing position independently of the content
rewrite. Replay both certificates and the native UTF-8 fixture under
`docs/research/001-reorder-python-imports/`. Use explicit distinct regular
file paths on a stable filesystem. Stdin, concurrent path changes, other flags
and I/O failures during writes require separate analysis.

For autoflake 2.3.1 use the missing-input contract with
`profile: autoflake --in-place FILE...` and the pinned pyflakes 4.1.0
wheel beside the original or repaired autoflake wheel. Use distinct, explicit
regular files, default settings, no excludes, and a stable filesystem. The
original deduplicates names with a set and can dispatch work to a pool. An
absent input contributes exit 1 while workers can still rewrite other files.
The certificate gives one admissible write order; compare each native trace in
its observed order with a permutation of the same targets. The repaired CLI
checks every named input before dispatch. Its absence theorem covers arbitrary
cleaning functions and worker schedules. Run the eight real CLI comparisons
and certificate checks in `docs/research/001-autoflake/`. The successful cleanup
model covers the recorded unused-import fixture. I/O errors after preflight,
recursive discovery and concurrent changes need separate evidence.

For isort 5.13.2 use the missing-input contract with `profile: isort FILE...`
and the exact original or locally preflighted wheel. See the inputs and
replay in `docs/research/001-isort/`. Use nonempty explicit, distinct Python
file paths with default configuration, serial sorting, stable paths and
successful I/O on existing files. Directory traversal, stdin, plugins and
alternate flags require separate analysis. The original records missing paths
and sorts the remaining files, exiting 0 if any sort was attempted. When
every argument is absent it exits 1. Compare target renames and final bytes
for each fixture. The repair rejects any missing input before sorting,
preserving all named targets, including the absence of the missing path.
The failure theorem is independent of how valid import text is sorted.

For the pinned OpenAI Cookbook patch CLI, use the same checker with
`kind: cookbook-context-before-write-v1`, `function: main`,
`failure: target_context_mismatch`, `required_writes: none`,
`target_contents: unchanged` and a nonempty `reference`. The source binding
recognizes the exact reviewed cell and one per-file regression schedule. Any
other edit requires a fresh review. In the original CLI, target reads use
the built-in read-only callback. Context matching and commit construction
operate in memory before `apply_commit` receives the write and remove callbacks.
Lean proves that a rejection at any position in this phase yields no target
writes and preserves the input disk. The frontend trusts the reviewed mapping
of the pinned Python phases to the model. A mismatch means the actual parser
rejected the context after its whitespace fallback rules. Check the diagnostic
when reproducing a rejection because the CLI can exit zero. The claim assumes
ordinary regular files, standard Python callbacks, a separate diagnostic stream
and no concurrent modification. Commit-time exceptions, crashes, and callers
supplying their own callbacks require separate contracts.

For python-patch-ng 1.18.1, supply `kind: patch-ng-context-before-write-v1`
with the same `main`, context mismatch and target-effect requirements as the
Cookbook contract. This backend reads at most 44,950 bytes to check the size
and digest of the release or the staged research repair. The generic source
limit remains 32 KiB. The release certificate covers two existing LF-terminated regular
files, each addressed by a single one-line replacement hunk, with default
options and successful filesystem operations on POSIX. On a mismatch,
`PatchSet.apply` records an error and keeps processing. A matching target is
renamed to its backup and opened for writing. Preserve both witnesses,
including the exit status, ordered target mutation events and final bytes.
The source binding trusts the reviewed correspondence between this release
and the Lean model for the two concrete inputs.

For the exact staged repair, the certificate covers any list of ordinary updates
to distinct existing regular files. If even one strict source-context check
rejects, the CLI exits 255 on POSIX, the target mutation trace is empty, and
the disk is unchanged. The model treats hunk validation and rendering as pure
functions and counts failures before it starts the commit. Report the trusted
mapping from the pinned Python to those functions. Fuzzy matching, file
creation/deletion, aliased paths, concurrent modifications and commit-time I/O
failures are outside this proof.

For the pinned Hermes Agent release helper, use `scripts/verify_batch.py`
with `kind: hermes-required-version-before-write-v1`, `function: update_version_files`,
`failure: missing_version_field`, `required_outcome: raise`, `required_writes: none`,
`target_contents: unchanged` and a nonempty `reference`. The two witnesses call
the helper with version `2.0.0` and release date `2026.1.1`. Exactly one
existing regular file lacks its version assignment. Both fixtures retain the
requested release date in the Python file. An unmatched substitution leaves
its input unchanged, but both files are still opened for writing and the
matching assignment changes. Record the helper's normal Python return value
(`None`), the ordered write events and the before/after bytes. The certificate
assumes successful I/O and binds the reviewed whole module to these two calls.
For the pinned staged repair, the same contract yields a universal theorem over
the read-only preparation results of both targets. A missing required field
rejects preparation. Rejection of either target raises an error, leaves the write
trace empty and preserves the entire disk. With two prepared texts, commit
writes the Python target then the TOML target and returns `None`. Report the
trusted link between the repair's field checks and these preparation results.
The theorem assumes distinct ordinary target files, no concurrent changes and
successful commit I/O. Failure during a write and the rest of the release CLI
are outside its scope.

For the supported exported Bash worker and its parallel xargs pipeline, use
`scripts/verify_worker.py`. Supply the contract kind
`bash-xargs-worker-exit-v1`, function `run_case`, command `claude`, failure
`executed_command_nonzero`, required_pipeline_status `nonzero`, and an independent
`reference`. The checker recognizes the two complete probe workflows. Other
worker bodies and invocations yield `unverified`. The proof concerns commands
that executed and exited normally. It assumes successful setup, cleanup and
diagnostics, and xargs returning nonzero when any completed child fails.

For a Go batch that opens and scans each path in sequence, use
`scripts/verify_handles.py` with the following contract. Count only handles
opened by this invocation. The checker matches the full supported source
form with the defer in the outer function or in a single-path helper.
It preserves line boundaries and rejects unknown statements and directives.
The source-to-model match is trusted. For the isolated file, assume
`os.Open` returns a fresh handle on success and none on failure, `scan`
borrows the handle and returns normally with success or an error, and each
deferred close releases its handle. The proof covers arbitrary finite batches
including early returns from open and scan errors. Record the open-handle
peak and the count remaining at function return as separate obligations.

```json
{
  "kind": "go-file-lifetime-v1",
  "function": "processFiles",
  "max_live": 1,
  "live_at_return": 0,
  "reference": "Your requirement for the batch's peak and final handle counts"
}
```

For the supported Go 1.22 `fanOut`, use `scripts/verify_capture.py`. Keep the
leading `//go:build go1.22` line. The whole-source matcher distinguishes the
range declaration that binds a fresh variable from the synchronized control
that assigns to one variable and gates all readers until the loop ends.

```json
{
  "kind": "go-loop-capture-v1",
  "function": "fanOut",
  "go_semantics": "1.22",
  "binding": "iteration_value",
  "at_return": "each_input_occurrence_once",
  "reference": "Your requirement for per-iteration arguments and completion before return"
}
```

Count each input position separately, including repeats. A worker takes its
index from its launch and carries that index with its callback argument in the
model. The Lean proof allows every completion order. On return, completed
(value, index) pairs form a permutation of the indexed input. This also proves
the count for each value. Callback order is unspecified.

The source binding, Go range and synchronization semantics are trusted.
Assume the file is included with Go 1.22 semantics, input values are stable,
the callback consumes its argument and returns normally, and the isolated
WaitGroup operations succeed. To project an execution, group the launches and
retain the worker completion order. Fresh iteration cells make later range
assignments independent of earlier argument reads. The shared control's
channel close orders every assignment before every read. A worker with a
callback in progress remains pending. Its deferred Done follows callback
return; Wait is reached only after the last launch. The claim applies when
fanOut returns. The contract covers argument delivery and callback completion;
external work started by the callback needs its own contract.

For Python's supported memoized `fib`, use `scripts/verify_cache.py`. Supply
the independent contract below. The checker reads the AST of the whole module,
including the initializer, negative guard, lookup, recursive calls and write.
It recognizes a write of the returned value and the regression that writes
`result + 1`. Other executable forms yield `unverified`.

```json
{
  "kind": "python-fib-cache-v1",
  "function": "fib",
  "cache": "_MEMO",
  "invariant": "fibonacci_entries",
  "across_calls": "correct_results",
  "negative": "ValueError_unchanged",
  "reference": "Your requirement for Fibonacci results and shared-cache behavior"
}
```

Assume sequential calls with plain integers, standard Python builtins, sufficient
resources and exclusive ownership of the dictionary. The source-to-model match
is trusted. Lean threads the updated cache through the left recursive call,
the right recursive call and each subsequent top-level call. Starting from an
empty cache or any cache of correct entries, each returned value equals the
Fibonacci specification and every entry remains correct. A negative input
raises `ValueError` with the same cache. For a counterexample, report both
the first corrupting write and the subsequent read.

For a Java formatter shared by concurrent callers, use `scripts/verify_date.py`
with the complete supported `TimestampFormatter` class. Its field initializer,
imports, method signature, pattern and return statement bind the source to
the corresponding library model. Other forms yield `unverified`.

```json
{
  "kind": "java-date-concurrency-v1",
  "function": "TimestampFormatter.format",
  "pattern": "yyyy-MM-dd HH:mm:ss",
  "result": "own_input_sequential_format",
  "reference": "Your requirement for per-call results under concurrent access"
}
```

Use isolated formatting of each method's own input type as the reference.
Assume a fixed formatter configuration, standard JDK classes, stable non-null
inputs in the formatter's domain, and normal completion. The checker trusts
the whole-source match and the relevant library semantics. In the
`SimpleDateFormat` witness two calls set the same calendar before the first
call reads its date fields. This models one possible interleaving. For
`DateTimeFormatter`, each invocation uses its own print context with the
immutable shared formatter. For every admitted trace and every call that
returns, Lean checks equality with the isolated result for that call. The
contract concerns interference; the calendar conversion and pattern rendering
are supplied by the sequential JDK formatter. Report scheduling assumptions,
each call's own input and the expected and observed strings.

For the supported JavaScript `isValidList` module, use `scripts/verify_list.py`
with the language contract below. Each input is a primitive JavaScript string.
A word contains one or more ASCII letters, digits or underscores. A valid list
contains at least one word. Each later word follows one comma and zero or more
ECMAScript whitespace or line-terminator units. The entire string must match.

```json
{
  "kind": "js-word-list-language-v1",
  "function": "isValidList",
  "language": "nonempty_comma_separated_words",
  "reference": "Your requirement for the accepted list syntax"
}
```

The checker binds the complete module to one of two anchored, flagless
expressions. Lean interprets concatenation, optional matching and repetition
over classified UTF-16 units. It compares that language with an independent
grammar that builds lists from word lengths and separator padding. The
source matcher, the classification table and the correspondence between
these regex operators and standard JavaScript builtins are trusted. The
result concerns Boolean acceptance only. Matching cost remains unverified.

### Step 3: Run the installed checker

The checker writes the Lean obligation in a temporary directory. The reviewed project may be read-only if the process can write temporary files elsewhere. If the sandbox prevents this, report the installed command's actual `unverified` status and exit code 2. A separately replayed certificate can be reported as a separate experiment. To obtain a verdict from the installed checker, rerun it unchanged with a writable temporary directory.

From this skill's directory, pass paths to the original module and contract:

```sh
# Integer predicates and stable deduplication
python3 -I scripts/lean_review.py SOURCE.py CONTRACT.json
# Target match failure during batch preparation
python3 -I scripts/verify_batch.py SOURCE.py CONTRACT.json
# Exit status of an exported Bash worker and xargs pipeline
python3 -I scripts/verify_worker.py SOURCE.sh CONTRACT.json
# Peak and final count of handles owned by a Go batch
python3 -I scripts/verify_handles.py SOURCE.go CONTRACT.json
# Per-iteration capture and completion in the supported Go 1.22 fanOut
python3 -I scripts/verify_capture.py SOURCE.go CONTRACT.json
# Fibonacci results and dictionary integrity across sequential Python calls
python3 -I scripts/verify_cache.py SOURCE.py CONTRACT.json
# Date formatting under concurrent calls
python3 -I scripts/verify_date.py SOURCE.java CONTRACT.json
# Whole-string acceptance for a comma-separated list of words
python3 -I scripts/verify_list.py SOURCE.js CONTRACT.json
```

Capture stdout and the exit code. The checker reads the module as data and
translates its supported syntax to Lean. A bounded search proposes a candidate integer
witness when it finds a mismatch. Lean must certify the conflicting outputs at
that input. When the search finds no witness, `verified` requires a Lean proof
of equivalence over all integers. An inconclusive proof yields `unverified`. If execution is unavailable or the process fails without a
valid result, report the reason and mark verification incomplete.

### Step 4: Interpret and report the result

Report the mode, checker status, source path, function, contract reference and
input domain. For a certified result, include the relevant source line, source SHA-256,
and the generated Lean certificate or its artifact path. The decoded
`lean_certificate` text can be saved as `Review.lean` and replayed with
`lean Review.lean`.

| Status | Exit | What the evidence supports |
|---|---:|---|
| `verified` | 0 | Lean certified the selected typed obligation for every input in the reported domain. |
| `counterexample` | 1 | Lean checked the conflicting outputs at the reported input. Include expected and actual outputs or operation counts, then establish whether that input can reach the function under the stated contract. |
| `unverified` | 2 | Report the diagnostic, such as unsupported syntax, a missing executable or an uncertified obligation. |

For a reachable mismatch, explain the defect using the Iron Law:
**Symptom → Source → Consequence → Remedy**. Anchor the source in the governing
requirement and exact implementation. When an application precondition excludes
the returned witness, retain the mathematical result and mark behavior on the
permitted domain unresolved. Before attributing a regression to a change, check
the base revision against its applicable contract. Keep this result scoped to
contract verification and omit decay risk codes and Health Scores.

For multi-file CI gates, identify the exact source digest, invocation, contract
and filesystem assumptions. Require the source-bound Lean proof and replay the
real CLI on isolated files. Compare exits, ordered target mutations and final
bytes for failure at each tested position and for a successful update.
Check config and version records too. If the success control cannot update
the intended files, unchanged failure outputs cannot establish protection.
Report a blocked replay separately from the kernel verdict. Recheck changed
arguments, dependencies or environment before reusing an integration result. Keep
verification optional on new implementations and route `unverified` to native
tests or review. [Experiment index and replay commands](https://github.com/hyhmrright/brooks-lint/blob/main/docs/research/001-evidence.md).
