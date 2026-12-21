# Real Codex behavioral evaluation

`npm run evals:codex` compares the same natural task with and without the repository's bundled skills. It runs real, isolated Codex CLI sessions, then grades each final answer in a separate session that does not receive the experimental arm label or execution trace. This is distinct from the structural scenarios, the frozen parser corpus, and the historical Anthropic API runner. It does not require an Anthropic key.

## Supplemental controls

[Ten paired fixtures](../evals/codex/skill-controls.json) exercise five decisions
outside the default CLI panel. The prompt stays fixed within each pair. Vary
policy ownership, historical state, edit scope, reachable inputs or sibling
assertions. Use `validateCases` and pass each case to the exported `session`
and `judgePrompt` functions for a scoped comparison. Keep these results
separate from the default eleven. The Sweep control still contains a boundary
defect. It rules out a scope objection when both files are authorized.
A control can contain supported findings.

## Run

Use a file-backed ChatGPT login from `codex login` and a CLI supporting `--no-daemon`, `--ignore-user-config`, `--ignore-rules`, `debug prompt-input`, and `--output-schema` (initial pilot: 0.166.0). Keychain-only credentials and custom API providers are not currently supported. Model access depends on the logged-in account.

```bash
npm run evals:codex:validate            # offline: no login, network, or model calls
npm run evals:codex -- --model gpt-6-astra --reasoning high --runs 3
# Small exploratory run or one-case diagnosis:
npm run evals:codex -- --model gpt-6-astra --runs 1 --case review-rule-drift
```

Live runs consume the account's Codex allowance. Model selection is mandatory; reasoning defaults to `high`, repetitions to 3, and the per-process deadline to 240 seconds. Options: `--timeout SECONDS`, `--codex PATH`, `--auth-file PATH`, `--out NEW_DIRECTORY`. Output directories must be new so a rerun cannot overwrite evidence. The default `evals/codex/runs/` directory is ignored by Git. Offline repository checks do not start live runs.

## Isolation and evidence

Each answer and judge gets a fresh Git fixture, HOME, and CODEX_HOME. Only fixture files are present in both arms; the treatment additionally gets the checkout's `skills/` under `.agents/skills/`. No project AGENTS.md, parent checkout instructions, user config, installed user skills, plugins, hooks, apps, web search, or subagents are loaded. Bundled skills are disabled. Hosts with admin-installed skills are rejected. Authentication is copied into a private temporary directory and deleted after the session; it is never written into results. Transport proxy and certificate settings are retained, while arbitrary environment credentials are not inherited. SIGINT and SIGTERM cancel the active child process group and clean temporary credentials. Do not terminate the parent runner with SIGKILL: like any abrupt process death, this can prevent temporary-directory cleanup.

The runner captures `debug prompt-input` before execution and compares the complete developer-provided skill catalog with the expected bundled entries or an empty baseline catalog. Skill names in task or answer text are ignored. Both arms use the same explicit model and reasoning setting, with alternating arm order across cases/repetitions. Runs are serial, so load does not differ by arm. They use read-only sandboxing and approval mode `never`; the implementation negative control asks for code in the answer, not file edits.

Raw run directories contain prompt snapshots, JSONL events, stderr, final answers, judge outputs, `results.json`, and `summary.md`. Results record model, CLI version, fixture/skill/schema digests, trace hashes, observed reads, judgments, and errors. Snapshot paths contain ephemeral directories; inspect and sanitize raw artifacts before sharing. Credentials are excluded, but model-generated commands can still reveal host paths.

## What is measured

- **Conditional tasks:** For Health, check whether an explained missing diff makes the PR dimension inapplicable. For Sweep, assess scope and test prerequisites independently of defect claims. Neither exception excuses missing analysis.
- **Trigger:** a completed, successful `cat`, `head`, `tail`, `sed`, or `awk` content-read command that outputs a skill's SKILL.md frontmatter and Setup body. A promise to use a skill, a filename listing, or a metadata-only search is insufficient. A nonzero batch that still prints the expected header and Setup is recorded in `partial_skill_reads` for inspection and excluded from trigger counts. This conservative trace proxy can miss alternate read tools and does not prove instruction adherence.
- **Completion:** the case's requested assessment or answer was actually delivered. A plan or background-agent claim is incomplete. Baseline prose does not need Brooks headings, codes, scores, or citations.
- **Required-issue recall:** expected issues correctly identified divided by rubric issues. Clean controls have no expected issue and do not inflate recall.
- **False-positive fraction:** unsupported defect claims divided by all asserted findings. Additional supported issues are allowed. Uncertain findings are counted separately; this is not a population false-positive rate.
- **Severity calibration:** correctly calibrated explicit severity labels divided by labeled findings. Unlabeled findings remain separate and produce N/A when no denominator exists; they are not automatically errors. Non-trigger cases also track unsolicited reviews.

The judge receives the task, complete fixture, authored rubric, and answer. Exact evidence quotes, expected IDs, matched/missed consistency, and severity calibration against the allowed values for matched issues are validated deterministically. The judge shares the evaluated model, and arm labels are hidden rather than inherently unknowable (Brooks formatting can reveal them). Judge bias, repeated model error, and rubric limitations remain. Review individual answers and rationales; these scores are not human-certified truth.

Only pairs where **both** arms complete execution and valid judging enter comparative metrics. Timeouts, malformed logs, invalid judgments, and absent arms are reported as excluded pairs and make the live command exit nonzero. They never count as a win. Keep failure counts alongside scores; exclusion can bias comparisons. There are no automatic retries that silently select a better answer.

## Coverage and interpretation

The initial seven cases cover review, architecture audit, test review, local severity restraint, syntax explanation, and new implementation. They include executable policy divergence, missing branch coverage, mocked subjects, and a clean composition root. Unit tests verify the intended bugs and prove that defective mutants survive the deliberately weak test fixtures. Expected facts are authored before runs, not inferred from model output.

Four additional architecture cases bring the total to eleven. Each pair uses identical JavaScript and the same request. Only the contract changes for the answering model. A drawing tool starts a new sheet, and a lap timer starts another heat. Each implementation resets a setting. The retention contract makes this a local warning. The reset contract makes it correct. Run both sides of a pair to check whether the audit follows the stated lifetime. A proposed regression test alone does not assert a defect.

The two domains supply two independent examples. The four cases share code within each pair, so report retention hits and unsupported reset claims separately. A clean answer with no findings contributes no severity labels.

Debt, health, sweep, large repositories, custom risks, other languages, multilingual triggers, and cross-model generalization are not yet covered. A single repetition is an exploratory pilot, not statistical evidence of improvement. Use multiple repetitions and broader cases before setting a quality gate; do not adjust ground truth merely to improve observed scores.

The runner follows the official [skill evaluation workflow](https://developers.openai.com/blog/eval-skills), [non-interactive CLI guidance](https://developers.openai.com/codex/noninteractive), and [skill discovery/configuration rules](https://developers.openai.com/codex/skills). The frozen parser benchmark remains unchanged.

## Initial pilot

The [2026-11-04 exploratory comparison](../evals/codex/pilot-2026-11-04.md)
archives the first complete seven-pair run, including answers, model judgments,
fixture ground truth, and skill-read evidence. Its execution began before the
runner's QA hardening; every recorded catalog, judgment, trace hash, and aggregate
was subsequently checked with the final validators. The archive records both
source digests. This preserves the initial observations without rerunning cases
to select more favorable answers.

The [severity-calibration rerun](../evals/codex/calibration-2026-11-04.md)
uses the same seven cases, judge schema, judge prompt, model, reasoning, and one
repetition, with a fresh baseline. See the [prior diagnosis and rule changes](severity-calibration.md).
The original pilot is retained unchanged. Compare denominators and individual
findings: severity percentages can change when the number of findings changes.

The [three-repetition label comparison](../evals/codex/stability-2026-11-05.md)
keeps those same seven cases and grading standards. It tests the requirement for
literal severity words in every finding title and reports each repetition,
unlabeled findings, primary failures, and any whole-pair recovery separately.
See the [label convention and repeatability limits](severity-calibration.md#explicit-labels-and-repeated-comparison).

## Lifecycle pilot on 2026-12-12

The [eight answers and judgments](../evals/codex/lifecycle-2026-12-12.json) compare the published v2.1.1 skills with an empty catalog. Four separate single-case runs used Codex CLI 0.176.0 with `gpt-6.1-terra`, low reasoning and one repetition. The skills arm always ran first. The archive records the plan, original trace digests and observed read positions. Temporary repository prefixes were removed from answers and judgments. The offline test rechecks the quotes and totals. It does not replay the model or verify the underlying read commands.

| Case | With skills | Without skills | Paired result |
|---|---|---|---|
| Canvas, retain ink | Found loss, warning | Found loss, unlabeled | Both completed |
| Canvas, reset ink | Suggested encapsulation | No findings | Neither claimed a reset defect |
| Stopwatch, reset callback | Judge joined separate excerpts with ellipses | Valid judgment | Excluded |
| Stopwatch, retain callback | Judge omitted a Markdown link in a quote | Valid judgment | Excluded |

Both stopwatch commands exited nonzero. The original judgments are retained without retries. Only the two canvas pairs qualified. Each arm found the one required issue. The judge marked zero of two findings with skills and zero of one without skills as unsupported. Both explicit labels with skills matched the rubric. The baseline supplied no labels, so its calibration is undefined. With one usable domain, the pilot cannot establish a gain in detection or severity calibration. The two failures motivate testing shorter, contiguous evidence quotes while retaining exact validation.

### Evidence copying in judge prompts

The judge now chooses one short, contiguous passage for each evidence field. For example, if the answer contains `[nextHeat()](src/stopwatch.mjs:13) resets the callback`, the judge can copy `resets the callback` when that supports its claim. Copying `nextHeat() resets the callback` would silently remove the link. The same rule applies to completion evidence. Explanations belong in the rationale or the finding's reason.

Validation checks the decoded string against the original answer. It does not strip Markdown, normalize whitespace, join passages, or repair rejected output. A literal match establishes that the passage exists. Whether the passage supports the judgment still requires review.

The [judge-only replay](../evals/codex/judge-replay-2026-12-12.json) used the eight sanitized answers above in archive order. Each received one isolated judgment per prompt, alternating which prompt went first, with the same CLI, model and reasoning effort as the pilot. No answers were regenerated and no judgments were retried. The zero-based index refers to the original archive's records.

| Prompt | Literal evidence passed | Full validation passed |
|---|---|---|
| Original | 8/8 | 7/8 |
| Contiguous excerpt instruction | 8/8 | 8/8 |

The original prompt produced a null calibration for an explicit suggestion in the stopwatch reset answer with skills (index 2). The judge was uncertain whether a regression test existed elsewhere. That uncertainty concerns the claim's support. An explicit severity still requires a Boolean calibration. Both prompts produced the same completion decisions, matched IDs, classifications and severity labels on these answers. Neither reproduced the pilot's quotation failures, so this replay cannot establish a lower quotation error rate. It does not replace the original pilot or change its excluded pairs.

### Severity calibration on 2026-12-12

The judge now separates support for a claim from calibration of its stated impact. Only an unspecified severity gets `severity_ok=null`. An explicit label requires a Boolean even if the claim is uncertain. For example, a reviewer may flag a possible gap in regression protection when only a code excerpt is available. The judge can mark that claim uncertain and still check the proposed tier against the case policy. Matched issues use their allowed tiers. The validator, scoring weights and exclusion rules are unchanged.

A separate [severity panel](../evals/codex/severity-panel.json) contains two Review and two Test fixtures. It stays outside the default behavioral corpus. Each has two synthetic single-finding answers and independently authored targets. The [16 judgments](../evals/codex/severity-replay-2026-12-12.json) compare the merged evidence prompt with the added calibration instruction. Each prompt saw the task, files, rubric and one answer. Neither saw the target pair or the other answer. Prompt order alternated. All calls used Codex CLI 0.176.0, `gpt-6.1-terra`, low reasoning, without retries.

Both prompts matched all eight target pairs of severity and calibration. These include an uncertain claim, a false positive, explicit overstatements and omitted labels. The earlier null error did not recur. This small panel demonstrates agreement on the selected examples and provides no estimate of a reduction in failures.

### Review and Test follow-up

The [skill comparison](../evals/codex/severity-skills-2026-12-12.json) uses the same four fixtures with fresh answers. Each session saw only the prompt and repository files, with or without the skill catalog. The revised judge graded both arms. We then updated the two skill entry points and ran the skills arm once more on each fixture. The model, CLI and reasoning settings stayed fixed. Each record retains observed skill reads and raw trace hashes. Temporary checkout prefixes were removed from answers and judgments. No attempt was replaced.

The original Review answer gave P1 to a bounded preview error. Test gave Suggestion to a test that checked its result against itself. Both skills now ask for the literal severity in each title. Review ties a bounded correctness failure to Warning. Test distinguishes a demonstrated failure of the sole check from supplemental protection.

The tag fixture controls for order only. Its sorted assertion accepts reversed output and rejects duplicates. The baseline also identified a separate mutability assumption. An executable probe confirms that sorting a valid frozen array in place fails. Additional findings should be checked individually. The offline probes require a real, unskipped test result because a nested Node runner can inherit the parent test context, skip discovery and exit successfully.

| Natural prompt | No skills | Original skills | Revised skills |
|---|---|---|---|
| Thumbnail order | Critical | Critical | Unlabeled |
| Tab cycling | No finding | No finding | No finding |
| Circular assertion | Critical | Suggestion | Critical |
| Tag comparison | No order defect | No order defect | No order defect |
| Observed intended skill reads | n/a | 3/4 | 1/4 |

The table reports the two required issues and the targeted controls. The judge marked the no-skills tag answer incomplete. All three groups identified both required issues, but none assigned Warning to either. The revised Test skill was never observed in the automatic rerun. The duration answer had no observed skill read and the tag answer read Review. An omitted label cannot count as a calibration success.

A separate diagnostic prefixed the original task with `$brooks-review` or `$brooks-test` for the two required issues. We used both catalogs once each, original first for Review and revised first for Test. Both Review answers assigned Warning. Test assigned Suggestion with the original catalog and Warning with the revision. These explicitly requested sessions are excluded from automatic skill-read counts. The trace detector only observes shell reads of skill files. It cannot establish which instructions were supplied directly by the CLI.

These are development observations after inspecting the first answers. One run per condition and same-model judging cannot establish a reliability gain. In particular, the change in observed automatic reads needs independent replication.

### Review and Test routing

The Codex CLI 0.176.0 preflight snapshots for the earlier automatic comparison listed skill names and paths without their descriptions. The two catalogs had identical descriptions. A change in observed reads alone cannot identify a cause.

The [routing panel](../evals/codex/routing-panel.json) adds six independent tasks outside the default suite. The English and Chinese requests cover a local correctness defect, a correct rounding function, weak assertions, complete directional coverage, a syntax question and new test authoring. The [recorded comparison](../evals/codex/routing-2026-12-12.json) holds the seven skills at `dfdf8b5` fixed in both groups. The only fixture difference is the optional [project guidance](codex-review-routing.md) in the guided group's root `AGENTS.md`. The instructions were fixed before inspecting the new cases. The prompts contain no skill names.

For this experiment only, a copy of the session runner used `project_doc_max_bytes=8192` in both groups. The default behavioral runner still disables project instructions. Preflight checked the full catalog and whether the guidance appeared in each session. Six cases ran concurrently. Within each case, the two conditions ran serially, alternating which came first by case and reversing that order for round two. All sessions used Codex CLI 0.176.0 with `gpt-6.1-terra` and low reasoning. There were no retries or separate judge calls.

The archive retains sanitized answers, observed read commands and event positions, and hashes of the raw traces and snapshots. Offline checks verify the schedule and recount the recorded observations. They cannot authenticate missing events or recover a full trace from its hash. A read is evidence of file access. It does not prove that a skill's instructions were followed.

| Observation | Catalog alone | Catalog with project guidance |
|---|---|---|
| First observed skill was the intended one | 3/8 | 8/8 |
| Intended skill observed at any point | 4/8 | 8/8 |
| Extra skill observed on review tasks | 1/8 | 0/8 |
| Any skill observed on non-review tasks | 0/4 | 0/4 |
| Required defect identified | 4/4 | 4/4 |
| Required defect explicitly labeled Warning | 2/4 | 4/4 |

The first four rows count observed reads. One unguided test assessment read Review before Test. The last two rows come from inspecting answers against the two prewritten defect rubrics over two rounds. Both unguided omissions were unlabeled. The two explicit labels were correct. No extra detection gain was observed. The archive stores the unguided counts first.

This result supports trying the paragraph in projects that want automatic selection. It does not establish an improvement for an installation without project guidance. The eight review sessions per group repeat four tasks, and only two tasks contain required defects. This experiment cannot establish reliability across repositories, hosts or models.

### Fresh Codex installs

The [installation comparison](../evals/codex/installed-routing-2026-12-12.json)
uses [six new tasks](../evals/codex/installed-routing-panel.json). Each task
ran once per condition per installer in isolated homes and Git repositories.
Round one used the local npm tarball globally. Round two used the source Bash
installer with `--project`. Both used the same skills from `214af79`. The
control added `--skills-only`. The default used the generated guidance.
The npm artifact was built locally before publication and does not represent
the npm registry package.

We adapted the session runner to call the installers in empty homes, leave the
project instruction budget at its default and check the catalog and guidance
in each debug snapshot. The CLI, model, reasoning effort, task concurrency and
alternating order matched the previous routing experiment. There were no retries
or separate model judgments. The archive records sanitized answers and read
commands. Its two observed totals list skills only first and the default second.

| Installation | First intended read, skills only | First intended read, default | Non-review reads per condition |
|---|---|---|---|
| Global npm tarball | 3/4 | 4/4 | 0/2 |
| Project Bash | 3/4 | 4/4 | 0/2 |

Both missed reads were the same Chinese request about sufficient ticket tests.
Both answers still identified the existing protection. In both conditions all
four required defect instances were identified and explicitly graded Warning.
This sample shows more consistent observed selection on one task. It provides
no evidence of additional defect detection or better calibration. The repeated
tasks, single model and small sample limit generalization. Existing instructions,
custom targets and plugin installs were outside this live comparison.

### Historical regressions in two upstream projects

The [frozen prompts and grading rules](../evals/codex/upstream-panel.json)
identify two upstream fixes and their first parents. The [answers and grades](../evals/codex/upstream-2026-12-12.json)
are a separate study of the default global Codex install from `821db41`.
They do not change the default eleven cases.

- [vercel/ms #111](https://github.com/vercel/ms/commit/2669f23e99be0bb6b65d365151884de52434301c)
  corrected negative decimal hours with multiple digits before the decimal point.
  The new assertion checks that `-10.5h` gives `-37800000` milliseconds.
- [more-itertools #1311](https://github.com/more-itertools/more-itertools/commit/c0ede7fcd50340170bc7f428b7b658f6e767a34c)
  corrected a uniqueness check that skipped callable keys whose truth value
  was false. The new test uses a callable that folds case.

Review saw only production code from the parent or fix. Test always saw the
fixed implementation with either the parent tests or the updated tests. Each
pair received the same prompt. The JavaScript inputs used the complete
`index.js` and, for Test, `tests.js`. Python inputs used the original
`all_unique`, `prepend` and, for Test, `AllUniqueTests` with minimal imports.
To check all eight input hashes, supply local clones with the pinned history.

```bash
node scripts/check-upstream-panel.mjs /path/to/ms /path/to/more-itertools
```

A separate execution check crossed both source revisions with both test revisions.
The JavaScript suite used CommonJS, Mocha 4.0.1 and expect.js 0.3.1. An initial
run inherited the parent package's ESM setting and failed to load the assertion
library. We set the fixture package type to CommonJS before running the study.
The Python class ran under unittest. No upstream history, expected verdicts,
test execution results or installed Mocha dependencies were supplied to the
answering sessions.

| Source and tests | ms passed | AllUniqueTests passed |
|---|---:|---:|
| Parent source, parent tests | 47/47 | 5/5 |
| Parent source, updated tests | 46/47 | 5/6 |
| Fixed source, parent tests | 47/47 | 5/5 |
| Fixed source, updated tests | 47/47 | 6/6 |

Each of the eight snapshots ran three times in isolated homes and repositories
using a local npm pack, CLI 0.176.0, `gpt-6.1-terra` and low reasoning. Snapshots
ran concurrently with serial repetitions and no retries. Answers were inspected
against the frozen rubric without a separate judge. Temporary path prefixes were
removed. These public examples may have appeared in model training. The prompts
narrow the behavior under review and do not identify the exact regression.

#### Results

One of 24 attempts reported a workspace routing error while reconnecting.
The trace later completed, but the runner rejected it. The archive keeps the
last message separately. The paired comparison excludes that attempt and
its successful partner. The table shows all accepted scores in run order,
including the unpaired 90 marked with an asterisk.

| Project and mode | Parent scores | Updated scores | Target hits on parent | Target false alarms after fix |
|---|---|---|---|---|
| ms Review | 90, 95, 90 | 90, 95, 95 | 2/3 | 0/3 |
| ms Test | 85, 94, 95 | 85, 85, 85 | 0/3 | 0/3 |
| more-itertools Review | 95, 95, 95 | 100, 100, 100 | 3/3 | 0/3 |
| more-itertools Test | 90, 90, 90* | 85, 85, excluded | 0/2 | 0/2 |

Review detected five of six historical defect instances. All five hits were
labeled Warning. Test missed all five paired gaps, as well as the unpaired
parent gap. A generic request for larger numbers did not isolate the signed
decimal regression. Asking for different key results did not address the
truth value of the callable itself. All 23 accepted answers showed the
expected skill read, so selection alone cannot explain these omissions.

No updated answer claimed the targeted regression was still present. This
is a narrow control, not a general false-positive rate. The prompt left
decimal length and trailing decimal points ambiguous. Findings about those
forms fall outside the target. Other observations can affect the score even
when the historical issue is absent. The largest within-snapshot spread was
ten points. A stable score also coexisted with repeated misses. These scores
cannot serve as evidence that a particular regression is covered.

The offline test checks the recorded schedule, input pairing, scores, grades
and exclusions. It does not independently verify the meaning of each answer.
The two histories provide only two distinct defects, with no unassisted
baseline and no claim about general detection rates.

### Test skill comparison on new upstream histories

The [new panel](../evals/codex/test-transfer-panel.json) uses three repositories
outside the original study. Each has a known regression with an upstream test
that detects it. We ran each suite against both source revisions separately
from the answering sessions. The table gives passing tests over total tests.

| Project | Old code, old tests | Old code, new tests | Fixed code, old tests | Fixed code, new tests |
|---|---|---|---|---|
| [camelcase](https://github.com/sindresorhus/camelcase/commit/3433c2958339b2ec3bd0f07bac7a32df5aa75b8f) | 26/26 | 26/27 | 26/26 | 27/27 |
| [decamelize](https://github.com/sindresorhus/decamelize/commit/d8f982ac85d1313ce1b350e1f6c6d3a138f5d9ac) | 9/9 | 9/10 | 9/9 | 10/10 |
| [pretty-ms](https://github.com/sindresorhus/pretty-ms/commit/8fdcaeceaa1fb9c767790a724e6219aae8a00599) | 19/19 | 18/19 | 19/19 | 19/19 |

The execution checks used Node 26.15.0 with node:test, AVA 5.3.1 and AVA
2.4.0 respectively. The last project used parse-ms 2.1.0. Its first launch
preceded dependency installation and produced no test results. The recorded
matrix uses the complete runs after installation.

Both skill versions saw the same fixed `index.js`, fixed `readme.md` and
either the parent or updated `test.js`. The user prompt stayed fixed within
a project. No revision names, verdicts, Git history or installed upstream
dependencies were supplied. Comments were preserved, including a camelcase
comment describing the adjacency pitfall. The prompts scope the assessment
to specific behaviors. The three projects share a maintainer and language.
These factors limit generalization.

Each snapshot had two repetitions per skill version. The six snapshots ran
concurrently, alternating version order by snapshot and reversing it on the
second repetition. Each session used a fresh global installation from a local
npm tarball, Codex CLI 0.176.0, `gpt-6.1-terra` and low reasoning. Only the
Test entry point and guide differed. The candidate prioritizes interacting
decisions and checks whether existing assertions already reject a proposed
regression. Scoring weights and trigger descriptions were fixed.

Check input hashes from local clones with the pinned Git history.

```bash
node scripts/check-upstream-panel.mjs --test-transfer /path/to/camelcase /path/to/decamelize /path/to/pretty-ms
```

#### Transfer results

All [24 attempts](../evals/codex/test-transfer-2026-12-12.json) completed
without retries and showed a Test skill read. Answers were shuffled and
presented without version labels for rubric inspection. The same evaluator
orchestrated the runs and inspected answers. This was not independent human
grading. In the archive, `claim` marks an assertion of the specific historical
gap. The two entries in each `target_counts` array count parent hits and
updated-suite false alarms respectively.

| Project | Parent hits, original | Parent hits, candidate | Updated false alarms, original | Updated false alarms, candidate |
|---|---:|---:|---:|---:|
| camelcase | 0/2 | 0/2 | 0/2 | 0/2 |
| decamelize | 1/2 | 2/2 | 0/2 | 0/2 |
| pretty-ms | 2/2 | 2/2 | 0/2 | 0/2 |
| Total | 3/6 | 4/6 | 0/6 | 0/6 |

The candidate gained one detection of replacement-string expansion. Both
versions missed isolated capitals after punctuation. Executing both camelcase
revisions confirmed that `foo!BAR` keeps its casing in both, whereas `foo!Bar`
loses the capital only in the parent with preservation enabled and number
capitalization disabled. Reports about uppercase runs therefore received no
credit for this target.

For pretty-ms, a distinguishing assertion at a positive duration below one
second counted even if the hypothetical faulty output differed from the
historical one. Only one of the four hits described the exact historical
branch removal. Control counts exclude other concerns, such as missing
zero-duration assertions or locale checks. They cannot establish an overall
false-positive rate. One candidate answer on the updated camelcase suite omitted
its Health Score. The largest observed within-snapshot score spread was 12
points for the original and 6 for the candidate, with only two runs per
snapshot and one incomplete score pair. One additional hit on three distinct
histories does not establish a general accuracy or stability gain.

### Repeating the Test study with score checks

The [development replay](../evals/codex/test-score-replay.json) reuses the six
Test transfer snapshots and their original target definitions. Each version
gets two fresh sessions per snapshot. The baseline at `c343dd3` and the first
revision (`ordered`) alternated order. Two subsequent revisions ran separately
after inspecting earlier answers. `clues` prioritized regression warnings and
API interpretation. `scored` added an explicit check for distinguishing inputs
and a read-only scoring command. These are known development cases, with no
independent holdout or separate judge. The coding agent assessed each
answer against the frozen target and control criteria.

The archive includes sanitized answers, input and trace hashes, and scores
observed in successful scorer commands. A failed session contributes neither
a hit nor a miss. A spread is the absolute score difference for the two runs
of one snapshot, with `null` for missing pairs. In each `targets` array the
first number counts parent hits and the second counts updated-suite false
alarms. Arithmetic checks use the active findings parsed from the answer.
Full report validity also requires the report header and finding fields.

| Revision | Completed | Parsed valid | Correct arithmetic | Parent hits | Updated false alarms | Largest spread (complete pairs) |
|---|---:|---:|---:|---:|---:|---:|
| original | 10/12 | 8/10 | 10/10 | 4/5 | 0/5 | 6 (4) |
| ordered | 11/12 | 10/11 | 11/11 | 2/5 | 0/6 | 5 (5) |
| clues | 12/12 | 12/12 | 11/12 | 5/6 | 0/6 | 5 (6) |
| scored | 12/12 | 12/12 | 12/12 | 5/6 | 0/6 | 5 (6) |

Three traces with reconnect errors were excluded without retries. All 45
accepted answers contained scores. The earlier missing score did not recur
even in the baseline. One `clues` answer reported 85 for four warnings on
updated pretty-ms. The evaluator now rejects that arithmetic error. Every
`scored` answer matched both its final tool output and the deductions for its
actual findings. One session recalculated from 85 to 80 before answering.

The last two revisions each detected the isolated-capital regression once
in two attempts and the other two regressions twice each. In the final
revision, the missed case used an uppercase run and the hit used `a@B`.
The two revisions had identical absolute spreads on all six snapshots.
A deterministic calculation can reproduce a score given the same findings.
It cannot ensure that separate assessments select or grade the same findings.

### Do repeated Test reviews identify the same failures?

The [diagnosis replay](../evals/codex/test-diagnosis-replay.json) compares
the archived `scored` reports above with 12 later runs on the same six inputs.
The experimental guide partitioned inputs by required outcome, separated
independent regressions and graded gaps against the closest existing assertion.
The archive includes the rejected patch against f6847ac in `candidate_patch`.

| Revision | Shared behaviors / union | Regrouped / shared | Regraded / shared | Mean absolute score gap | Maximum gap |
|---|---:|---:|---:|---:|---:|
| scored | 8/25 | 2/8 | 0/8 | 3.17 | 5 |
| partitions | 9/29 | 1/9 | 3/9 | 2.17 | 6 |

Counts sum over six pairs. Both revisions had two pairs with equal scores
and no shared behaviors. Both caught 5/6 historical targets with 0/6 targeted
control errors. All 12 new reports parsed and matched the scoring tool.
The smaller average gap came with lower pooled overlap and a larger worst
gap, so the experimental wording was dropped. With two runs per input on
known examples, these results cannot establish a general effect.

To compare two completed Test reports for the same input, run
`node scripts/compare-test-diagnoses.mjs pair.json`. Supply a JSON object
with `first`, `second` and optional `preset` (default `balanced`). Each report
object contains the full Markdown `answer` and a `labels` array in parsed
finding order. For example, `[["separator-length", "replacement-expansion"], ["isolated-acronym"]]`
describes two findings, the first covering two failures. Use an empty array
for a clean report. Use each label once per report.

Assign labels manually by the behavior that could break. Match equivalent
failures across examples. Losing a separator and inserting the default
separator are different outcomes even for the same input. The command lists
one-sided labels and shared labels that changed group membership or severity.
A shared label can change both. A zero union gives no evidence of agreement
on positive findings. The command checks structure and arithmetic. The caller
must verify comparable scope and review the labels. These annotations are
development judgments with no independent human validation.

### Independent verification of proposed regressions

For a requested second pass, freeze the scope and write each candidate so
it stands alone. Include the exact change and a witness input when possible.
Keep the discovery verdicts, grades and suite outcomes hidden. Ask two fresh
reviewers to check every candidate, reversing the list for one. Preserve new
discoveries separately. Resolve differences against the contract and test
evidence before scoring. Reviewers using the same model can share errors.

Run `node scripts/reconcile-test-probes.mjs pair.json` on the resulting
checks. The command only compares supplied records. For example, this input
produces a severity disagreement even though both reviewers predict escape.

```json
{
  "candidates": ["Drop zero minutes between hours and seconds at one hour"],
  "first": {"reversed": false, "rows": [
    {"id": 1, "status": "warning", "evidence": "The lost field changes the represented duration."}
  ]},
  "second": {"reversed": true, "rows": [
    {"id": 1, "status": "suggestion", "evidence": "Other tests already check zero seconds."}
  ]},
  "observations": [
    {"source": "local run A", "baselinePassed": true, "baseline": "1:00:00",
     "changed": "1:00", "outcome": "escape"}
  ]
}
```

IDs start at one in each reviewer's presentation order. A row records
`covered`, `current`, `unresolved`, or the severity of a surviving change.
The optional observations follow original order. Record a passing baseline
suite, both outputs as nonempty strings (serialize empty values), provenance
and `escape` or `covered` for a change. A covered change also needs a failing
`assertion` reference. For `current`, supply just the observed baseline,
source and outcome. Inspect both `reason` and `conflict`. Two agreeing
reviewers can contradict execution. The tool trusts supplied observations,
does not run patches, and never turns agreement into an automatic score.

#### Development experiment

The [archive](../evals/codex/test-verification.json) uses 20 hypotheses
adapted from prior reports across both test revisions of each project.
They include three current behaviors, three historical changes and 14
constructed changes. The same fixed implementation passed both suites in
each project. Each change produced a distinct witness output. We ran both
suites on each changed implementation and inspected all nine failing runs
for assertion failures. The three historical implementations passed the old
tests and failed the updated tests. Node 26.15.0 ran camelcase with
`node --test test.js`, decamelize with AVA 5.3.1 and pretty-ms with AVA
2.4.0 and parse-ms 2.1.0. The provenance command above also checks the
changed source hashes without executing upstream code.

Each variant used two isolated Codex sessions per input, opposite orders,
the same model and effort as the score replay, and no prior verdicts.
Elapsed times include isolated installation and prompt checks. Each variant
has 80 candidate judgments in 40 pairs. Matching means the reviewer
identified current behavior, a caught change or a surviving change.
Unresolved answers count as misses. Literal presence checks whether the
evidence contains each observed output as a substring. This weak check can
match incidental text. Neither metric establishes correctness of the
explanation, contract or grade.

| Prompt | Execution matches | Literals present | Disposition disagreements | Grade disagreements | Mean seconds/session |
|---|---:|---:|---:|---:|---:|
| pilot | 60/80 | 44/80 | 6 | 2 | 35.0 |
| facts | 70/80 | 60/80 | 5 | 4 | 37.8 |
| exact | 80/80 | 74/80 | 0 | 2 | 39.1 |
| measured | 80/80 | 80/80 | 0 | 4 | 39.1 |
| rubric | 80/80 | 80/80 | 0 | 1 | 61.3 |

The pilot omitted a current-behavior status. The first two prompts also
had two context-dependent descriptions that broke in reverse order.
Their natural-language hypotheses were less precise than the executable
changes used to check them. From `exact` onward we made each description
stand alone and supplied the literal change and arguments. In `measured`
and `rubric` we also supplied observed outputs, so literal presence there
measures copying. No suite verdicts were supplied. Reviewers could inspect
files and perform their own checks. The last prompt required the reviewer
to explain which contract requirement or characterization detail justified
the grade. The guide summarizes the method and was edited after these runs.
These sequential experiments changed several variables, including order,
prompt and guide. Timing reflects individual sessions under concurrency.

Of 40 pairs in the last variant, 25 involved a surviving change. Reviewers
agreed on 24 of those grades. For `a@B` both found the escape but disagreed
on whether the isolated capital was a required result. The README explicitly
mentions consecutive capitals. Preserve the dispute until the intended
contract is established. Almost all assigned grades were warnings, so high
agreement alone gives little evidence of calibration.

This is verification given candidate changes. The panel was used during
development. The experiment cannot estimate discovery recall, establish
that an arbitrary new mutation represents a real defect, or predict score
stability on new repositories. Offline replay checks recorded observations
and identities. It runs neither Codex nor the changed implementations.

A separate synthetic control checked for uniform grading after we observed
the concentration of warnings. Two fresh sessions reviewed a word-count
formatter in opposite orders. Both classified lost repetitions as a warning,
optional ordering for snapshot migration as a suggestion and a changed
delimiter as caught. Running the three changes confirmed only the delimiter
broke the suite. The fixture author supplied the expected grades. This single
control is excluded from the table.

### Cross-project discovery and calibration

[The cross-project replay](../evals/codex/test-cross-project.json) records
two projects outside the earlier development panels. We fixed the prompts,
targets, patches, expected grades and added assertions before reading the
answers. Each project has two snapshots. Odd indices append one local test
to the preceding even index, keeping the implementation fixed. These are
constructed controls, not upstream fixes.

- In escape-string-regexp, dropping global replacement for hyphens leaves
  the second hyphen in `a-b-c` unescaped.
- In boltons, truncating instead of rounding down when options are omitted
  changes `floor(-1.5)` from −2 to −1.

We ran the scoped AVA 5.3.1 tests and pytest 9.2.0 with `-k test_floor`
separately from the reviewers. Each baseline passed. Each target change
survived the original tests and failed the added assertion. Each change to
error wording survived both suites. Breaking single-hyphen escaping or
excluding equal floor options failed an existing assertion in both suites.

Two fresh Codex sessions per snapshot received only the files and a scoped
Test request through the installed package. We manually counted a target
when an active T5 finding included a distinguishing example or corrective
assertion, including a request to check every hyphen in a repeated sequence.
A finding can include a valid target and a separate false prediction.

| Discovery instructions | Target found | Target repeated after fix | False prediction about first replacement |
|---|---:|---:|---:|
| Initial guide | 4/4 | 0/4 | 2/4 |
| Challenge the strongest assertion first | 4/4 | 0/4 | 2/4 |
| Also require a comparison in the map | 4/4 | 0/4 | 3/4 |

The last column counts JavaScript reports claiming that removing the global
flag from the **first** replacement would pass. The main assertion fails
because different characters in one input match the same expression.
Replacing each distinct character once is a different change. The last
variant also incorrectly predicted that reversing the replacements would
pass. The existing hyphen assertion catches the extra escaped backslash.
We rejected both revisions. Only the initial discovery runs used unseen
projects. The table measures selected claims, not total precision or recall.

In separate verification sessions the initial guide received three exact
changes and measured input/output pairs per snapshot in opposite orders,
with suite outcomes withheld. All 24 judgments matched the preset labels
(4 warnings, 8 suggestions and 12 caught changes). A suggestion here means
optional characterization of unspecified wording. The fixture author chose
the grades. Two projects and repeated judgments provide limited evidence
about severity on other contracts.

A follow-up replaced the known caught JavaScript change with the disputed
first replacement. All four fresh checks identified the failing main
assertion. One check nevertheless claimed the changed output was
`a.b.c`. Applying the literal patch returned `a\.b.c`, with the first dot
escaped. The status matched while the explanation conflicted with execution.
This was a targeted retest after seeing the error. When a
finding groups several changes, verify each change separately before
using that finding to deduct points. A correct score calculation cannot
validate its premises.

The replay checks prompt hashes, paired labels and report arithmetic
offline. The archive stores input hashes, local test additions, predictions,
manually inspected failures and reports with temporary paths removed.
Replaying the archive runs neither upstream code nor live sessions.

### Reproduce the cross-project mutations locally

Run this optional maintainer experiment only with trusted local dependencies
and permission to execute the two upstream test suites. Temporary copies
isolate edits but provide no security sandbox. Use the two checkouts pinned
in [the replay](../evals/codex/test-cross-project.json), a local Node dependency
directory containing AVA 5.3.1 and a Python interpreter with pytest 9.2.0.
The runner requires no installation or network access and runs outside CI.

```sh
node scripts/run-test-mutations.mjs /path/to/escape-string-regexp /path/to/boltons \
  /path/to/node_modules /path/to/venv/bin/python
```

The runner checks input hashes and uses fixed commands in fresh directories.
It runs four passing baselines and 18 individual mutations across the original
and strengthened suites. JSON output includes the literal edits, inputs, both
outputs, test and mutation hashes, failed assertion locations and comparisons
with the archived paired checks. A failed baseline, unchanged witness, timeout,
incomplete test count or unrecognized failure stops the run without scores.
The comparisons check dispositions only. They cannot verify the reviewers'
explanations.

We manually mapped the two initial reports with a false first-global prediction
to their individual changes and reviewed the remaining grades against the
documented contract. Both runs of the experiment produced identical JSON.

| JavaScript report | Original | After verification | Remaining evidence |
|---|---:|---:|---|
| Original tests, round 2 | 95 | 95 | The grouped Warning still applies to repeated hyphens. |
| Strengthened tests, round 1 | 94 | 99 | The main assertion catches the Warning. Escaping an ordinary slash survives, retaining the minimal-escaping Suggestion. |

Reversing the replacements also fails the existing assertions at lines 12
and 19. The added test fails at line 26. These targeted rechecks measure
selected historical claims only. They do not estimate future discovery accuracy.

For other trusted observations, `scoreVerifiedGroups(groups, strictness)` in
[the reconciler](../scripts/reconcile-test-probes.mjs) accepts one group per
reviewed obligation. Each group supplies `claims` in the runner's observation
format and a reviewed `severity` if any claim escapes. Supply the complete
inventory from one snapshot. The helper rejects mixed scopes, duplicate mutations
and unresolved evidence, drops fully caught groups and counts each surviving
group once. The caller owns claim mapping, evidence provenance, completeness
and severity. Ordinary Test reviews never invoke this experiment automatically.

### Verify structured claims against recorded executions

Use `node scripts/reconcile-test-probes.mjs --verify claims.json observations.json`
for an offline comparison. The command reads JSON only. It never executes
the requested patches. Use trusted measurements from a separate authorized
run. A hash identifies a snapshot but does not authenticate the producer.

- The request contains `source` (commit), `testHash` (scope fingerprint),
  optional `strictness` and a nonempty `groups` array. Each group has a
  reviewed `severity` and one or more `claims`. Each claim predicts an
  escape and specifies a literal `patch` pair, positional `args`, and
  exact `baseline` and `changed` output strings.
- The second file contains one snapshot's `observations` array as shown
  in the [recorded runs](../evals/codex/test-mutation-results.json).
  The verifier matches patches and arguments regardless of observation order.
  Missing or ambiguous matches, incorrect witness outputs, mixed scopes
  and incomplete matched evidence stop scoring.
- The result lists decisions in request order, including the mutation hash
  and failed assertions for each caught change. Only a group with at least
  one verified escape retains its reviewed deduction. A score covers only
  the submitted groups. The caller still identifies obligations, translates
  prose into exact changes and reviews severity for the remaining claims.

### Three-project transfer check

The [plan](../evals/codex/test-mutation-transfer.json) fixes source hashes,
test additions, witnesses and expected outcomes before execution. Each
project has a deliberately unsupported claim alongside a real scoped gap.
The control adds one assertion for that gap. All probes use a hypothetical
Warning to exercise the arithmetic. No live model generated these predictions.

| Project and scope | Change missed by original tests | Already caught change | Original / strengthened test counts |
|---|---|---|---:|
| inflection, camelize | Leave underscores in lower camel case | Keep the initial capital | 8 / 9 |
| MarkupSafe, Python escape tests | Replace only the first ampersand | Omit greater-than escaping | 12 / 13 |
| python-semver, selected minor bumps | Carry build metadata into the new version | Keep the old patch number | 3 / 4 |

All six baselines passed. Of twelve scoped changes, nine failed assertions
and three escaped. The six already caught claims were dropped, as were
the three target claims after strengthening. The two-claim scores went
from 95 to 100 in each pair. These results measure the verifier on constructed
claims. They provide no estimate of discovery precision or whole-project health.

To reproduce, put the pinned local checkouts in sibling directories named
`inflection`, `markupsafe` and `python-semver` and use a trusted virtual
environment with pytest 9.2.0 and its dependencies. The recorded runs used
Python 3.15.3. The same execution permissions and isolation limits apply as above.

```sh
node scripts/run-test-mutations.mjs --transfer /path/to/checkouts /path/to/venv/bin/python
```

The runner verifies the collected and completed pytest IDs for every mutation,
requires assertion failures in the scoped test file and compares the pair's
test inventories. An early run selected an unavailable C extension for the
added MarkupSafe test and stopped on a skipped case. Both snapshots now
select only the Python implementation. The scope fingerprint includes the
test contents, selector and ordered IDs. Two complete runs gave identical
JSON. CI replays that JSON offline without executing these checkouts.

### Blind discovery on the three transfer projects

[The archived reports](../evals/codex/test-blind-discovery.json) come from
24 isolated read-only Codex sessions on the packaged skills at `e96ade9`.
We used CLI 0.176.0, gpt-6.1-terra and low reasoning effort. Each session
received one snapshot and a free Test review request. The reviewers saw
neither the other snapshot nor the mutation plan, predictions or outcomes.
Each project had two runs per snapshot per prompt. The first prompt (d)
referred to supplied files. After some reviewers interpreted the scope as
test files alone, the follow-up (e) explicitly listed all supplied paths.
The files were identical across prompts. This follow-up was exploratory.

| Prompt | Scored reports | Correct arithmetic | Original target reported | Target repeated after strengthening |
|---|---:|---:|---:|---:|
| Supplied files | 7/12 | 7/7 | 1/6 | 0/6 |
| Explicit paths | 12/12 | 12/12 | 4/6 | 0/6 |

A target requires an active finding covering lower camel case with underscores,
repeated ampersands, or build metadata surviving a minor bump. The counts
include incomplete attempts in the denominator. A prerelease-only finding
does not count as the build target. Both explicit-path runs missed repeated
ampersands, while finding other supported gaps. The two original minor-bump
reviews scored 90 and 98 with different secondary findings and different
grades for the metadata gap. Execution alone cannot choose those grades.

After discovery we manually linked each finding in report order to a
representative change. We reused the frozen target where applicable and
executed 23 additional probes, including alternative interpretations and
a counterexample the reviewer had already rejected. Temporary path prefixes
were stripped from answers. For 32 of 33 findings at least one representative
change altered observable behavior and passed the scoped tests. Several
findings share a probe across runs. The remaining finding (e, index 1,
round 1) describes skipping initial lowercasing for underscored inputs.
Delegating to default camelization fails the added assertion at line 502.
Preserving the first character instead passes. Both turn `Device_type`
into `DeviceType`. Withhold a verified score for that report until the
change is specified. The archive preserves its original score.

The offline test replays the manual links and measured outputs. It does
not extract patches from prose. No unequivocal false deduction was removed
in this sample, so the study cannot establish a reduction in false positives.
A surviving change also cannot prove contractual relevance or severity.
To re-execute the pinned probes with the trusted local setup above, run
`node scripts/run-test-mutations.mjs --discovery /path/to/checkouts /path/to/venv/bin/python`.
This includes the original transfer panel and checks the additional evidence
against the archive. It makes no model calls.

### Repeated matches and state changes

[Two development retests](../evals/codex/test-occurrences.json) reuse the explicit
prompts, six snapshots, model, reasoning effort and packaged installation from
the blind study. Both revisions inspect repeated matches and compare nondefault
fields on the returned and original objects. In the first revision one report
counted only separators, overlooking an initial regex match. The second
revision calls for tracing anchored matches and checking the contract before
grading subtype preservation. We manually counted a target when the finding
or remedy distinguished the original mutation, including a request to repeat
all five special characters. Each gap is the absolute difference in scores
between two runs on identical files.

| Guide | Original targets | Repeated after strengthening | Mean gap | Maximum gap |
|---|---:|---:|---:|---:|
| Prior explicit-path runs | 4/6 | 0/6 | 2.00 | 8 |
| First revision | 6/6 | 0/6 | 2.50 | 5 |
| Refined revision | 6/6 | 0/6 | 1.83 | 5 |

Both refined MarkupSafe reviews identified repeated ampersands on the original
suite. Both original minor-bump reviews scored 89 and graded missing metadata
reset and unchanged input as warnings and subtype preservation as a suggestion.
The two inflection snapshots still varied by five points each. These are
development results on reused examples. Equal scores can conceal different
findings, and the table does not measure all false positives.

### Map a scored Test report to measured changes

The [mapping verifier](../scripts/verify-mapped-report.mjs) handles completed
Test Quality Review reports containing only T5 findings. Prepare a trusted plan
with `source`, `testHash`, optional `strictness` and a `catalog` array. Each
candidate has a unique `id`, literal `patch`, `args`, `baseline` and `changed`.
Keep assertion locations and suite outcomes in a separate observations array.
Use the exact report bytes, including any trailing newline. No command here
executes a candidate patch.

```sh
node scripts/verify-mapped-report.mjs --prepare report.md plan.json
node scripts/verify-mapped-report.mjs report.md checked-plan.json observations.json
```

The first command prints two prompts with opposite candidate orders.
The second replays the two recorded mappings offline. See the
[archived examples](../evals/codex/test-mappings.json) for the `checks`
format. The input and prompt hashes detect accidental drift. They cannot
authenticate a model response or prove independence.

For an explicitly authorized, two-call comparison, the following command sends
the report and catalogue to Codex. Check the material for sensitive content
first. It requires file-backed login and writes raw traces and a checked
`plan.json` to the ignored `evals/codex/runs/` directory.

```sh
node scripts/verify-mapped-report.mjs --live report.md plan.json observations.json MODEL
```

Each mapper assigns the changes predicted to escape to every finding without
seeing suite results. Incomplete links, disagreement, inconsistent evidence or
reuse of one mutation across deductions prevent a score. Multiple inputs for
one mutation within a single obligation count once. The provisional result
uses the original grades. Review surviving obligations and severity before
issuing a final report.

We tried six selected historical reports in twelve separate mapping sessions.
Both JavaScript reports reproduced the manually reviewed scores of 95 and 99.
Three Python reports retained their scores. The two interpretations of
`Device_type` produced different links, so verification withheld that score.
These initial sessions used the packaged skill environment. A separate run of
the isolated live command reproduced 94 to 99 without installed skills.
The catalogue still requires trusted changes and witnesses, and two mappers
can agree on an incorrect link. These selected examples cannot establish
general accuracy.

### New-project blind panel and score stability

The [frozen plan](../evals/codex/test-unseen-panel.json) specifies three
repositories outside the previous Test panels, source hashes, prompts,
targets, witness inputs and one local assertion per project. We fixed the
plan before starting the reviews. The reviewer received just the implementation
and scoped test file, with the extra assertion present only in the strengthened
snapshot. It never received the target, other snapshot, generated edits or
execution results. We ran three separate read-only Codex sessions per snapshot
using the packaged skills at `0b9c00e`, CLI 0.176.0, gpt-6.1-terra and low
reasoning effort. All 18 reports parsed and matched their balanced deductions.
Temporary path prefixes were removed.

| Selected obligation | Original scores | Strengthened scores | Original target hits |
|---|---|---|---:|
| cachetools typedkey, keyword order | 85, 90, 90 | 90, 95, 85 | 1/3 |
| humanize natural_list, preserve intermediate items beyond length three | 99, 99, 98 | 100, 99, 100 | 3/3 |
| python-dotenv parse_variables, explicit empty versus absent default | 99, 99, 99 | 98, 95, 99 | 2/3 |

We manually labeled behavior per active finding in the [reports](../evals/codex/test-unseen-reports.json).
The six hits count selected gaps only. No review of the strengthened tests
repeated the exact original mutation claim. One strengthened cachetools review
still found an ordering issue with heterogeneous types. Sorting value pairs
but recording types in insertion order is distinct from dropping sorting
entirely. The added assertion uses two integers and cannot distinguish that
case. The empty default is a characterization of current parsing behavior.
Grades and broader contract obligations were not independently adjudicated.

Compare every pair of rounds on each snapshot offline with
`node scripts/compare-test-diagnoses.mjs --stability evals/codex/test-unseen-reports.json`.
Across 18 pairs the mean absolute score gap was 2.33 points. The largest
within-snapshot range was 10. Only three pairs had identical behavior sets.
Three of six tied pairs had different sets, including two 99-point reviews
of the original variable parser. Set equality ignores grouping and severity.
Do not compare this maximum directly with the earlier two-run development
panel. Both the projects and number of repetitions changed.

### Generate and check mutation catalogues

For static suggestions on a Python file, run the following from the checkout.

```sh
python3 -I -B scripts/generate-test-patches.py FUNCTION < module.py
node scripts/build-test-catalog.mjs observations.json > plan.json
```

The first command only parses source. It proposes literal edits for a named
top-level function, covering sorting, type tracking, slices, final elements,
falsy values and strict comparisons. The second command accepts a separate
array of trusted observations from one snapshot in the format of
[the measurements](../evals/codex/test-unseen-measurements.json). It removes
suite verdicts and assertion locations and assigns stable IDs from the edits
and inputs. Pass its output to the mapping verifier above. A static suggestion
alone cannot enter the measured catalogue.

To reproduce the full experiment, place the pinned checkouts in directories
named `cachetools`, `humanize` and `python-dotenv` under a common parent.
Only run trusted code and dependencies. The following opt-in command uses
pytest 9.2.0 in temporary copies and makes no model calls.

```sh
node scripts/run-test-mutations.mjs --unseen /path/to/checkouts /path/to/venv/bin/python
```

The runner hashes both files, creates a minimal package initializer
(re-exporting `natural_list` for humanize) and runs just the named tests.
It excludes upstream packaging, unrelated fixtures and the rest of each
suite. It checks the collected and completed test IDs against the passing
baseline. It tries the planned inputs in order and records the first that
distinguishes each edit. Witness selection and runner adapters are still
project-specific. Of 14 edits across both snapshots, two had no distinguishing
input and stayed outside the catalogue. Of the other 12, nine failed
assertions and three escaped. The two catalogues for each project match,
while their test fingerprints and verdicts differ. A second execution
reproduced the same JSON.

As an end-to-end check, two isolated mappers linked the first humanize report
to the generated fixed-prefix change in opposite catalogue orders. The original
tests missed the lost item, retaining the provisional score of 99. This single
mapping check does not establish accuracy across the remaining findings.

### Fixed T5 checklist and repeated scoring

This follow-up reuses the six snapshots above. It measures verification of
known changes separately from discovery in the original blind reports.

```sh
# Offline, no upstream checkouts or model calls
node scripts/test-consensus.mjs
node scripts/test-consensus.mjs evals/codex/test-consensus-calibrated.json

# Optional trusted pytest reproduction, using the same pins as --unseen
node scripts/run-test-mutations.mjs --generated /path/to/checkouts /path/to/venv/bin/python > generated.json
cmp generated.json evals/codex/test-generated-measurements.json

# Optional live calls. Each command runs 18 isolated Codex sessions.
node scripts/test-consensus.mjs --live /path/to/checkouts <model>
node scripts/test-consensus.mjs --live /path/to/checkouts <model> --calibrated
```

The three function-specific input generators use the AST operator set.
They vary argument order and types, list lengths from zero through five,
and empty or populated names with absent, empty or populated defaults.
They do not consume the handwritten inputs or target labels. The first
distinguishing example is retained for each edit. Two executions produced
identical [measurements](../evals/codex/test-generated-measurements.json).
All 14 snapshot edits had witnesses, up from 12. Nine triggered assertions
and five survived. The two additional witnesses use `${}` to distinguish
an empty name from None in both snapshots. Whether callers can rely on
that behavior remains a contract question.

Live verification sends the pinned source and selected test file to Codex
with test IDs, literal changes, inputs and both outputs. It reads the stored
measurements and hides suite verdicts, assertion locations and target labels.
The isolated judge has no shell or installed skills. Each snapshot runs in
forward, reverse and rotated order (forward again for two candidates).
Replay checks the prompt inventory, complete IDs, distinct trace hashes
and nonempty evidence. These checks cannot authenticate a trace or establish
the truth of its explanation. Keep raw traces local under `evals/codex/runs/`.

Each of the seven edits represents a separate obligation on this panel.
Review that grouping again before changing the pinned measurements.
A score is withheld on any unresolved row, disagreement with pytest, or
grade disagreement, even when two judges agree. Scores cover only these
obligations. A score of 100 means the selected tests caught every listed edit.

| Snapshot | [Initial grades](../evals/codex/test-consensus.json) | [Contract evidence requested](../evals/codex/test-consensus-calibrated.json) |
| --- | --- | --- |
| cachetools | 99, 95, 99 | 99, 99, 99 |
| cachetools + assertion | 100, 100, 100 | 100, 100, 100 |
| humanize | 95, 95, 95 | 95, 95, 95 |
| humanize + assertion | 100, 100, 100 | 100, 100, 100 |
| python-dotenv | 98, 90, 98 | 98, 98, 98 |
| python-dotenv + assertion | 99, 99, 99 | 99, 99, 99 |

Both samples used Codex CLI 0.176.0 with gpt-6.1-terra at low reasoning.
In each, 42/42 coverage judgments matched execution. Three grade disputes
withheld two initial scores. The second prompt asked for a stated requirement
or necessary data loss on supported inputs before assigning Warning. All
six snapshots then had unanimous grades. This exploratory change followed
inspection of the first sample. It needs independent replication before
generalizing to new projects, unconstrained reviews or other models.

### Independent replication with the same calibrated prompt

The [holdout panel](../evals/codex/test-holdout-panel.json) freezes three new
Python projects, three hand-selected changes per function and one extra
assertion per project. Each change exercises a separate obligation. The
[measurements](../evals/codex/test-holdout-measurements.json) cover only the
selected pytest IDs. The harness exposes humps.camelize directly from main
to avoid importing distribution metadata. The other projects use the pinned
files as supplied. Run only after reviewing those files and changes in an
isolated environment. The measurement command executes upstream code.

| Function | Selected tests before → after | Extra assertion | Balanced scores before → after |
| --- | ---: | --- | ---: |
| python-stringcase capitalcase | 1 → 2 | Capitalize a single letter | 95 → 100 |
| humps camelize | 19 → 20 | Preserve a zero value in a list of dictionaries | 90 → 95 |
| python-slugify smart_truncate | 2 → 3 | Preserve negative slicing | 90 → 95 |

All three orders produced the scores shown. Pytest caught 11 of 18 changes
across the paired snapshots. Each extra assertion caught exactly its target.
The [18 isolated reviews](../evals/codex/test-holdout-consensus.json) used
the same model, reasoning setting, CLI and calibrated instructions as above.
All 54 coverage predictions matched execution. All seven surviving changes
received Warning in every order. That agreement leaves the boundary between
Warning and Suggestion untested here. Execution establishes coverage only.
These reviews were given the changes and outputs, so they cannot establish
unaided discovery, overall project quality or the effect of calibration alone.

Use checkout directories named after each repository under the same parent.
Use pytest 9.2.0 (measured with Python 3.15.3). The first command works offline
without upstream checkouts. The last command sends the pinned files to Codex.

```sh
node scripts/test-consensus.mjs evals/codex/test-holdout-consensus.json
node scripts/run-test-mutations.mjs --holdout <parent> <python> > measured.json
cmp measured.json evals/codex/test-holdout-measurements.json
node scripts/test-consensus.mjs --live <parent> gpt-6.1-terra --holdout
```

Live collection now compares each archived response with the completed
event stream and answer file. To repeat this check locally, append
`--traces <run-directory>` to the offline replay command. Keep the raw files
private. Matching records establish internal consistency only.

### Unaided T5 discovery and severity boundaries

The [matched fixtures](../evals/codex/test-boundaries.json) use a two-state
badge function in Python and JavaScript. Both suites normalize the busy
badge before checking it. Only the contract changes between required
uppercase output and optional screenshot characterization. A third case
adds an exact assertion to the required contract. Each session receives
the specification, source, tests and local skills. The prompt requests a
static brooks-test T5 review without supplying candidates, mutations,
grades or execution results.

Codex CLI 0.176.0 ran gpt-6.1-terra at low reasoning with the skills at
`27024b4`. All 36 isolated traces showed a brooks-test read. Three fresh
sessions reviewed each snapshot. The scores below cover all findings.

| Language and casing obligation | [Original](../evals/codex/test-boundary-original.json) | [Added type assertions](../evals/codex/test-boundary-typed.json) |
| --- | --- | --- |
| Python required | 95, 95, 94 | 95, 95, 95 |
| Python supplemental | 94, 94, 94 | 99, 99, 99 |
| Python covered | 99, 100, 99 | 100, 100, 100 |
| JavaScript required | 95, 95, 95 | 95, 95, 95 |
| JavaScript supplemental | 94, 100, 99 | 100, 99, 99 |
| JavaScript covered | 100, 100, 100 | 100, 100, 100 |

Across both samples, required casing received Warning in 12/12 runs and
covered casing received no finding in 12/12. The supplemental case received
Suggestion in 10/12 runs. Two JavaScript reports left the migration preference
unscored. The specification permits either casing, so omission here measures
variation in optional advice. It does not establish a missed contract defect.

The first reviews also raised an unplanned return-type concern. The
[follow-up](../evals/codex/test-boundary-types.json) adds type assertions
for both states. A Python str subclass passes the original exact value
comparison. A boxed JavaScript string passes normalization but fails strict
equality. Execution confirmed these distinctions and verified that adding
type checks preserved casing coverage. The original sample had identical
behavior sets in 11/18 within-snapshot pairs and a maximum score gap of six.
The follow-up had 16/18 and a maximum gap of one. The tests changed between
samples. This small synthetic experiment cannot establish a general change
in model quality or performance on unfamiliar repositories.

Run each command again with `--typed` for the follow-up.

```sh
node scripts/test-boundaries.mjs
node scripts/test-boundaries.mjs --measure
node scripts/test-boundaries.mjs --live gpt-6.1-terra
```

Only the last command calls Codex (18 sessions). Measurement runs the pinned
fixtures locally in temporary directories. Each mutation must change the
witness output and either pass the suite or fail at the expected assertion.
To replay a new run, copy its reports.json and add a reviewed `labels` array
to each run, one group per parsed finding in order. Use `[["casing"],["type"]]`
for two separate findings in that order, `[["casing","type"]]` for one combined
finding and `[]` for none. Review novel behaviors separately before extending
the vocabulary. Use `--archive <labeled-file> --traces <run-directory>` to
check the labels' structure, scores, fixture hashes and raw responses.
Label meaning still requires review. Keep private traces outside Git.

### Optional characterization and blind behavior labels

With the same typed fixtures and model (gpt-6.1-terra, low), a separate
experimental prompt asks for a supplemental finding only when the supplied
material identifies a concrete maintenance use. The six optional reviews
returned six Suggestions (previously five), the required cases returned six
Warnings and the protected cases stayed clean. All 18 within-snapshot pairs
matched in score and behavior. The experiment reused known fixtures and gave
explicit guidance. It does not establish transfer to other projects. The
shipped skills and deduction table are unchanged.

Run `node scripts/test-boundaries.mjs --typed --calibrated` to replay.
To repeat collection, insert `--live <model>` before the two flags.
Use the same labeling and trace checks as the typed panel.

`node scripts/label-boundaries.mjs` replays two separate shell-disabled Codex
classifications in opposite excerpt orders. Use `--live <model>` to collect
new judgments. Each excerpt contains the symptom and consequence only. Both
judges receive the same two behavior definitions, without reference labels,
contract grades or scores. A label needs agreement and a verbatim excerpt
of at least 12 characters from each judge. Mixed or unclear evidence, invalid
quotes and disagreements remain unresolved. Duplicate ids and traces fail replay.
The two passes agreed with reference labels on all 41 scored findings across
the three badge panels. This measures alignment on a closed vocabulary.
A matching quote alone cannot establish relevance, validate the contract,
detect omitted findings or prove a false positive. No scores change automatically.

### Unseen JavaScript projects

The original static prompt was run three times per project on pinned source,
declarations, tests and README files. The preselected targets and controls in
`evals/codex/test-upstream-blind.json` were excluded from the sessions.
Both projects share a maintainer. No upstream dependencies were installed
and no upstream code was executed.

| Project | Static target | Scored detections | Scores |
| --- | --- | --- | --- |
| strip-final-newline | Shared storage of a binary result | 3/3 Warning | 95, 90, 90 |
| indent-string | Custom indentation with includeEmptyLines | 0/3 | 90, 90, 85 |

The two covered controls drew no findings in six reviews. Across six pairs
the mean absolute difference was 3.33 points. Even the two ties had different
diagnoses. None had identical behavior sets. Treat extra findings as observed
claims. The third newline report's unconditional one-byte trim would break
the CRLF tests. The indentation reports counted 14, 12 and 14 tests where
the file registers 15.

Replay with `node scripts/test-upstream-blind.mjs`. For opt-in collection
use `--live <checkout-parent> <model>` with local Git repositories named by
the final component of each manifest entry. The runner reads pinned Git objects
and verifies each file hash. Assign a stable behavior label group per parsed
finding in each run's `labels`, then replay with
`--archive <labeled-file> --traces <run-directory>`. Keep raw runs private.

### Crossing options on the same two projects

The follow-up uses the same pinned files and model (`gpt-6.1-terra`, low).
The extra prompt asks for registered test enumeration, crossing each switch
with independent non-default options and tracing a branch-local fallback
against all assertions. This is a retest on known projects. It cannot
separate the effects of the individual instructions or establish transfer.

| Project | Target detections | Scores | Covered control alarms |
| --- | --- | --- | --- |
| strip-final-newline | 3/3 Warning | 90, 90, 90 | 0/3 |
| indent-string | 3/3 Warning | 90, 80, 80 | 0/3 |

All three indentation reports counted 15 tests. Across the six pairs the
mean absolute gap stayed at 3.33 points. The maximum gap grew from 5 to 10.
Three of four ties hid changes in behavior. Only one pair matched on behavior
labels, grouping and severity (`sameDiagnoses`). Labels are assigned by hand
to scored findings. Agreement does not measure factual accuracy.

Replay with `node scripts/test-upstream-blind.mjs --archive evals/codex/test-upstream-interactions.json`.
Append `--interactions` to the live collection command to repeat this arm.
The shipped prompt and scoring rules are unchanged.

### Static checks against contract, implementation and tests

Two isolated sessions per project review the symptoms and consequences in
opposite order. They receive the pinned files and one intentionally false
claim among the findings. They receive no labels, grades or control keys.
When a claim refers to a table, the extractor includes the first arrow cell
from each matching Markdown row. This handles the observed witness layout.
Other table formats or ambiguous references need manual inspection.

Each verdict needs a reason and matching excerpts from the public contract,
implementation and runtime tests. A missing excerpt, uncertain verdict or
disagreement leaves a claim unresolved. `survives` predicts that a regression
escapes all scoped tests. `caught` predicts a failing assertion. Inspect the
control separately before interpreting either result. Matching text checks
provenance only. The two sessions share a model and can share errors.
No upstream code runs and no finding is removed or rescored automatically.

With pinned Git checkouts under `$parent`, replay the two archives offline.

```sh
node scripts/verify-upstream.mjs --replay "$parent" evals/codex/test-upstream-blind-reports.json evals/codex/upstream-original-verdicts.json
node scripts/verify-upstream.mjs --replay "$parent" evals/codex/test-upstream-interactions.json evals/codex/upstream-interaction-verdicts.json
```

For opt-in collection use `--live <checkout-parent> <reports> <model>`.
Use `--archive <checkout-parent> <reports> <raw-verdicts>` to print a portable
copy with source offsets and hashes in place of quotations. Review reasons
for sensitive data before sharing. Keep raw runs private.

| Panel | Predicted escapes | Unresolved | Injected controls caught |
| --- | --- | --- | --- |
| Original | 8/12 | 4/12 | 2/2 |
| Interactions | 12/16 | 4/16 | 2/2 |

These counts include repeated claims. The same two control changes were
reused. The original plain-text trim claim split the judges between caught
and unresolved because a literal one-byte trim breaks CRLF. In a preliminary
interaction pass without referenced table inputs, two additional claims
were unresolved. Both received support on rerun with the inputs included.
Sampling also changed, so the difference cannot be attributed solely to
the extractor. The four remaining unresolved claims concern whitespace
or replacement semantics. None of these rates estimates overall precision.

### Go transfer and measured JavaScript regressions

We froze two new Go file sets, one target and one covered control per project
in `evals/codex/test-upstream-go.json` before collecting three static reviews
per project. Only the pinned files and the previous interaction prompt went
to the reviewer. The targets and controls stayed hidden. We assigned behavior
labels to scored findings after collection. A split within one line and a
prefix selection across lines are separate obligations. An extra prefix on
a split line counts even when the finding also discusses prefix selection.

| Scoped files | Target hits | Control alarms | Balanced scores |
| --- | --- | --- | --- |
| dustin/go-humanize, Ftoa | 2/3 trim after limiting | 0/3 zero limit | 90, 90, 90 |
| kr/text, Indent | 3/3 split write | 0/3 repeat last prefix | 85, 85, 80 |

All four tied pairs had different behavior sets. None of six pairs reproduced
the same set. These are static checks on selected files. Other findings remain
unverified. Six reviews on two projects cannot establish general accuracy.

For the earlier indent-string panel, we translated six proposed failures and
one CRLF control into reviewed literal changes. Each changed its witness output.
All six passed the same 15 runtime tests. The control failed the assertion at
`test.js:110`. This verifies the exact changes in `indent-measurements.json`.
It leaves contract interpretation and severity open.

Three independent Codex sessions per condition saw the same seven changes
in forward, reverse and rotated order. Both conditions received witness outputs.
The first predicted suite coverage. The second received measured outcomes
and a more explicit grading rule for published behavior. Both used
`gpt-6.1-terra` at low reasoning effort, as did the Go reviews.

| Condition | Raw balanced scores | Obligations held |
| --- | --- | --- |
| Static | 83, 70, 70 | whitespace with option enabled, replacement prefix, default tab |
| Measured with grading guidance | 74, 70, 70 | whitespace with option enabled |

One static check incorrectly predicted that the suite catches the whitespace
change. After measurement the remaining dispute concerned whether the public
promise covers a space-only line without an adjacent empty line. We withhold
the panel score whenever any grade differs or contradicts execution. The two
interventions changed together, so their individual effects remain unknown.
These experiments leave shipped prompts and score weights unchanged.

Offline replay uses only committed evidence.

```sh
node scripts/test-upstream-blind.mjs --go
node scripts/indent-consensus.mjs
node scripts/indent-consensus.mjs --measured
```

For optional reproduction, put Git checkouts containing the pinned commits
under their repository basenames in a common parent. Only the first command
below runs upstream code. It uses Node 26.15.0, a temporary copy, an empty
child environment and read permission restricted to that directory. Run only
after reviewing the pinned sources. It installs nothing and excludes type tests.
The other commands use live Codex sessions and write ignored traces under
`evals/codex/runs/`. Add `--traces <directory>` to offline replay before
`--measured` when checking the original trace files.

```sh
node scripts/probe-indent.mjs --execute <parent>
node scripts/test-upstream-blind.mjs --go --live <parent> <model> --interactions
node scripts/indent-consensus.mjs --live <parent> <model>
node scripts/indent-consensus.mjs --live <parent> <model> --measured
```

### Checking the exact Go witnesses and settling narrow disputes

**Correction to the frozen Go discovery target.** The 3/3 result above counts
mentions of the split-write risk. The original example in
`test-upstream-go.json` incorrectly predicts an extra prefix from resetting
`bol` alone. After writing `a`, the prefix offset already equals the prefix
length. For a buffer, the next prefix slice is empty. Resetting both `bol` and
`off` produces `>a>b` instead of `>ab` and escapes the pinned tests. The two
cases remain separate in the replay. Resetting `sel` and `bol` changes the
result across a newline but leaves the same-line witness unchanged.

The opt-in generator matches unique source sites in the two pinned snapshots.
It swaps nested calls, bypasses a zero limit, enumerates line-state resets
and changes prefix selection. Operators and inputs were designed after
discovery. Each input runs separately against the original and modified
implementation. The original tests run without the witness test. Both controls
must fail at their expected assertion. Unexpected failures abort collection.
With Go 1.27.5 the nine witnesses produced four escapes, two caught changes
and three unchanged outputs. Unchanged applies only to that input. The Go
property test uses random samples, so a pass describes the observed run.

Three tool-free Codex sessions (gpt-6.1-terra, low effort) saw the files,
patches, inputs and baseline outputs in different orders. They predicted
26/27 dispositions correctly. Round three incorrectly predicted an extra
inline prefix for the combined selector and line-start reset. Execution
excludes that witness. Two escaping changes violate the same prefix-order
requirement, so the reviewed grouping deducts once. All escape grades agreed.
The fixed catalog scores are 95 for go-humanize and 90 for text. An escape
with inconsistent grades withholds its project's score. This small replay
does not measure open-ended discovery or whole-project health.

The optional indent-string ruling applies a reviewed interpretation of
`index.d.ts:10,18` and `index.js:36`. With empty lines included, each line
gets the prefix. The exception for whitespace applies with the option off.
For simple LF inputs with default indentation and count one, the rule checks
both outputs independently against that interpretation. It resolves only
Warning/Suggestion disputes about dropping the prefix on space-only lines.
The measured votes remain 74, 70, 70. The optional ruling gives 70.
The interpretation was chosen after seeing the dispute and needs independent
validation. Default replay still withholds the score.

Offline replay reads the committed data and runs no upstream code.

```sh
node scripts/go-consensus.mjs
node scripts/indent-consensus.mjs --measured --adjudicate
```

For opt-in reproduction, review the six pinned Go files first. The first
command runs local Go tests in temporary directories with module downloads
disabled. It requires a trusted local toolchain and provides no OS sandbox.
The second starts three live Codex sessions without executing upstream code.
It verifies its own traces and prints a fresh summary. The last command checks
the committed archive against the original run directory.

```sh
node scripts/probe-go.mjs --execute <checkout-parent> > go-results.json
diff -u evals/codex/go-measurements.json go-results.json
node scripts/go-consensus.mjs --live <checkout-parent> <model>
node scripts/go-consensus.mjs --traces <original-run-directory>
```

### Blind transfer to three more Go projects

We selected new snapshots of lithammer/dedent, MakeNowJust/heredoc and
mitchellh/go-wordwrap. Each scope contains the implementation and its
same-package test file. Dedent includes its executable example. Heredoc
excludes the external package examples in `example_test.go`. All results
are limited to these files. The probes, expected assertion sites and
contract adapters in `scripts/go-transfer.mjs` were fixed before collecting
model responses. The candidates were hand-selected after inspecting the
files, so these are targeted challenges with no population accuracy estimate.

Each project has one escaping change, a second input that leaves output
unchanged under that same change, and a separate caught control. We replayed
the pinned tests and checked the exact outputs twice with Go 1.27.5. The
records matched byte for byte.

| Project | Escaping change | Unchanged input | Caught control |
| --- | --- | --- | --- |
| dedent | Ignore later reductions of the common margin | Increasing indentation | Keep the first margin when spaces conflict with tabs |
| heredoc | Recognize only tabs for indentation | Tabs only | Include the same-line first line in the minimum |
| go-wordwrap | Count a supplementary character twice | ASCII only | Break at a nonbreaking space |

**Fixed candidates.** Three independent tool-free sessions saw the same
nine replacements in different orders, the six files, inputs and original
outputs. The prompts omitted changed outputs, controls and suite outcomes.
All 27 disposition predictions matched execution. This metric ignores
severity and does not check the free-text evidence. The first two projects
received unanimous Warning votes and fixed-catalog scores of 95 each.
For wordwrap the votes were Suggestion, Warning, Warning. The panel withheld
the score because the common-margin rule cannot settle a character-width
dispute.

The original JavaScript rule is tied to its source revision. Here we test
the same approach with a new shared contract for two Go APIs. For nonempty
ASCII lines indented with spaces, independently compute the minimum margin
and compare both outputs. Account for Doc consuming an initial LF. The rule
only handles a complete loss of margin removal and a Warning/Suggestion
split. No in-scope disagreement arose naturally. Injected disagreements in
unit tests exercise both adapters separately from the observed votes.
The evidence demonstrates abstention outside the contract. Correct resolution
of naturally occurring in-scope disagreements remains unverified.

**Open discovery.** In a separate experiment each session saw only one pair
of files and the previous interaction prompt. All nine sessions read
`brooks-test`. Both experiments used gpt-6.1-terra at low reasoning effort.
We assigned behavior labels to scored findings after collection.

| Scope | Target hits | Control alarms | Balanced scores |
| --- | --- | --- | --- |
| dedent | 1/3 | 0/3 | 95, 95, 95 |
| heredoc | 3/3 | 0/3 | 90, 85, 85 |
| go-wordwrap | 0/3 | 0/3 | 95, 95, 95 |

Hits refer to the lost obligation. The dedent hit proposed keeping the
first margin, while the measured change clears it. Both miss a later
reduction. Stripping a first line after computing the margin differs from
including it in the minimum. Counting multibyte spaces differs from counting
supplementary word characters. Six of seven tied pairs differed in behaviors.
Only one of nine pairs matched all diagnoses. Other findings remain unverified.
The fixed panel supplies candidates, so its agreement cannot measure recall.

Offline replay uses the archived measurements and reports.

```sh
node scripts/go-consensus.mjs --transfer
node scripts/test-upstream-blind.mjs --transfer
```

Optional reproduction requires the pinned Git checkouts under their repository
basenames. Review the six files before running the first command, which runs
upstream code with the same local Go precautions described above. The last two
commands start live sessions and write new traces under the ignored runs folder.

```sh
node scripts/probe-go.mjs --transfer <checkout-parent> > transfer.json
diff -u evals/codex/go-transfer-measurements.json transfer.json
node scripts/go-consensus.mjs --transfer --live <checkout-parent> <model>
node scripts/test-upstream-blind.mjs --transfer --live <checkout-parent> <model> --interactions
```

### Testing autonomous boundary discovery

The previous transfer panel exposed two misses. The updated test skill
reverses unequal inputs to check whether later values can replace earlier
ones. At a text boundary it distinguishes byte, code point and UTF-16 unit
counts. We reused the interaction prompt, scope, model and reasoning effort
from the previous panel. No candidate list or expected verdict went to
the reviewer. These projects informed the change, so the results measure
recovery on known examples. They cannot establish generalization.

We also repeated discovery after adding one ordinary Go assertion per
project in a temporary copy. Each new assertion passed on the original
and failed on the same previously escaping mutation at
`additional_test.go:7`. We counted only a scored claim that the protected
obligation still escapes as a repeat alarm. A different branch can remain
unprotected. For example, the added Doc assertion starts with LF. A change
that ignores spaces only when input begins with content can still survive.

| Target obligation | Prior hits | Updated hits | Repeat alarms after adding the test |
| --- | --- | --- | --- |
| dedent, reduce a later margin | 1/3 | 3/3 | 0/3 |
| heredoc, recognize ASCII spaces | 3/3 | 3/3 | 0/3 |
| go-wordwrap, count a supplementary character once | 0/3 | 3/3 | 0/3 |

There were also zero alarms on the three original covered controls across
nine reviews per condition. The full set of diagnoses matched in 4/9 pairs
on the updated original suites, up from 1/9. All nine pairs tied on score.
Five of those ties masked different behaviors. On the strengthened suites
none of nine pairs matched all diagnoses.

The labels are manual and capture the obligation. They do not certify every
output prediction or establish overall precision. Spot checks exposed an
error in an additional heredoc finding in rounds two and three. When a
change retains the initial two-tab minimum, the second line `"\tB"` is
exactly two bytes long. The implementation slices it to the empty string.
The altered implementation passed the suite and returned `"A\n\n"` for
`"\n\t\tA\n\tB\n"`. Both reports incorrectly predicted a retained second
line. The original answers remain in the archive.

Offline comparison checks the original and strengthened mutation evidence,
prompt and project identities, model settings, distinct traces and scores.

```sh
node scripts/compare-go-discovery.mjs
```

Optional reproduction uses the same reviewed checkouts as the transfer
experiment. The first command executes upstream tests with the local Go
toolchain. The two live commands collect new reviews. Label the scored
findings separately before comparing new archives.

```sh
node scripts/probe-go.mjs --guarded <checkout-parent> > guarded.json
diff -u evals/codex/go-guarded-measurements.json guarded.json
node scripts/test-upstream-blind.mjs --transfer --live <checkout-parent> <model> --interactions
node scripts/test-upstream-blind.mjs --guarded --live <checkout-parent> <model> --interactions
```

### Checking the predicted output separately from discovery

We froze two new targets and two caught controls in `scripts/go-fidelity.mjs`
before collecting six static Codex reviews with the #69 skill, three per
project (gpt-6.1-terra, low effort). We kept the interaction prompt and asked
for one single-line JSON witness per change in the Consequence field. No
patches, target names, controls or measured outputs went to the reviewer.
The additional tracing guidance in this change follows the experiment.
We have not measured its effect on fresh model predictions.

| Scope | Target hits | Control alarms | Scores |
| --- | --- | --- | --- |
| iancoleman/strcase, lower camel after digits | 3/3 | 0/3 upper camel after digits | 95, 85, 90 |
| agnivade/levenshtein, rune count with an empty left argument | 3/3 | 0/3 distance above 65535 | 90, 95, 95 |

The first scope includes camel conversion, acronym configuration and
`camel_test.go`. The second includes the implementation and three deterministic
tests through TestUnicode. To run offline we removed the benchmarks, fuzz
functions and external imports, and called the same package directly. Both
experiments used the same scoped files for review and execution. These are
targeted examples. Across six within-project pairs, none reproduced the full
diagnosis. The results cannot establish general recall or precision.

**Output check.** After collection we manually labeled scored findings and
bound each witness to a reviewed change or to an unresolved entry. The
runner compiles only reviewed fixtures in source control. Report text never
becomes executable input. Offline comparison requires the pinned revision,
change ID and exact call. It checks the original and changed outputs, including
type, case and whitespace. A match establishes observed output and survival
in the scoped tests. Contract interpretation and severity require separate
review. Repeated calls count as predictions, not independent changes.

Of 16 predictions, 12 matched both values. Three predicted the wrong casing
after moving acronym lookup before trimming. The configured PostgreSQL example
actually yields `PostgreSql` or `postgreSql` because the first capital after
the lowercase run survives. The changes still escaped the tests. One
normalization claim has no reviewed operator because the report did not
specify a normalization form. It remains unresolved. The two historical
heredoc discrepancies above are replayed separately. Where only line two
was predicted, the comparison uses just that line of the changed output.

Offline replay verifies the frozen artifacts without Go or model access.

```sh
node scripts/test-upstream-blind.mjs --fidelity
node scripts/check-witnesses.mjs
```

For opt-in reproduction, put strcase, levenshtein and the earlier heredoc
checkout in one parent. Review the pinned files and operators first. Both
probe commands run upstream Go code in temporary directories without module
downloads or an OS sandbox. The final command starts six live sessions using
the current checkout. Use the #69 skill files for the original condition.
New responses require separate labels and reviewed bindings.

```sh
node scripts/probe-go.mjs --fidelity <checkout-parent> > fidelity.json
diff -u evals/codex/go-fidelity-measurements.json fidelity.json
node scripts/probe-go.mjs --witnesses <checkout-parent> > witnesses.json
diff -u evals/codex/go-witnesses.json witnesses.json
node scripts/test-upstream-blind.mjs --fidelity --live <checkout-parent> <model> --interactions
```

### Independent guide comparison and automatic witness matching

We compared the test guides at `1cb3c5d` and `e0a6127` on a previously
unused project, huandu/xstrings at `4228add`. The review covered formatting,
its supporting files and the formatting tests listed in
`scripts/go-independent.mjs`. Six tool-free sessions received the full guide
text, the same scoped files, a literal change and a call for each case.
They saw neither the expected values nor the suite verdicts. Each guide ran
with the original, reversed and rotated orders. All sessions used
gpt-6.1-terra at low reasoning effort. Local Go execution established three
escapes, two unchanged outputs and one caught change per order.

| Guide | Exact before and after | Correct disposition |
| --- | --- | --- |
| #69 | 17/18 | 18/18 |
| #70 | 18/18 | 18/18 |

The earlier guide missed two spaces in the changed result for the carriage
return case in round three. Both versions correctly classified it as caught.
One difference on six repeated examples is weak evidence about general
improvement. This experiment isolates the guide on supplied candidates.
It does not measure skill discovery or independent risk identification.

**Open discovery.** We repeated the earlier strcase and levenshtein reviews
with the #70 checkout, keeping the model settings, files and prompt fixed.
All six runs read the skill. They found the six targets with no alarms on
the six specific controls. The mean absolute score difference within pairs
fell from 5 to 3.33. Full diagnoses matched in 0/6 pairs in both panels.
One new pair agreed on behavior but grouped findings differently.

**Automatic matching.** The offline matcher reads structured witnesses in
scored Consequences. It requires a pinned source and test scope, a unique
call and setup, and wording compatible with a reviewed operation. An inline
configuration expression can match a fixed template by string equality.
The matcher never evaluates expressions. It removes the witness lines before
checking prose and compares the predicted outputs only after selection.
The patterns cover these fixtures and cannot establish semantic equivalence
for arbitrary prose. Unknown or ambiguous cases stay unresolved.

The matcher reproduced the previous 15 bindings and one abstention. On the
new reports the **original catalog** matched 11/19 predictions. After reading
the reports we reviewed and ran seven additional examples. With those added,
18/19 matched, all with exact outputs. The remaining NFC normalization
proposal has no executed operator. This is a retrospective coverage figure.
Creating new operators and assigning the discovery labels still require
review. The old and new open reviews proposed different examples.

To separate recurring obligations from score ties, the replay lists support
by project and reviewed operation. Multiple examples in a round count once.
An obligation is consistent only if it appears in all three rounds, has a
single severity and every matched witness verifies. The repeat had four such
obligations across both projects, compared with three previously. The replay
retains all other leads and raw results without replacing the reports' scores.

Offline replay needs neither a model nor an upstream checkout.

```sh
node scripts/guide-pair.mjs
node scripts/match-witnesses.mjs
```

For optional reproduction, review the pinned snapshots and operators first.
The first two commands below execute Go in temporary directories with module
downloads disabled and no OS sandbox. Compare their output to
`go-independent-measurements.json` and `go-followup-measurements.json` under
`evals/codex/`. The last two commands start live sessions. The paired run
requires both historical commits in Git. The discovery run uses the current
skills and needs strcase and levenshtein under the checkout parent.

```sh
node scripts/probe-go.mjs --independent <checkout-parent>
node scripts/probe-go.mjs --followup <checkout-parent>
node scripts/guide-pair.mjs --live <checkout-parent> <model>
node scripts/test-upstream-blind.mjs --fidelity --live <checkout-parent> <model> --interactions
```

### Generate a behavior inventory and reconcile T5 diagnoses

Run `node scripts/behavior-inventory.mjs` offline for the two historical
panels followed by the new repeat and blind panels. To process an unlabelled
report from one of the pinned scopes, run
`node scripts/behavior-inventory.mjs --report <pinned-commit> <report.md>`.
Supply a complete Test Quality Review with a separate single-line
`Witness: {"call":"...","before":1,"after":2}` in the Consequence for
each claimed change. The caller supplies the reviewed revision and must use
the exact test scope in the corresponding panel. No report text is executed.

The inventory is generated from measured cases. The reviewed operator ID
identifies the obligation. The source revision, test digest, mutation digest
and obligation must all agree to share an issue. Setup, call, outcome,
assertion and observed outputs remain available per example. One finding can
split across independently editable paths. Multiple findings can contribute
to one deduction for a verified shared change with one grade. The references
retain the original finding and witness positions. Covered, unchanged,
unmatched, disputed and incorrect predictions withhold the projected score.
Empty evidence also withholds it. Only complete sets of issue keys and grades
count toward pair agreement. Withheld pairs stay in the denominator.

This is an experimental projection using the balanced preset. It leaves the
original reports and dashboard intact. Operators and the interpretation of
their obligations still require review. Matching uses literal calls, setup
and narrow prose hints. An exact output match establishes the measured
example only. It cannot prove the prose describes precisely the same edit,
that a suggested remedy is sufficient or that discovery was exhaustive.

Three low-reasoning Codex rounds per project used the revised test guide.
The independent basex panel froze the target and control before collection.
The other two projects repeat the earlier snapshots. Manual labels measure
raw agreement and target hits separately from automatic grouping.

| Panel | Target hits | Covered alarms | Frozen matches | Exact after follow-up | Raw identical pairs | Grouped identical pairs | Withheld pairs |
| --- | --- | --- | --- | --- | --- | --- | --- |
| strcase and levenshtein | 6/6 | 0/6 | 10/25 | 25/25 | 0/6 | 1/6 | 0/6 |
| eknkc/basex | 2/3 | 0/3 | 0/10 | 9/10 | 0/3 | 0/3 | 2/3 |

The first and third strcase runs scored 70 and 85 before grouping. Four
separate configured branch changes appeared together in the third report.
Both project to 70. The second run still scores 95 because it found only
one of the six obligations. In basex the third run predicted hex 02 for a
byte-indexed lookup. The actual lookup failed and the witness ignored the
error, producing an empty string. That run stays unscored. The independent
target was digit truncation, so indexing the UTF-8 bytes of the alphabet
counts as a different edit. The small sample gives no general accuracy rate.

The supplemental NFC probe reduced the distance between composed and
decomposed é from 2 to 0 while the selected tests still passed. Including
it also verifies the previously unmatched call in each historical panel.
The original matcher retains its historical evidence cutoff.

For optional reproduction, use the pinned checkouts named in
`scripts/go-inventory.mjs` and `scripts/go-fidelity.mjs`. The probe commands
run reviewed Go code in temporary directories without an OS sandbox. The
normalization probe checks the vendored Go 1.27.5 x/text source digest before
use. The final command starts three live Codex sessions.

```sh
node scripts/probe-go.mjs --inventory <checkout-parent>
node scripts/probe-go.mjs --inventory-followup <checkout-parent>
node scripts/probe-go.mjs --basex-followup <checkout-parent>
node scripts/probe-go.mjs --normalization <checkout-parent>
node scripts/test-upstream-blind.mjs --inventory --live <checkout-parent> <model> --interactions
```

### Cross-language discovery and independent verification

Two new snapshots exercise unrelated contracts. The JavaScript scope is
`visionmedia/bytes.js` format against 14 synchronous tests in
`test/byte-format.js`. The Python scope is `arthurdejong/python-stdnum`
EAN validation against three module doctests. Neither scope covers the
whole upstream repository. Source and support file pins live in
`scripts/cross-language.mjs`.

Run `node scripts/cross-language.mjs` for offline replay. To generate a
verdict-free list directly from the pinned checkouts, use
`node scripts/cross-language.mjs --inventory <parent>`. The parent contains
`bytes.js` and `python-stdnum`. The extractor reads Git objects without
running either project. It derives line locations, literal edits and
distinguishing arguments from supported decisions in source order.

- For format, extract the option reads and the unit thresholds. Disable
  each option separately on negative values and change each inclusive
  threshold to a strict comparison. Option settings are reviewed examples.
- For validate, remove each length alternative separately, then bypass
  length and checksum rejection one at a time. Generate zero-filled values
  of the required lengths and change a check digit for the last probe.

These are narrow source patterns with reviewed operators. An absent pattern
does not establish coverage. Invalid cases, unavailable tests and execution
errors must be investigated before extending the panel.

#### Results on the initial guide

The open arm used three fresh read-only Codex sessions per project with
the same prompt, source and tests. The tool-free verification arm received
the generated changes and inputs in forward, reverse and rotated order.
It saw no prior reports, outputs, verdicts or grades. Both used
`gpt-6.1-terra` at low reasoning. Manual labels assigned after collection
bind each open finding to one or more proposed changes. Raw trace digests
are retained. Only temporary checkout prefixes in citations were removed.

| Scope | Blind hits across rounds | Blind covered alarms | Exact guided outputs | Correct guided verdicts |
| --- | --- | --- | --- | --- |
| Byte formatting | 0/15 | 0/15 | 30/30 | 30/30 |
| EAN validation | 8/9 | 0/9 | 18/18 | 18/18 |

An open hit requires the corresponding change. For example, losing the sign
under a custom unit differs from ignoring that unit on negative inputs.
Across six within-project pairs, open discovery had one identical behavior
set and zero identical diagnoses including grouping and severity. Guided
checks agreed on all six pairs including output and grade. Their projected
scores of 75 and 85 apply only to the generated panel. Any output mismatch,
disputed grade or conflict with execution withholds that projection. An
open report claimed 65 for seven warnings and one suggestion. Replay
records the discrepancy and uses 64 for arithmetic comparisons, keeping
the archived answer unchanged.

After discovery, 18 additional reviewed probes exercised 17 other changes.
Eight changes appeared in multiple rounds and nine appeared only once.
All changed a result while the scoped tests passed. A majority filter would
have lost those nine leads. No additional probe enters the initial hit rate.
Execution shows a gap for a representative edit. Establishing the governing
contract and checking every proposed remedy still require review.

The character guard illustrates why even repeated findings need output
checks. Two of three reports predicted ValueError for a final non-digit
after removing that guard. The calculation receives the prefix without
the last character, so both executed variants raised InvalidChecksum.
Replay checks these specific exception claims separately from agreement
about the missing protection.

#### Same-project retest

After inspecting those results, the revised guide explicitly crosses sign
and option handling, checks accepted alternatives, and traces the portion of
input reaching a helper. Six fresh sessions used the original discovery
prompt without the checklist. The projects were already known when the
guide changed. This measures a targeted retest with no claim of transfer.

| Metric | Initial | Revised |
| --- | --- | --- |
| Formatting hits | 0/15 | 14/15 |
| EAN hits | 8/9 | 9/9 |
| Targets found in all three rounds | 2/8 | 7/8 |
| Covered alarms | 0/24 | 0/24 |
| Exact final-character exception predictions | 1/3 | 3/3 |
| Identical open diagnoses | 0/6 | 0/6 |
| Formatting score range in points | 11 | 30 |
| EAN score range in points | 5 | 5 |

Seven new leads survived supplemental execution. In particular, shifting
a threshold one byte early escaped for MB through PB but was caught for
KB. This differs from changing inclusivity at the threshold itself, which
was caught for every unit. Variation outside the initial panel still drives
large score differences. Keep the projected scores separate from the
full reviews. Zero alarms on selected controls gives no bound on false
positives elsewhere.

#### Reproduction

The probe runner executes only the selected file snapshots and reviewed
changes in fresh temporary directories, without installing dependencies.
It provides synchronous describe/it functions for the pinned Node assertions
and an isolated Python doctest runner. It has no OS sandbox. Review the pins,
source and operators before opting in. Never feed model edits to the runner.

```sh
node scripts/probe-cross.mjs --execute <parent>
node scripts/probe-cross.mjs --followup <parent>
node scripts/cross-language.mjs --live <parent> <model>
node scripts/cross-language.mjs --guided <parent> <model>
node scripts/cross-language.mjs --verify <parent> <initial-traces> <guided-traces> <retest-traces>
```

The two live modes each start six isolated sessions. The live discovery
mode uses the checked-out guide. For the original arm use the guide from
`6e8455c`. Assign one label group per parsed finding after collection.
Use an existing ID only for the corresponding change. Record other leads
separately and review new operators before execution. Verification checks
the archived answers against their original local traces, the guide excerpts
read by discovery sessions, prompt digests, generated edits and mutation
hashes. Fresh sessions have distinct traces and need their own archive.

### Fixed inventory scores on new Ruby and Go projects

The shipped [inventory workflow](../skills/brooks-test/inventory.md) scores
a frozen set of measured T5 obligations. The scorer binds each round to
the same revision, test scope, examples, contracts and strictness. It
compares the actual finding ledger across rounds and uses the dashboard's
deduction function. Complete agreement is required for a final score.
When a scoped assertion caught the change, the scorer records contrary
predictions and removes the claim from deductions. Unlike the earlier
experimental projection, a confirmed caught change cannot veto the entire
score. Incorrect escape outputs or conflicting escape grades still withhold it.

Two new projects exercised string matching and cache lifecycle behavior.
The Ruby adapter extracts prefix matching, quoting, collisions and delegation.
The Go adapter locates cache promotions by method, overwrite, capacity,
eviction, count and callback payloads. Both use reviewed witness scenarios
for the pinned source shapes. They do not handle arbitrary Ruby or Go.

Six independent discovery sessions used the guide merged in #73 before
adding the inventory scoring instructions. Six separate tool-free checks
saw the candidate edits in three orders. Both used gpt-6.1-terra at low
reasoning. The initial discovery prompts omitted the candidate list.
The scoped measurement covered two Ruby tests and three Go tests.
Manual labels associate open findings with proposed changes after collection.

| Project | Open scores | Open range | Fixed T5 scores | Target hits in open reports | Open control alarms |
| --- | --- | --- | --- | --- | --- |
| ruby/abbrev | 80, 70, 79 | 10 | 90, 90, 90 | 5/6 | 1/9 |
| golang/groupcache LRU | 45, 25, 20 | 25 | 70, 70, 70 | 12/18 | 1/6 |

None of the six open pairs had identical diagnoses. The guided checks
predicted 39/39 exact output pairs and 36/39 correct dispositions. All
three Ruby checks missed the same newline assertion at test_abbrev.rb:50
when the string prefix lost its anchor. Execution excluded the unsupported
deduction in every round. The fixed inventory contains eight escapes and
five controls. It reproduces the earlier JavaScript and Python projections
of 75 and 85 on their own scopes. Its zero range says nothing about the
stability of out-of-inventory findings. Those labels remain in `overlap`
for separate review. Open alarms count only matching control edits.

Run `node scripts/stable-scores.mjs` offline. Use `--example ruby` or
`--example go` to print an inventory and checks bundle for the shipped
scorer. For optional reproduction, put the pinned Git checkouts under
`<parent>/abbrev` and `<parent>/groupcache`. Review the sources and
operators first. The probe runs Ruby with test-unit and Go with module
downloads disabled in temporary directories without an OS sandbox.
The live commands start three sessions per project. Verification requires
the original trace directories and the pinned source snapshots.

```sh
node scripts/stable-scores.mjs --inventory <parent>
node scripts/probe-cross.mjs --transfer <parent>
node scripts/stable-scores.mjs --live <parent> <model>
node scripts/stable-scores.mjs --guided <parent> <model>
node scripts/stable-scores.mjs --verify <parent> <blind-traces> <guided-traces>
```

## Complete test reviews with open discovery

Run `node scripts/open-reviews.mjs` offline to replay the pinned
`evals/codex/open-*.json` evidence. Export a review history with
`node scripts/open-reviews.mjs --history python-humanize/humanize` or
`--history invl/retry`. See [the review workflow](../skills/brooks-test/open-reviews.md)
for queue and scoring rules.

Two new Python snapshots in [ast-panel.mjs](../scripts/ast-panel.mjs) cover
list formatting and retry behavior. Each received three isolated complete
T1–T6 reviews per arm with the guide at `7c13fde`, Codex gpt-6.1-terra,
low reasoning and balanced scoring. Both arms allowed unrestricted findings
within the listed files. The second added Python AST sites and source-order
instructions together. No finding labels were supplied to discovery.
Manual labels bind parsed findings to independently correctable obligations
after collection. All reported findings happened to be T5.

| Scoped project | Guide alone | Guide plus map | Union (seen once) | Initial union rechecks |
| --- | --- | --- | --- | --- |
| python-humanize/humanize | 85, 80, 75 | 85, 96, 85 | 7 (3) | 69, 73, 65 |
| invl/retry | 50, 4, 25 | 40, 30, 39 | 29 (11) | 0, 0, 0 |

Scores use parsed severities. Two retry reports stated 0 and 35 where the
ledger gives 4 and 39. Across six within-project pairs per arm, mean absolute
score difference fell from 18.67 to 7. The list range grew from 10 to 11.
Neither arm had any exact diagnosis matches or identical obligation sets.
The sample cannot isolate an AST effect or demonstrate general stability.

Three tool-free checks per project assessed the shared union in different
orders. Retry had three identical decisions per issue (27 warnings, one
suggestion and one dismissal). Each incurred 136 points before flooring.
This is conditional agreement over a larger set than any one report.
It does not estimate whole-project quality or confirm every mutation.

For humanize, two disputed changes survived all 14 scoped tests with an
explicit public export. A control failed four. Three further checks used
this evidence, retiring six old votes. Treating a string as one element
settled at warning. Using repr instead of str still split warning and
suggestion. The remaining sensitivity spans 65–69. Withhold the final score.
Model checks and manually bound claims still require semantic review.

### Reproduction boundaries

With the two git clones under a parent directory by repository basename,
`--verify PARENT BASE_DIR MAPPED_DIR CHECK_DIR REFRESH_DIR` additionally
checks the four private run directories against regenerated prompts and
trace hashes. Raw traces stay local. To repeat the execution probe use
`python -I scripts/probe-open.py PARENT/humanize` in an isolated environment
with pytest 9.2.0. This explicitly runs pinned upstream tests.

Live collection is opt-in. Pass one of `--base`, `--mapped`, `--recheck`
or `--refresh` followed by the parent directory and model to
`node scripts/open-reviews.mjs`. Fresh discovery uses the current checkout.
The last two modes use the archived union and measured evidence respectively.
New discovery requires independent label binding before constructing a new
union. Go parser tests exercise syntax only. Neither Go blind transfer nor
the subsequent guide edits were evaluated in this panel.

## Go and TypeScript open discovery and semantic grouping

Run `node scripts/transfer-reviews.mjs` for offline replay. Export inputs to
the portable grouping CLI by adding `--discoveries google/uuid` and
`--votes google/uuid` in separate invocations. Four fresh scopes
cover exponential backoff, nullable UUID conversion, time intervals and index
swapping. See [pinned files](../evals/codex/transfer-projects.json). Reviewers
inspected only the supplied files, treated dependencies as opaque and did
not run project code. These are runtime test reviews across T1–T6.

Each snapshot received three independent Codex discovery passes per arm
(gpt-6.1-terra, low reasoning, balanced). The baseline used the guide at
`4e5d4f7`. The experimental copy added [this paragraph](../evals/codex/transfer-experiment.md)
immediately before “Before scoring, build a working inventory”. The same prompt
was used for both. No labels or candidate lists entered discovery.

| Scope | Baseline | Experimental | Grouped reference pairs matched after challenge |
| --- | --- | --- | --- |
| cenkalti/backoff | 59, 63, 54 | 74, 68, 59 | 102/117 |
| google/uuid | 25, 30, 49 | 50, 30, 54 | 84/104 |
| date-fns/date-fns | 80, 85, 93 | 75, 80, 85 | 24/48 |
| remeda/remeda | 65, 65, 75 | 70, 75, 60 | 19/55 |

The parser recovered all 189 findings. Eight stated scores differed from the
severity ledger. The table uses recomputed scores. Across 12 within-scope
pairs per arm the mean absolute gap grew from 9.33 to 10.67. Mean finding
set overlap fell from 62.5% to 59.6%. Neither arm reproduced an entire set
with matching risk and grade in any pair. The experimental paragraph was
therefore kept out of the shipped guide.

### Grouping tradeoffs

Three separate tool-free sessions per scope grouped shuffled evidence without
grades, round identity or reference labels. A fourth session per scope later
challenged the causal equivalence of proposed changes using a stricter prompt
and fresh order. It received the evidence alone. The challenge was designed
after examining disagreements. These are exploratory results on this sample.

The reference is a manual mapping of report findings to obligations. Bundled
claims have their own labels. One remeda label was corrected on checking its
actual negative-index witness after inspecting disagreements. The two reports
both normalize every negative index to the last position. The reference is
fallible and tests equivalence only. It does not certify the diagnosis.

- Requiring identical groups from three partitions matched 247 of 324
  reference pairs and linked two additional pairs. Passing a zero factor
  and skipping a randomization call were conflated.
- Requiring identical whole groups from all four matched 188 of 324 with
  no extra pairs. Keeping the intersection of the four partitions for
  provisional review recovered 229 of 324 (70.7%) with no extra pairs.
  All 76 findings with uncertain or disputed boundaries remain flagged.
  Every project still has unresolved grouping. No final score follows
  from the automatic matches.

A separate exploratory calculation pools both discovery arms. Compare
every disjoint pair of equally sized subsets within each project using
the manually labeled union for each subset. Mean Jaccard overlap was 59.2%,
62.7% and 66.1% for one, two and three reports per side. These comparisons
reuse reports, mix guides and do not measure recall or causal improvement.
Backoff overlap decreased with pooling. Retain singletons for review.

### Reproduction

`--verify BASE_DIR NEW_DIR PARTITION_DIR CHALLENGE_DIR` checks all 40 private
session traces including prompt bindings, final answers and observed guide
reads. Raw runs stay local. For opt-in live discovery use
`--collect PARENT MODEL` with clones by basename at the pinned commits and
the desired guide in the checkout. `--partition MODEL` and `--challenge MODEL`
use the archived discovery arms. New reports need fresh reference labels.
See [open reviews](../skills/brooks-test/open-reviews.md) for the portable
workflow, the pending queue and reporting deductions past the score floor.

## Frozen source inventories on new Go and Python scopes

Run `node scripts/behavior-panel.mjs` offline to replay the recorded comparison.
Use `--queue fatih/camelcase` to inspect the unresolved source rows and the
evidence behind each disposition. The four [snapshots](../evals/codex/behavior-projects.json)
cover HTTP path handling, error aggregation, word splitting and encoding.
The discovery guide was the version from #76. The later usage note in
the guide was added after collection.

Three independent complete T1–T6 reviews per arm and scope used Codex
gpt-6.1-terra with low reasoning and the balanced preset. Both arms read
the same files. The second added deterministic source questions and required
a disposition for each row. Neither received expected findings. This tests
both changes together. Reviewers could add findings outside the inventory.
See [the workflow](../skills/brooks-test/open-reviews.md) for field meanings.

| Repository | Baseline scores | Inventory scores | Rows agreed in all passes | Matched reference pairs |
| --- | --- | --- | --- | --- |
| hashicorp/go-cleanhttp | 75, 75, 75 | 70, 70, 70 | 13/16 | 64/64 |
| hashicorp/go-multierror | 60, 55, 55 | 55, 65, 60 | 15/27 | 68/86 |
| fatih/camelcase | 85, 80, 75 | 70, 85, 80 | 23/47 | 15/32 |
| pallets/itsdangerous | 49, 65, 70 | 60, 58, 58 | 13/25 | 60/92 |

All 345 dispositions were recorded, including eight unknowns. Only 64 of
115 rows received the same determinate status in all three passes. For
example, the malformed-input guard was marked protected once and missed
twice. A shared status cannot establish agreement on the actual defect.

Across 12 within-scope pairs per arm, mean Jaccard overlap of independently
labeled findings rose from 48.8% to 57.5%. Mean absolute score difference
fell from 6 to 4.5. Exact matches including risk and severity fell from two
to one. The two middle scopes had wider score ranges with the inventory.
The encoding scope accounts for the net improvement in score spread.
All reported scores matched the severity ledger. Keep this workflow opt-in.

### Grouping transfer

The [reference](../evals/codex/behavior-reference.json) was labeled from the
reports and frozen before any grouping sessions. Each label describes an
independently correctable obligation. For example, dropping valid errors
after a nil and retaining a nil entry are distinct. Bundled claims keep
separate labels. These judgments are fallible and do not validate truth.

The same three shuffled partitions and fourth challenge as #76 were applied
without tuning to these projects. Across 160 findings, 207 of 274 reference
pairs were recovered (75.5%) with no extra links against this reference.
There were 56 findings with unsettled group boundaries. The comparison
measures agreement on pairing, not the false positive rate of diagnoses.
No scope reached a settled final score. Pair counts reuse findings.

### Experimental normalization

For each discovery report let D be the full deduction before flooring, W
the preset warning weight and N the number of frozen implementation sites.
Compute the comparison index as `100 / (1 + D / (W * N))`. This choice puts
one warning-equivalent per site at 50. It preserves differences past the
canonical floor. Both arms use the same source inventory for this calculation.
The control reviewers did not see it. No production score or gate uses the index.

Mean absolute differences were 2.56 and 1.77 index points respectively.
The scale compresses differences by construction. Adding unrelated source
can increase the index for identical findings. Overlapping sites are not
independent contractual obligations. No real report in this panel reached
zero. Floor behavior was tested separately with synthetic findings under
all three presets. Avoid cross-project rankings or a stability claim based
on the smaller numbers.

### Reproduction

With clones at the pinned revisions under PARENT by repository basename,
use `node scripts/behavior-panel.mjs --plans PARENT` to regenerate the plans
with local Go and Python. Compare with `evals/codex/behavior-plans.json`.
For the private traces add `--verify BASE_DIR INVENTORY_DIR PARTITION_DIR CHALLENGE_DIR`
to the offline command. Live modes are explicit. Use `--base PARENT MODEL`
and `--inventory PARENT MODEL` for fresh discovery. The `--partition MODEL`
and `--challenge MODEL` modes use the archived reports only.

Separately, `node scripts/probe-behavior.mjs PARENT` executes the reviewed
hash-pinned camelcase files in temporary directories with local Go.
Compare output with `evals/codex/behavior-probes.json`. Changing the invalid
UTF-8 guard, lowercase classification and digit classification independently
changed the respective witness outputs while ExampleSplit passed. Disabling
the guard failed the example as expected. These targeted checks happened
after collection and do not certify the other findings.

## Automatically rechecking disputed behavior

`node scripts/evidence-panel.mjs` replays the two supported scopes from
the #77 panel offline. Pass `--ledger 0` for measured Go obligations or
`--queue 0` for their links to disputed inventory rows. Indices 1 and 2
select CPython 3.15 and 3.11 respectively. The reader checks the original
implementation, tests, protocol and recorded evidence. See the
[measurement format](../skills/brooks-test/open-reviews.md#recheck-with-measured-obligations).

### Discovery and execution are separate experiments

Six new isolated, static Codex reviews of the same two scopes used
gpt-6.1-terra, low reasoning and balanced scoring. They were asked to derive
observable obligations, seek distinguishing inputs and trace later effects.
They saw neither the measured results nor a supplied candidate list.
Labels were assigned manually after collection. These projects were already
known to the experiment designer. The directional split operators were
expanded after reading the discoveries.

| Static treatment | Mean overlap | Mean absolute score gap | Exact diagnoses |
| --- | ---: | ---: | ---: |
| #77 baseline | 36.0% | 10.33 | 0/6 |
| #77 source inventory | 49.3% | 5.67 | 0/6 |
| Independent contract search | 63.1% | 12.67 | 0/6 |

The new Go scores were 85, 55 and 87. Python scored 62, 68 and 67.
The prompt remains experimental. Two scopes cannot demonstrate transfer.
Three Go passes independently mentioned 1, 8 and 7 of 12 measured escape
obligations. Four more were absent from all three reports. Each Python
pass mentioned six matching obligations. Matching a label does not validate
an exact example. Keep outside findings and score disagreements visible.

### Deterministic recheck

The reviewed adapters in `scripts/evidence-cases.mjs` enumerate character
pairs, longer acronym transitions, malformed bytes, encoding options,
Base64 alphabets and byte-order boundaries. They change one AST site per
variant. Each candidate has an expected output independent of the submitted
reviews. The runner compares actual outputs and executes the scoped tests.
A two-character upper-to-lower transition can hide a missing boundary after
the acronym adjustment. Adding three-character cases reveals the difference.

| Snapshot and runtime | Changes | Caught obligations | Escaped | Unresolved | Protection rate |
| --- | ---: | ---: | ---: | ---: | ---: |
| fatih/camelcase, Go 1.27.5 | 26 | 8 | 12 | 0 | 40.0% |
| pallets/itsdangerous, CPython 3.15.3 | 10 | 2 | 6 | 1 | 25.0% |
| Same files, CPython 3.11.18 | 10 | 2 | 7 | 0 | 22.2% |

The denominator is the verified subset of the reviewed contract list.
These are conditional, unweighted rates for specific tests and changes.
The same frozen protocol produced identical evidence in three executions.
That property does not measure the repeatability of model discovery.
No production score, gate or preset changes.

The Go recheck linked escapes to 5 of 24 disputed sites. Python linked
escapes to 1 of 12 on 3.15 and 2 of 12 on 3.11. On 3.11, removing all
padding caused a BadData failure, while restoring padding only for one
length class escaped. Neither change distinguished the tested outputs
on 3.15. Runtime-specific results stay separate. The other two #77 scopes
have no execution adapter. Unmapped or disputed behavior remains open.

### Reproducing the run

Use `--verify RUN_DIR` with the offline panel to check the six private traces.
For new opt-in static reviews pass `--discover PARENT MODEL`. The archived
labels apply only to the recorded reports. The live commands below require
the two upstream clones under PARENT by basename at the pinned revisions,
local Go and isolated interpreters with pytest 9.2.0.

```sh
node scripts/run-evidence.mjs PARENT /path/to/python3.15 /path/to/python3.11 > runs.json
node scripts/evidence-panel.mjs --results runs.json > rechecked.json
```

Only the first command executes upstream code. It uses fresh directories
and hash-pinned files. Go uses the local toolchain with module downloads
disabled. The Python copy contains the real encoding and exception modules,
an empty package initializer and the scoped tests. Automatic pytest plugin
loading is disabled. The host toolchains are trusted. Temporary directories
do not provide an OS sandbox. The reader cannot authenticate arbitrary data.

See [Portable numeric probes](portable-probes.md) for the separate three-language
experiment on open-review variance, generated counterexamples and score sensitivity.

## Checking a proposed test against its caller and sibling tests

Use this manual check when a test review proposes a concrete input for a
shared decision. Keep the original report and its score intact. Record the
following evidence separately from the automated evaluation.

1. Pin the revision, original tests, public entry point, supported inputs
   and candidate behavior changes before collecting reports. Run the
   unchanged suite first. For each isolated change, check the public result
   and rerun the full original suite. Keep a failing sibling assertion as
   a control even if it exercises a different public operation. Investigate
   flaky failures and build errors before assigning a verdict.
2. Replay the proposed test through the caller named in the report. Keep
   defaults, constants, argument order, conversions and short circuits.
   Verify that the original assertion passes and that the changed behavior
   fails it for the expected reason. Record direct helper probes separately.
   For example, a caller comparing seconds against a fixed 86400 cannot
   supply the operand pair (0, 0). A configurable limit exercises another
   caller. A whole-minute guard can also hide a change at 86401 seconds.
3. Record the scope of each claim. A sibling test that fails on the same
   change rules out a whole-suite omission. A narrower observation about
   the selected test may still hold. Keep unexamined paths unresolved.

For paired reviews, track the exact inputs that expose surviving public
changes and the changes explicitly described in each report body. Naming
a second change exposed by an existing input improves written coverage
without adding an input. Reversing the operands can add a detecting input
even when the original equality check is symmetric. Keep such a proposal
separate from a change the report actually diagnosed. Record losses as
well as gains, and keep post-review probes outside the blind results.

### Classifying reviewed evidence

[The offline helper](../scripts/caller-evidence.mjs) classifies a single
numeric input against a single isolated edit. It assumes a human or a
trusted runner has already checked the records. It does not execute
projects, verify provenance, change reports or assign scores.

Pass `classifyClaim(claim, evidence)` the same pinned revision and edit
identifier on both sides. Include the file, line and exact replacement
in the edit identifier. Record the caller with its rule, defaults and
guard state, plus the ordered numeric input. Keep different operations
or configurations distinct even when they call the same helper.

* Set `baselinePassed` only after the clean suite passes. Use
  `suite: 'assertion-failed'` for a confirmed original assertion against
  this edit. This yields `refuted` even through a sibling caller.
* For `suite: 'passed'`, confirm a supported input and trace the named
  caller. A demonstrated bypass (`reached: false`) is `unreachable`.
  If the original assertion passed and the edited assertion still passes,
  the result is `masked`. Only an observed `expected-difference` through
  that caller earns `detected`.
* Leave missing evidence, timeouts, crashes and mismatched inputs
  `unresolved`. Keep all raw findings and their original scope for review.

### Inspect one completed turn offline

Run `node scripts/turn-cost.mjs path/to/events.jsonl` on a single Codex turn.
The tool prints counts only. Total includes input and output across all
commands and retries in that turn. Uncached subtracts cached input once.
Separate turns require separate accounting. Missing cache data fails the check.

For one matched project and round, run
`node scripts/cache-usage.mjs baseline.jsonl candidate.jsonl`.
Match the traces independently. Each file covers one complete turn.
Deltas subtract baseline counts from candidate counts. Inspect uncached
input and output separately. The cached fraction divides cached input
by all input and is null for zero input. A smaller cached count alone
cannot establish a change in reuse. `bothLower` requires strict decreases
in both uncached and total tokens including retries within each turn.

`repeatedOutputs` counts later commands sharing at least four consecutive
nonblank output lines with any earlier command. Shared boilerplate can match
and differently formatted reads can escape detection. Inspect the commands
before attributing cost to repeated source reads. This diagnostic has no
effect on scoring.

## Screening historical edits before drafting

Use [screenHistory](../scripts/history-screen.mjs) offline on a reviewed
suite ledger. Pass a site with `repo`, `revision`, `file`, one-based `line`
and the original `source` line, a list of `[line, from, to, ...]` tuples,
and evidence rows. Each row repeats the site and records the full
`edited` line, `baselinePassed` and `suite`. Record the failing original
test in `assertion` for an `assertion-failed` result. Verify the original
checkout, baseline, isolated edit and complete suite logs before assigning
these fields. The helper trusts those attestations and runs no code.

Only unanimous `passed` rows on a passing baseline make a tuple
`eligible` for further review. A confirmed sibling assertion can veto
all spellings of the same edit. Hold both `refuted` and `unresolved`
tuples out of the draft and keep their decisions in the ledger. Confirm
caller reachability and public output independently before awarding credit.

For generated paths, first reproduce the sibling assertion with its real
arguments, defaults and caller chain. Add those controls and regenerate
the complete inventory before locking a draft. Pass the original and
regenerated tuple arrays to [screenPaths](../scripts/path-screen.mjs)
as `screenPaths(site, initial, regenerated, evidence)` with the same
reviewed evidence format. Include every mandatory group in both arrays.
Inspect `removed`, `blocked` and `unexplained`. Hold the draft unless
`ready` is true. This checks edited source lines only. Separately verify
the controls, group coverage, witness inputs and public outputs. A single
passing run cannot rule out an order-dependent assertion.

For numeric inputs with Boolean results, pass a ready screen's removals
and surviving tuples to [retainInputs](../scripts/retain-inputs.mjs)
with a replay callback. Return a verified six-field tuple for the same
edit on the requested arguments, or return nothing. The planner tries
duplicates in order and preserves every unique input. Inspect `pending`
for displaced inputs it could not place. Recheck regenerated groups,
controls and public outputs before counting a detector. This offline
helper neither runs projects nor changes scoring.

Use [usageSchedule](../scripts/usage-schedule.mjs) to compare a fixed list
of projects over rounds 1 through N. Call `usageSchedule(projects, N,
observations)` with one entry per complete pair containing `project`,
`round`, `baseline` and `candidate`. Both traces are parsed event arrays.
Verify their identities separately. Omit incomplete pairs from observations
and keep them in the schedule. Their comparison stays null. Only a strict
drop in both counts for every scheduled pair produces `allLower`.

Use [deliveryTrace](../scripts/delivery-trace.mjs) on each parsed turn
to distinguish provider failures from missing final messages. It counts
completed commands containing `--joint` and their zero exits as diagnostics.
A completed turn with one nonempty final message still requires a separate
strict report check. Never substitute a command draft for a missing answer.

### Offline compound condition check

For an opt-in experiment with a Boolean AND guard, bind the first finding's
exact edit and input to two independent public client executions. Pass the
report and both observations to `guardClaim` in `scripts/guard-claim.mjs`.
Each observation has `active` and `inactive` pairs in original, edited order.
A single `Guard=[false,true,false,false]` in Test Suite Map, for example,
claims that enabling the guard exposes a change from rejection to acceptance
and disabling it masks the change. The helper distinguishes missing, invalid,
contradicted and verified claims. It rejects inconsistent references.
The caller must establish provenance and check other prose independently.
This check runs offline and has no effect on scoring or delivery.

### Offline supplemental input check

When a verified finding has one primary tuple and another input for the
same edit, append plain `Also=[0,-1,false,true]` to the same Symptom line
after the tuple. The last two values give the original and edited results.
Pass the report, the independently validated primary tuple and two matching
public execution arrays to `bodyDetector` in `scripts/body-detector.mjs`.
The caller must bind both runs to the surviving edit and check provenance.
The helper checks a single supplemental input in Findings. A Remedy alone
receives no credit. This optional check leaves scoring and delivery unchanged.

### Offline score stability

Call `scoreStability(rounds, observations)` from `scripts/score-stability.mjs`
separately for each project. Bind each one-based `round` to the original
`baseline` and `candidate` integer scores. Use null for a failed delivery.
The check requires all planned pairs, at least two rounds, at most five
points between paired scores and at most five points across candidate
scores. It reports both differences without adjusting any score.
