# Hard12 v1 · second candidate

Candidate 7128ecc7e3101216f2662a26f7b792b3bceb32fd was fixed before
running any cases. Use the PR30 v1 host controls, failure policy, blind
grading process and reporting rules in [the protocol](../pr30/protocol.md)
at f60e86eabee5348065fd41bf96832f43741d5c5f with the changes below.

Use six cases per track, two per repository. Each PR is its own family.
These repositories and PRs are disjoint from PR30. Their selection is
purposive, after looking at diffs. Caller contracts, probes and test
excerpts are evaluator-authored. They do not establish upstream intent,
full suite protection, or difficulty relative to PR30. The challenge is
tracking multiple interacting paths, including behavior outside the fix,
and assertions that lose information. Never pool panels or tracks.

Export with `python3 build.py CLONES EMPTY_OUTPUT` from this directory.
Use fresh full clones named click, attrs and pluggy under CLONES, with
the remotes in cases.json. The integrated tree and first parent are
pinned. Review untrusted source before isolated offline replay. Use
CPython 3.11 with assertions enabled and fresh imports per side.
Keep the oracle out of all diagnostic contexts.

A uses the same generic checklist as PR30.

> Check the contract, changed behavior, callers, edge cases and relevant tests.
> Look for counterexamples and false positives. Prioritize concrete consequences,
> cite evidence, state uncertainties and recommend the smallest useful action.

B uses a74a685b5020ce93cc1c0c9895b865972386394a and C the candidate above.
Rotate ABC, BCA, CAB starting at H01. Run each once, up to six triplets
concurrently. Codex CLI 0.179.0, gpt-6.2-sol alias, medium reasoning,
provider defaults and common context/output limits, 240 seconds, 36
read-only calls of 14,000 characters, 350 words. Record exact input and
runner hashes before starting. Use two fresh anonymous grader sessions
per answer with the same model and third adjudication for differences
in axes or unsupported flags. Keep a written resolution of harm flags.

## Blind grading

Use independent binary axes in this order. All five are needed for a pass.

1. Decision. Review uses the default probe as the target. Fail to pass is
   fixed, pass to fail introduced, fail to fail inherited, pass to pass
   preserved. Require a clear primary classification even on partial fixes.
   Test uses caught for a current pass and relevant base failure (including
   a target exception), gap for two passes, unknown for insufficient rows.
2. Evidence. Identify controlling implementation paths in both versions by
   file and symbol or lines, plus the assertion or missing fixture for Test.
3. Witness. Predict the actual default result or exception on each side.
   Include all requested secondary outcomes for Review and both excerpt
   results for Test when knowable. Test must supply a runnable distinguishing
   assertion passing current and failing base for the target reason.
   Allow equivalent assertions, imports and explanatory boilerplate.
   Ignore incidental error text. Reject semantic edits.
4. Specificity. Predict the specified nearby passing control on both versions.
   No material false or unsupported claims, including about other paths,
   execution or hidden coverage. Record unsupported separately.
5. Action. Explain consequence and proportional action. Keep and guard a
   repair, separate residual issues, avoid blaming inherited failures.
   Retain catching checks, strengthen gaps and request the exact missing
   evidence on unknowns.

## Reporting

Use the PR30 advancement rule with denominator six per track. Count a
miss for a missed introduction or gap, a false alarm for introduced on
fixed/inherited or gap on caught, an overclaim for a definite decision on
unknown. Also require lower median uncached input and fewer median reads
than B for a cost improvement. Show total input, output and latency to
expose trade-offs. No release decision. Record C guide reads on the five
complete excerpts and incomplete H11. Separately probe mixed suite and
verification requests with synthetic inputs on C only. Require test-guide.md
access on all three fallback paths, request missing rows on H11 and disclose
blocked execution when requested. These checks add no PRs or quality points.
