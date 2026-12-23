# 用 Codex 做 AI 代码审查和技术债排序

[返回 brooks-lint 仓库](https://github.com/hyhmrright/brooks-lint) · [English](review-cases.md) · [按工具安装](getting-started.md#install-by-tool)

两个案例来自[同一次真实修复](https://github.com/hyhmrright/brooks-lint/commit/7a330946d003c13d0b9a3a1cde46f68a4dfcbfe5)。下面的结果来自临时目录里的命令行实测。引用框里的提示词供你在 Codex 中试用，模型回答可能不同。

## 代码审查时，缺少符号链接就该报错吗？

源码目录需要 `.agents/skills` 下的符号链接。Codex 缓存可能已经有插件清单和全部六个技能，却没有这些链接。旧版安装检查对两者执行同一条规则，导致用户误以为要修复插件。

在完整克隆的仓库中，把下面的请求交给 Codex。

> $brooks-review 按安装约定审查`git diff ed7d19cc 7a330946 -- scripts/doctor.mjs scripts/doctor.test.mjs`。旧版在哪种输入下误报？给出一个对照，能发现修复是否放宽了不该放宽的检查。不要修改文件。

修复后，程序在识别出的缓存目录里检查插件清单和必需文件。如果一律跳过链接检查，源码目录的缺失链接也会漏掉。[回归测试](https://github.com/hyhmrright/brooks-lint/blob/7a330946/scripts/doctor.test.mjs#L26)覆盖了这两种情况。

### 不调用模型也能复现

准备 Git、tar、Node.js 20+ 和 Python 3.11+，Lean 可选。每段命令都在完整克隆的仓库根目录用新的 Bash 会话执行。临时副本故意不带符号链接。只改变 `CODEX_HOME`，就能让同一批文件落在程序识别的缓存范围之外。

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

| 输入 | 修复前 · ed7d19cc | 修复后 · 7a330946 |
|---|---|---|
| 插件缓存 | 退出码 1，缺少链接 | 退出码 0，`OK Codex plugin` |
| 源码目录对照 | 退出码 1，缺少链接 | 退出码 1，缺少链接 |

<a id="debt"></a>

## 技术债排期时，哪个文件清单值得先补测试？

> $brooks-debt 在 7a330946 版本对照 scripts/modes.mjs、scripts/doctor.mjs 和 Health 评分说明。如果移动指南或评分脚本，哪些路径需要同步更新？选一项优先做的防护，并解释什么可以延后。

指南名称已从 `MODES` 读取。评分脚本的路径则分别写在[安装检查清单](https://github.com/hyhmrright/brooks-lint/blob/7a330946/scripts/doctor.mjs#L65)和 [Health 操作说明](https://github.com/hyhmrright/brooks-lint/blob/7a330946/skills/brooks-health/score-ledger.md#L58)里。将来改名时如果只改一处，用户就可能拿到无法执行的命令。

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

完整副本通过检查。只移走评分脚本后，退出码变为 1，报错指向缺失的文件。建议保留这项检查，并在下次改名前补一条测试，确认指南中的命令能在安装副本里找到对应脚本。目前没有发现路径不一致，也没有反复出错的证据，可以暂缓引入新的集中清单。
