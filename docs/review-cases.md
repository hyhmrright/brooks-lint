# AI code review and technical debt in a Codex plugin

[brooks-lint on GitHub](https://github.com/hyhmrright/brooks-lint) · [简体中文](review-cases.zh-CN.md) · [Install](getting-started.md#install-by-tool)

These two examples use [a real fix](https://github.com/hyhmrright/brooks-lint/commit/7a330946d003c13d0b9a3a1cde46f68a4dfcbfe5). The observations come from running the CLI on temporary files. The prompts are for trying the skills in Codex. Model responses can vary.

## Code review — when should a missing link fail?

A source checkout needs links under `.agents/skills`. A Codex cache can contain the plugin manifest and all six skills without those links. The old doctor applied the checkout rule to both, sending users to repair a working copy of the plugin.

In a full clone, try this in Codex.

> $brooks-review Review `git diff ed7d19cc 7a330946 -- scripts/doctor.mjs scripts/doctor.test.mjs` against the installation contract. Which input used to fail incorrectly? Give a control that would catch an overly broad fix. Leave files unchanged.

The fix checks the plugin manifest and required files in the recognized cache layout. Skipping every link check would hide broken source checkouts. The [regression test](https://github.com/hyhmrright/brooks-lint/blob/7a330946/scripts/doctor.test.mjs#L26) checks both paths.

### Replay without an agent

Run each block separately in Bash from the root of a full clone with Git, tar, Node.js 20+ and Python 3.11+. Use a fresh shell for each block. Lean is optional. The archives deliberately omit the links. Changing only `CODEX_HOME` makes the same files fall outside the recognized cache.

```bash
(
set -eu -o pipefail
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
for rev in ed7d19cc 7a330946; do
  home="$tmp/$rev"
  cache="$home/plugins/cache/example-market/brooks-lint/3.0.0"
  mkdir -p "$cache"
  git archive "$rev" scripts .nvmrc package.json .codex-plugin skills \
    docs/research/logic-lens-009/lean-toolchain | tar -x -C "$cache"
  for mode in cache checkout; do
    root="$home"
    if [ "$mode" = checkout ]; then root="$home/other"; fi
    result=0
    CODEX_HOME="$root" node "$cache/scripts/doctor.mjs" > "$home/log" || result=$?
    echo "$rev $mode exit=$result"
    grep -m1 -E '^(FAIL|OK Codex plugin)' "$home/log"
  done
done
)
```

| Input | Before · ed7d19cc | After · 7a330946 |
|---|---|---|
| Plugin cache | Exit 1, missing link | Exit 0, `OK Codex plugin` |
| Checkout control | Exit 1, missing link | Exit 1, missing link |

<a id="debt"></a>

## Technical debt — which inventory needs a test?

> $brooks-debt At 7a330946 compare scripts/modes.mjs, scripts/doctor.mjs and the Health score ledger. If a guide or scoring script moves, which paths must change together? Prioritize one safeguard and explain what can wait.

Guide names already come from `MODES`. The scoring script path appears separately in the [doctor inventory](https://github.com/hyhmrright/brooks-lint/blob/7a330946/scripts/doctor.mjs#L65) and the [Health instructions](https://github.com/hyhmrright/brooks-lint/blob/7a330946/skills/brooks-health/score-ledger.md#L58). A rename in only one place could leave users with a command they cannot run.

```bash
(
set -eu -o pipefail
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
git archive 7a330946 scripts .nvmrc package.json .codex-plugin skills \
  docs/research/logic-lens-009/lean-toolchain | tar -x -C "$tmp"
cd "$tmp"
node scripts/doctor.mjs --plugin . > log
mv skills/brooks-health/scripts/score-dashboard.mjs saved
result=0
node scripts/doctor.mjs --plugin . > log || result=$?
grep 'FAIL Codex file skills/brooks-health/scripts/score-dashboard.mjs' log
test "$result" = 1
)
```

The intact copy passed. Moving only the scoring script produced exit 1 and named the missing file. Preserve that check. Before the next rename, add a test that the command in the guide resolves in an installed copy. A new registry can wait until there is evidence of repeated drift. This replay shows a dependency and an existing safeguard. It establishes no current mismatch.
