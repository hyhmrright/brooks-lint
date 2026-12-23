<p align="center"><img src="assets/logo.svg" alt="brooks-lint" width="72"></p>

# brooks-lint

[English](README.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · **日本語** · [한국어](README.ko.md) · [Español](README.es.md)

![Source version](https://img.shields.io/badge/version-3.0.0-blue.svg)
![MIT](https://img.shields.io/badge/license-MIT-green.svg)

Git diff をレビューする開発者向けに、brooks-lint はコーディングエージェントが不具合の可能性、再現手順、修正案を示せるようにします。

**シンボリックリンクがない場合、Codex のインストール確認は失敗すべきでしょうか？**

| 実測した `doctor` の終了コード | 修正前 · `ed7d19cc` | 修正後 · `7a330946` |
|---|---:|---:|
| リンクのないプラグインキャッシュ | 失敗 (1) | **成功 (0)** |
| リンクのないソースツリー | 失敗 (1) | 失敗 (1) |

[![Codex によるシンボリックリンクの修正レビューと、キャッシュとソースの終了コードの比較](assets/brooks-review-demo-26s.gif)](https://hyhmrright.github.io/brooks-lint/demo.html)

[高画質 MP4 · 26.2 秒](https://hyhmrright.github.io/brooks-lint/demo.html) · `$brooks-review` の実行映像（中国語）。Codex CLI の実行時間は 48.90 秒です。待ち時間は編集で短縮しています。

[レビュー例を再現](docs/review-cases.md) · [技術的負債の優先順位](docs/review-cases.md#debt) · [ツール別の導入手順](docs/getting-started.md#install-by-tool)

> **Codex の再検証で対象の判定が 22/22 件正解**
>
> 対象の問題 11 件をすべて検出し、対照 11 件で対象の誤検出はゼロ。同じ 12 件でキャッシュ外の入力と出力の合計トークン数が fe73951 比で 19.6% 減少。 [スキル別の結果](https://github.com/hyhmrright/brooks-lint/blob/v3.0.0/docs/results-v3.md)
>
> 各ケースの実行は 1 回で、前の版も全 22 件正解でした。類似ケースを含むため、他のリポジトリの精度は推定できません。

公開済みバージョン：[npm](https://www.npmjs.com/package/brooks-lint) · [GitHub Releases](https://github.com/hyhmrright/brooks-lint/releases)

[2.x から 3.0 への移行](docs/migration-v3.md) · [1.9.1 から 2.0.0 への移行](docs/migration-v2.md)

コードレビュー、アーキテクチャ、技術的負債、テスト品質、ヘルスダッシュボードの五つのワークフロー。十四冊のソフトウェア工学の古典に基づきます。 6 番目のスキルは、明示したコードの契約を Lean 4 で検証します。

brooks-lint は Agent Skills、共通ガイド、小さな決定的レポートツールの集合です。診断するのは利用者のコーディングエージェントです。静的解析器ではなく、すべての欠陥を発見する保証もありません。

## Codex で始める

Codex インストーラーは、既存の指示がない場合にレビュー用の `~/.codex/AGENTS.md` を作成します。`--project` では現在のディレクトリを確認します。`--skills-only` でこの手順を省略できます。

```bash
# Source checkout: Git + Bash
git clone https://github.com/hyhmrright/brooks-lint.git
cd brooks-lint
bash scripts/install.sh codex
```

```text
$brooks-review Review the current diff and identify supported maintainability risks.
$brooks-health Assess this repository; distinguish missing evidence from clean dimensions.
```

現在のソースを Codex のグローバルなスキルディレクトリにインストールします。認識されなければ新しいセッションを開始してください。プロジェクトへのインストールは対象プロジェクトからスクリプトの絶対パスを使い `codex --project` を指定します。`_shared` は各スキルと同じ階層に置きます。[Codex ガイド](docs/codex-setup.md)。

Node.js 20+ で公開済みの最新版をインストール：`npx brooks-lint@latest install codex`。詳しくは[入門ガイド](docs/getting-started.md)を参照してください。

npm 3.0.0 と `main` はどちらも `brooks-verify` を含みます。 Verify には Python 3、PATH 上の信頼できる Lean 4 実行ファイル、書き込み可能な一時ディレクトリが必要です。

## 目的に合う最小のワークフローを選ぶ

| スキル | 用途 | ファイル変更 |
|---|---|---|
| `$brooks-review` | 差分や指定コードの契約、根拠のあるリスク、振る舞いを区別する例。 | なし |
| `$brooks-audit` | モジュール依存、責任の所在、境界。オンボーディング用ガイドもあります。 | なし |
| `$brooks-debt` | 保守上の負債の分類、優先順位、返済計画。 | なし |
| `$brooks-test` | 既存テストのアサーションが検出できる失敗と見逃す失敗。 | なし |
| `$brooks-health` | 四つの観点を簡潔に評価し、証拠の範囲を明示したダッシュボード。 | なし |
| [`$brooks-verify`](docs/lean-review.md) | 対応するソースファイルを独立した契約と照合し、Lean 4 で再検証できる証明、検証済みの反例、または検証できなかった理由を示します。 | なし |

新規プロジェクトでは、複数ファイルの更新に Verify を任意で使えます。バージョンと起動方法を固定したツールの CI で合格を必須にする場合は、ソースに対応する Lean 証明を検証し、実際の CLI で終了コード、対象ファイルの変更順序、処理後のバイト列を確認してください。[実験結果と再現コマンド](docs/research/001-evidence.md)。

Codex は `$brooks-review` を使用します。自然言語による起動はホストとモデルに依存します。Health は四つの完全な監査の代替ではありません。

## レポートの読み方

確定した指摘は **症状 → 出典 → 影響 → 対処** で説明します。書籍の引用は考え方を示すもので、診断や章番号の正しさを証明しません。保護されている振る舞いや未確定の要件には架空の減点を付けず、予測と実行済みの検証を区別します。

スコアは確定した指摘の集計であり、**正しさの確率ではありません**。Health は一つの台帳でコード品質・アーキテクチャ・負債・テストを扱います。許可された環境では Node ツールで計算・確定します。重要な証拠が不足する必須観点は **unassessed** とし、数値の総合点を出しません。差分のない PR 観点だけが **skipped** となり、重みを再配分します。問題なしと不明は別です。

交付ツールは渡されたバイト列が確定済みレポートと証跡に一致するかを確認します。診断の正しさ、後の UI 描画、通信は検証しません。ツールを実行できなければ制限を明示し、証跡を捏造しません。[台帳とツール](skills/brooks-health/score-ledger.md)。

[† Sweep は 3.0 で廃止されました](docs/getting-started.md#sweep)

## リスク分類

| 製品コード | テスト |
|---|---|
| R1 — 認知負荷 | T1 — 不明瞭なテスト |
| R2 — 変更の波及 | T2 — 壊れやすいテスト |
| R3 — 知識の重複 | T3 — テストの重複 |
| R4 — 偶発的複雑性 | T4 — Mock の乱用 |
| R5 — 依存の乱れ | T5 — カバレッジの錯覚 |
| R6 — ドメインモデルの歪み | T6 — アーキテクチャの不一致 |

## 十四冊の書籍

| Book | Author |
|---|---|
| *The Mythical Man-Month* | Frederick P. Brooks Jr. |
| *Code Complete* | Steve McConnell |
| *Refactoring* | Martin Fowler |
| *Clean Architecture* | Robert C. Martin |
| *Clean Code* | Robert C. Martin |
| *The Pragmatic Programmer* | Andrew Hunt & David Thomas |
| *Domain-Driven Design* | Eric Evans |
| *A Philosophy of Software Design* | John Ousterhout |
| *Software Engineering at Google* | Titus Winters, Tom Manshreck & Hyrum Wright |
| *The Art of Unit Testing* | Roy Osherove |
| *How Google Tests Software* | James Whittaker, Jason Arbon & Jeff Carollo |
| *Working Effectively with Legacy Code* | Michael Feathers |
| *xUnit Test Patterns* | Gerard Meszaros |
| *Design Patterns* | Erich Gamma, Richard Helm, Ralph Johnson & John Vlissides |

[出典対応表](skills/_shared/source-coverage.md)には概念、トレードオフ、誤検出を防ぐ条件があります。この分類は本プロジェクトの統合であり、著者たちの共同の公式分類ではありません。

<a id="benchmark"></a>

## Benchmark：6つのスキルで何が変わるか

まず必要な作業を1つ選んでください。具体例を伴うレビュー、依存関係の診断、技術的負債の返済計画、テストの盲点、範囲を限定した健康診断です。**評価対象の6スキル**の結果を、同等・悪化も含めて示します。用途と実測した改善は別の主張です。

| 実験 | スキルと証拠 | 基準 → スキル | 観測した変化 |
|---|---|---:|---|
| E1 | [review](docs/benchmark-evidence.md#review) | 6/6 → 6/6 | 合格数の増加なし |
| E1 | [audit](docs/benchmark-evidence.md#audit) | 6/6 → 6/6 | 合格数の増加なし |
| E1 | [test](docs/benchmark-evidence.md#test-the-difference-and-the-correction) | 5/6 → 6/6 | **合格回答が1件増加**；BV5-23 |
| E2 | [debt](docs/benchmark-evidence.md#debt--older-case-only-baseline) | 11/15 → 12/15 | **完全に裏付けられた回答が1件増加**；古い基準 |
| E3 | [health](docs/benchmark-evidence.md#health--adverse-result-remains-visible) | 15/18 → 10/18 | **合格回答が5件減少**；過剰な評価保留 |
| E3 | [sweep †](docs/benchmark-evidence.md#sweep--advantage-limited-to-one-family) | 15/18 → 18/18 | **合格回答が3件増加**；1つのケース群の反復 |

**比較は同じ実験内で行い、行をまたいで順位付けしないでください。** E1：汎用チェックリストと絞り込んだ指示を比較。各スキル6ケース、各群1回答です。E2：古いケースのみの基準と指示を比較。debt の5ケースを3回反復し、完全に裏付けられた回答を数えます。E1 の主要行動基準とは異なります。E3：汎用チェックリストと完全な指示を比較した health/sweep の72回答で、各スキル・各群18回答です。sweep の利点は優先順位ルーティングの1群に限定されます。health の後続修正はオフライン検証済みですが、**修正後の効果比較は未完了**です。総合正解率や6スキルの順位に統合できません。

**E1** — CLI 選択モデルは `gpt-6.1-terra / low`。18 ケース × 2 群、計 **36 回答**で、各ケース・各群につき1回答です。E1 の行はオフライン再判定後の主要行動基準の合格数です。診断、契約範囲、識別用の例、修正案、検証の誠実性の5軸をすべて満たし、期待される問題の見落としや確認済みの虚偽主張がないことを要求します。

**具体例 — BV5-23：**契約は数字文字列に対する整数の返却を要求します。スキル回答は309桁の入力が `Infinity` となり、既存の2つのテストがそれを検出しない点を示しました。チェックリスト回答の不合格理由は要求された変異比較の欠落であり、この追加発見を事後的に必須の検出項目にしたためではありません。

**判定の修正 — BV5-24：**当初不合格としたチェックリスト回答を、同等の振る舞いを示すアサーション失敗例として受け入れました。元の判定と修正を保存しています。再利用された開発用ケースの1組での優位は、一般的な優越性ではありません。

### 自分のコードで試す最初のタスク

以下は開始用のプロンプトと意図する成果物であり、追加のベンチマーク勝利ではありません。対象範囲を指定し、対応する前に証拠を確認してください。

| スキル | 最初に試すタスク |
|---|---|
| `$brooks-review` | この diff を契約に照らしてレビューし、欠陥と保護すべき動作を区別する最小入力を示す。 |
| `$brooks-audit` | モジュール境界をまたぐ依存を追跡し、違反した規則とその所有者を示す。 |
| `$brooks-debt` | 変更への影響で保守上の問題に優先順位を付け、最小の返済手順を提案する。 |
| `$brooks-test` | 現行テストが通してしまう誤実装と、それを区別するアサーションを示す。 |
| `$brooks-health` | 1つの所見台帳でこの範囲を評価し、根拠のある問題、所見なし、未知を区別する。 |

関連する開発用自作ケースと非独立の採点を使用しています。反復回答は独立したプロジェクトではありません。静的に渡した指示は、ネイティブなスキル発見、全モデル、ソースツリー全体を検証しません。

| 証拠 | 検証対象 |
|---|---|
| 製品回帰テスト | インストール、計算、正確な出力、停止上限のフィクスチャ |
| 30報告のパーサーベンチマーク | 重大度・リスク抽出とSARIF。診断の真偽ではない |
| モデル比較 | 指定タスク、モデル、指示版、採点基準 |

[凍結計画](https://github.com/hyhmrright/brooks-lint/blob/17bd333/docs/research/focused-skill-recovery/results/2026-11-16-live/plan.json) · [生の回答と記録](https://github.com/hyhmrright/brooks-lint/tree/17bd333/docs/research/focused-skill-recovery/results/2026-11-16-live) · [引用付き判定と修正](https://github.com/hyhmrright/brooks-lint/blob/17bd333/docs/research/focused-skill-recovery/results/2026-11-16-live/adjudication/README.md) · [全6スキルの証拠と限界](docs/benchmark-evidence.md)

<a id="installation"></a>

## インストールと互換性

現在のメンテナー検証は **Codex** が対象です。他の統合は残していますが、以前のホスト検証は過去の記録です。配置テストはホスト全体の動作保証ではありません。ホストのバージョンと再現手順を添えた報告を歓迎します。13 の名前付き対象と汎用 `agents` に対応します。

`<platform> = opencode · cursor · windsurf · antigravity · pi · kiro · copilot · droid · dsh · gemini · codex · claude · bob · agents`

[Codex](docs/codex-setup.md) · [OpenCode](docs/opencode-setup.md) · [Cursor](docs/cursor-setup.md) · [Windsurf](docs/windsurf-setup.md) · [Antigravity](docs/antigravity-setup.md) · [pi](docs/pi-setup.md) · [GitHub Copilot](docs/copilot-setup.md) · [Kiro](docs/kiro-setup.md) · [Factory Droid](docs/factory-droid-setup.md) · [DeepSeek Harness](docs/dsh-setup.md) · [IBM Bob](docs/bob-setup.md)

既存の Claude Code コマンドは残していますが、現在のメンテナー検証対象ではありません。

```text
/plugin marketplace add hyhmrright/brooks-lint
/plugin install brooks-lint@brooks-lint-marketplace
```

## 設定

```yaml
version: 1
strictness: balanced
ignore:
  - "**/vendor/**"
# Optional: deliberately omit a risk from this review.
# disable:
#   - T5
```

[設定例](.brooks-lint.example.yaml)から始めてください。厳格度、重大度、除外、`focus`/`disable`、独自 `Cx` リスク、限定的な抑制を設定できます。T5 を無効にするとその診断を省略します。T5 はカバレッジの百分率だけではありません。[共通契約](skills/_shared/common.md)。

## CI は別の実行経路

GitHub Action は Codex ログインではなく **Anthropic 互換 API** を使います。収集した diff の review のみで、対話型のファイル操作や修正はありません。この過去の提供者経路は現在のライブ検証対象外です。対応するタグの公開後に以下の例を使用してください。

```yaml
- uses: hyhmrright/brooks-lint/.github/actions/brooks-lint@v3.0.0
  with:
    mode: review
    anthropic-api-key: ${{ secrets.ANTHROPIC_API_KEY }}
```

[実行契約](docs/runner-contracts.md)と[完全なテンプレート](docs/github-action-example.yml)を参照してください。ベース設定、fork 制限、不正なレポート、権限を説明しています。料金は提供者・モデル・入力によって異なります。

## 開発と貢献

オフライン検証：

```bash
npm run validate
npm test
npm run evals
npm run benchmark
npm run evals:codex:validate
```

ライブ Codex 評価はモデルと予算を指定した明示的な実行です。通常のオフライン検証に過去の Anthropic 評価を含めないでください。[貢献ガイド](CONTRIBUTING.md)、[変更履歴](CHANGELOG.md)、[過去の例](docs/gallery.md)。DSH 統合 [#44](https://github.com/hyhmrright/brooks-lint/pull/44) の [@Sad-happy](https://github.com/Sad-happy) をはじめ、貢献者に感謝します。

MIT — [LICENSE](LICENSE)。

[![Star History](assets/star-history.svg)](https://github.com/hyhmrright/brooks-lint/stargazers)
