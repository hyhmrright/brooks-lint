# Public npm 2.1.0 acceptance record

On 2026-12-02 (Asia/Shanghai), a fresh project installed `brooks-lint@2.1.0` by name from the public npm registry with an empty cache. The release-day CDN initially returned a cached 404. A retry with another empty cache succeeded. The CLI reported `2.1.0` and installed the skills with `brooks-lint install codex --project`. The downloaded tarball matched the tested candidate byte for byte (SHA-256 `7036e97868933560d8b4a3347d24d608f90016ec96ba6970f2199801e76b0475`). The [lockfile](package-lock.json) preserves the resolved public tarball URL and its SHA-512 integrity field.

A real Codex CLI session read the installed skill instructions and ran the installed checker separately on the two files against the [shipping contract](shipping.contract.json). Order subtotals are plain Python integers in cents. The example policy grants free shipping at 5,000 cents and above.

| Source | Checker status and original exit | Result | Lean 4.19.0 certificate replay |
|---|---|---|---|
| [Original](shipping_bug.py) | [counterexample, 1](bug.json) | At 5,000 cents the implementation returned false and the contract required true. | [bug.lean](bug.lean), exit 0 |
| [Fix](shipping_fix.py) | [verified, 0](fix.json) | The translated predicate agrees with the contract for all integers. | [fix.lean](fix.lean), exit 0 |

The [two Codex tool-call excerpts](codex-events.json) preserve the commands, stdout and shell exit codes from the release-day session. The first shell command printed each checker's individual exit code before its final reporting step. The second independently invoked Lean on each emitted certificate and checked the source, contract and checker hashes. These observations concern the two supplied implementations and this contract.

## Reproduce from the repository root

Use Node.js 20+ with npm, Python 3, Lean 4.19.0 on PATH, network access to the public registry and a writable temporary directory. This command installs from the locked public tarball into a fresh directory and cache, compares the installed checker's full results with the archived JSON and rechecks both certificates.

```sh
python3 -I docs/research/npm-2.1.0/replay.py
```

On Linux, the [Validate workflow](../../../.github/workflows/validate.yml) runs this command with Node.js 22 and the pinned Lean kernel. Open a [Validate run](https://github.com/hyhmrright/brooks-lint/actions/workflows/validate.yml), select `validate (22)`, then expand **Replay public npm 2.1.0 shipping acceptance**. The log records checker exits 1 and 0 for the original and fix respectively, followed on each line by Lean replay exit 0. A mismatch fails the job.

To repeat the interactive-agent part manually, use Git and an authenticated Codex CLI with model access. This command makes a live model call, then independently checks both outputs against the release record. The comparison resolves the reported input path within the temporary project and compares every other checker field verbatim after JSON decoding. Model narration may vary.

```sh
python3 -I docs/research/npm-2.1.0/replay.py --codex
```

## Case 001 · Multi-file version update

From the repository root, use CPython 3.10+, Bash and `touch` alongside the npm and Lean prerequisites above:

```sh
python3 -I docs/research/npm-2.1.0/replay.py --case 001
```

The Linux `validate (22)` job runs this command in **Replay public npm 2.1.0 multi-file update acceptance**. A fresh npm installation supplies `verify_batch.py` and its Lean resources. The checkout supplies the [pinned logic-lens implementations and metadata](../logic-lens-001/upstream/), [contract](../logic-lens-001/contract.json) and [expected results](../logic-lens-001/results.json). The replay regenerates the two certificates, compares their bytes with the archived files, checks the theorem statements and audits their axioms with Lean 4.19.0.

| Implementation | Installed checker | Observed when the second file lacks its version field |
|---|---|---|
| [Original certificate](../logic-lens-001/certificates/buggy.lean) | `counterexample`, exit 1 | The script exited 1 after opening `package.json` for writing. Its final bytes were `{"version": "2.0.0"}\n`. |
| [Repair certificate](../logic-lens-001/certificates/fixed.lean) | `verified`, exit 0 | The script exited 1 with an empty write trace. All six files retained their initial bytes, including `{"version": "1.0.0"}\n` in `package.json`. |

Here `\n` denotes one newline byte. Across 18 fresh filesystem runs, the harness checks ordered target write-opens and reads back every target byte. For each implementation it exercises a missing match at each of six positions, a successful update, a failing post-write validator and a same-version rewrite before a later mismatch. The last control distinguishes a write from a byte change. The repair theorem covers required-match failures during patch preparation. The post-write validator runs after the writes and has its own exit status.

The [GitHub Release](https://github.com/hyhmrright/brooks-lint/releases/tag/v2.1.0) points to `d3caeb815a2447e425f8e432b4a1c1e29b5dd5a8`. Its [release CI](https://github.com/hyhmrright/brooks-lint/actions/runs/46688428823) validated the candidate. The public npm installation above took place after publication. The [post-publication CI](https://github.com/hyhmrright/brooks-lint/actions/runs/46693722874) and [Pages deployment](https://github.com/hyhmrright/brooks-lint/actions/runs/46693720519) cover the DSH index and installation guidance on `4b99247`.
