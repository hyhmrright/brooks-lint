<p align="center"><img src="assets/logo.svg" alt="brooks-lint" width="72"></p>

# brooks-lint

[English](README.md) · [简体中文](README.zh-CN.md) · **繁體中文** · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md)

![Source version](https://img.shields.io/badge/version-3.0.0-blue.svg)
![MIT](https://img.shields.io/badge/license-MIT-green.svg)

開發者用編碼代理審查 Git diff 時，brooks-lint 引導代理指出哪些行為可能出錯，提供重現步驟與修正建議。

**缺少符號連結，Codex 安裝檢查就該失敗嗎？**

| 實測 `doctor` 結束碼 | 修正前 · `ed7d19cc` | 修正後 · `7a330946` |
|---|---:|---:|
| 外掛快取缺少連結 | 失敗 (1) | **通過 (0)** |
| 原始碼目錄缺少連結 | 失敗 (1) | 失敗 (1) |

[![Codex 審查符號連結修正，CLI 重現外掛快取與原始碼目錄的結束碼差異](assets/brooks-review-demo-26s.gif)](https://hyhmrright.github.io/brooks-lint/demo.html)

[高畫質 MP4 · 26.2 秒](https://hyhmrright.github.io/brooks-lint/demo.html) · `$brooks-review` 中文實錄。Codex CLI 實際執行 48.90 秒，等待過程已剪輯。

[重現程式碼審查案例](docs/review-cases.md) · [技術債排序](docs/review-cases.md#debt) · [依工具安裝](docs/getting-started.md#install-by-tool)

> **Codex 定向複測，22/22 項目標判斷正確**
>
> 找出全部 11 個目標問題，11 個對照案例均無目標誤報。12 個配對案例的未快取輸入與輸出 token 合計比 fe73951 減少 19.6%。 [查看各技能數據](https://github.com/hyhmrright/brooks-lint/blob/v3.0.0/docs/results-v3.md)
>
> 每例只執行一次，前一版也答對這 22 項。樣本包含相關變體，無法推估其他專案的準確率。

已發布版本：[npm](https://www.npmjs.com/package/brooks-lint) · [GitHub Releases](https://github.com/hyhmrright/brooks-lint/releases)

[從 2.x 升級至 3.0](docs/migration-v3.md) · [從 1.9.1 遷移至 2.0.0](docs/migration-v2.md)

五個工作流程，覆蓋程式碼審查、架構、技術債、測試品質、健康看板，以十四本經典軟體工程書籍為基礎。 第六個技能使用 Lean 4 驗證明確寫出的程式碼契約。

brooks-lint 由 Agent Skills、共享指導和小型確定性報告工具組成。診斷由你的編碼代理執行；專案提供工作流程、風險分類和報告約定。它不是靜態分析器，也不保證模型能發現所有缺陷。

## 從 Codex 開始

Codex 安裝程式預設會在沒有既有指令的 `~/.codex` 下建立 `AGENTS.md`，用於選擇審查技能。使用 `--project` 時會檢查目前目錄。加上 `--skills-only` 可略過此步驟。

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

以上命令將目前原始碼安裝到 Codex 的全域技能目錄。如果沒有發現技能，請啟動新會話。專案級安裝應在目標專案中通過絕對路徑執行安裝指令稿，並使用 `codex --project`。保留 `_shared` 與技能目錄的同級關係。詳見 [Codex 指南](docs/codex-setup.md)。

使用 Node.js 20+ 安裝最新發布版本：`npx brooks-lint@latest install codex`。其他安裝目標見[入門指南](docs/getting-started.md)。

npm 3.0.0 和 `main` 均包含 `brooks-verify`。 Verify 需要 Python 3、PATH 中可信任的 Lean 4 執行檔和可寫入的暫存目錄。

## 選擇符合任務範圍的技能

| 技能 | 適用任務 | 是否修改檔案？ |
|---|---|---|
| `$brooks-review` | 審查 diff 或指定程式碼：契約、證據支援的風險及區分性見證。 | 否 |
| `$brooks-audit` | 模組依賴、職責歸屬和邊界完整性；另有團隊入門指南。 | 否 |
| `$brooks-debt` | 識別維護債務、排序並制定償還計畫。 | 否 |
| `$brooks-test` | 審查現有測試：斷言能偵測和遺漏哪些失敗。 | 否 |
| `$brooks-health` | 四個維度的簡要評估和有證據範圍限制的看板。 | 否 |
| [`$brooks-verify`](docs/lean-review.md) | 使用 Lean 4 核對支援的原始檔與獨立契約，提供可重驗的證明、經驗證的反例，或無法驗證的原因。 | 否 |

新專案可選用 Verify 檢查多檔案更新。對固定版本和呼叫方式啟用 CI 門檻時，須重新驗證綁定原始碼的 Lean 證明，並執行實際 CLI，核對結束碼、目標檔案的修改順序與最終位元組。[實驗結果與重現指令](docs/research/001-evidence.md)。

Codex 使用 `$brooks-review`；其他宿主使用自己的呼叫方式。自然語言觸發取決於宿主和模型。Health 是摘要，不是四次窮盡式審計。

## 如何理解報告

保留的問題應遵循 **現象 → 來源 → 後果 → 修復**：可觀察證據、相關工程原則、影響和適當範圍內的建議。書籍引用解釋框架，不是診斷正確或章節對應準確的證明。受保護行為與未決義務應如實說明，不憑空扣分；預測結果必須與實際執行的檢查區分。

分數是依設定彙總已保留問題的結果，**不是程式碼正確的機率**。Health 從同一份清單計算程式碼品質、架構、技術債和測試品質。允許執行工具時，隨附 Node 工具產生分數並定稿。必要維度缺少決定性證據時標為 **unassessed**，不輸出數值綜合分。僅無 diff 的 PR 維度可以 **skipped** 並重新分配權重。已評估且未發現問題不等於未知。

交付工具檢查提供的輸出位元組是否與定稿和憑據一致，不驗證診斷正確性、後續介面渲染或傳輸。無法執行工具時必須說明驗證限制，不得虛構憑據。詳見[評分清單與工具約定](skills/brooks-health/score-ledger.md)。

[† Sweep 已在 3.0 退役](docs/getting-started.md#sweep)

## 風險分類

| 正式環境程式碼 | 測試 |
|---|---|
| R1 — 認知過載 | T1 — 測試晦澀 |
| R2 — 變更傳播 | T2 — 測試脆弱 |
| R3 — 知識重複 | T3 — 測試重複 |
| R4 — 意外複雜性 | T4 — Mock 濫用 |
| R5 — 依賴失序 | T5 — 覆蓋幻覺 |
| R6 — 領域模型失真 | T6 — 架構失配 |

## 十四本書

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

[來源映射](skills/_shared/source-coverage.md)記錄概念、權衡和誤報保護。這套風險分類是專案對書中思想的綜合，不是這些作者共同制定的官方分類。

<a id="benchmark"></a>

## Benchmark：六個技能，分別帶來什麼

從一件你本來就要做的事開始：帶反例的程式碼審查、依賴診斷、債務償還計畫、測試缺口分析、有範圍的健康報告。下表直接展示**參評的六個技能**，包括持平和退步。工作流程的用途與實測提升分開說明。

| 實驗 | 技能與證據 | 基線 → 技能 | 觀察到的變化 |
|---|---|---:|---|
| E1 | [review](docs/benchmark-evidence.md#review) | 6/6 → 6/6 | 通過數未增加 |
| E1 | [audit](docs/benchmark-evidence.md#audit) | 6/6 → 6/6 | 通過數未增加 |
| E1 | [test](docs/benchmark-evidence.md#test-the-difference-and-the-correction) | 5/6 → 6/6 | **多 1 份通過回答**；BV5-23 |
| E2 | [debt](docs/benchmark-evidence.md#debt--older-case-only-baseline) | 11/15 → 12/15 | **多 1 份完整且有支持的回答**；舊基線 |
| E3 | [health](docs/benchmark-evidence.md#health--adverse-result-remains-visible) | 15/18 → 10/18 | **少 5 份通過回答**；過度棄評 |
| E3 | [sweep †](docs/benchmark-evidence.md#sweep--advantage-limited-to-one-family) | 15/18 → 18/18 | **多 3 份通過回答**；同一案例族的重複 |

**只在同一實驗內比較，不跨行排名。** E1：通用清單對照精簡技能指導，每技能六案例、每組各一次。E2：舊的僅案例基線對照技能指導，五個 debt 案例各重複三次；統計完整且有支持的回答，不是 E1 的主要行為通過數。E3：通用清單對照完整技能指導，來自 72 份 health/sweep 回答的實驗，每技能每組 18 份。sweep 的優勢僅來自一個優先級路由案例族。health 後續修復有離線覆蓋，但**尚無完成的修復後效果驗證**。這些數字不能合成總體正確率或六技能排行榜。

**E1** — CLI 選擇 `gpt-6.1-terra / low`；18 個案例 × 兩組，共 **36 份回答**，每案例每組一次。E1 各行統計離線複核後的主要行為通過數：診斷、契約範圍、區分性見證、修復、驗證誠實性五個維度全部通過，且沒有遺漏預期問題或已確認的虛假聲明。

**實際差異 — BV5-23：**契約要求數字字串回傳整數。技能回答指出 309 位數字會變成 `Infinity`，並展示兩條既有測試遺漏的保護缺口。清單回答未滿足要求的變異對照維度；沒有事後將遺漏這項新發現計為預期問題漏報。

**公開修正 — BV5-24：**最初否定了清單回答，之後接受其行為等價的斷言失敗見證。原判定與修訂均保留。重用開發案例中的一個配對優勢，不代表普遍優越。

### 從你的程式碼裡選一個任務試試

以下是可直接使用的提示和預期交付，不是額外的 benchmark 勝績。指定具體範圍，採取行動前檢查證據。

| 技能 | 值得先嘗試的任務 |
|---|---|
| `$brooks-review` | 按契約審查這份 diff，給出能區分缺陷與受保護行為的最小輸入。 |
| `$brooks-audit` | 沿模組邊界追蹤這條依賴，指出被違反的規則及其歸屬。 |
| `$brooks-debt` | 按變更影響排列這些維護問題，給出最小償還步驟。 |
| `$brooks-test` | 展示一種現有測試會放過的錯誤實作，以及能區分它的斷言。 |
| `$brooks-health` | 用一份發現清單評估這個範圍，區分有依據的問題、無發現維度和未知項。 |

研究使用相關的開發自編案例與非獨立評分；重複回答不是獨立專案。靜態提供指引不驗證原生技能探索、所有模型或整個專案的原始碼。

| 證據 | 驗證什麼 |
|---|---|
| 產品回歸 | 安裝、計分、精確交付及有界停止樣例 |
| 30 份報告的解析基準 | 嚴重度、風險代碼和 SARIF，不判斷診斷真實與否 |
| 模型對照 | 特定任務、模型、指引版本與評分標準 |

[凍結方案](https://github.com/hyhmrright/brooks-lint/blob/17bd333/docs/research/focused-skill-recovery/results/2026-11-16-live/plan.json) · [原始回答與紀錄](https://github.com/hyhmrright/brooks-lint/tree/17bd333/docs/research/focused-skill-recovery/results/2026-11-16-live) · [附引文判定與修訂](https://github.com/hyhmrright/brooks-lint/blob/17bd333/docs/research/focused-skill-recovery/results/2026-11-16-live/adjudication/README.md) · [全部六技能的證據與限制](docs/benchmark-evidence.md)

<a id="installation"></a>

## 安裝與相容性

維護者目前驗證 **Codex**。其他整合繼續保留，但以往的宿主驗證屬於歷史記錄；安裝目錄測試不代表完整執行相容性。歡迎附帶宿主版本和重現步驟的社群報告。安裝器支援 13 個具名目標和通用 `agents` 目錄。

`<platform> = opencode · cursor · windsurf · antigravity · pi · kiro · copilot · droid · dsh · gemini · codex · claude · bob · agents`

[Codex](docs/codex-setup.md) · [OpenCode](docs/opencode-setup.md) · [Cursor](docs/cursor-setup.md) · [Windsurf](docs/windsurf-setup.md) · [Antigravity](docs/antigravity-setup.md) · [pi](docs/pi-setup.md) · [GitHub Copilot](docs/copilot-setup.md) · [Kiro](docs/kiro-setup.md) · [Factory Droid](docs/factory-droid-setup.md) · [DeepSeek Harness](docs/dsh-setup.md) · [IBM Bob](docs/bob-setup.md)

保留的 Claude Code 市集命令如下；此路徑目前未經維護者持續驗證：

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

從 [`.brooks-lint.example.yaml`](.brooks-lint.example.yaml) 開始。共享約定定義嚴格度、嚴重度覆蓋、忽略路徑、`focus`/`disable`、自訂 `Cx` 風險和範圍化抑制。停用 T5 会主動省略其診斷；T5 不只是覆蓋率百分比檢查。詳見[設定與報告約定](skills/_shared/common.md)。

## CI 是另一條執行路徑

現有 GitHub Action 使用 **Anthropic 相容 API**，不使用 Codex 登錄額度。它只審查收集的 diff，沒有互動式儲存庫工具或修復能力；該歷史提供者路徑不屬於目前維護者的即時驗證範圍。請在對應標籤發布後使用下方範例。

```yaml
- uses: hyhmrright/brooks-lint/.github/actions/brooks-lint@v3.0.0
  with:
    mode: review
    anthropic-api-key: ${{ secrets.ANTHROPIC_API_KEY }}
```

[執行器約定](docs/runner-contracts.md)與[完整工作流程模板](docs/github-action-example.yml)說明基礎分支設定、fork 限制、無效報告及權限。費用取決於提供者、模型和輸入，不承諾固定單次價格。

## 開發與貢獻

離線驗證命令：

```bash
npm run validate
npm test
npm run evals
npm run benchmark
npm run evals:codex:validate
```

即時 Codex 評測必須明確選擇模型和預算；日常離線檢查不要執行歷史 Anthropic 評測。參見[貢獻指南](CONTRIBUTING.md)、[變更記錄](CHANGELOG.md)及[歷史示例](docs/gallery.md)。感謝貢獻者，包括在 [#44](https://github.com/hyhmrright/brooks-lint/pull/44) 提供原生 DSH 整合的 [@Sad-happy](https://github.com/Sad-happy)。

MIT — [授權條款](LICENSE)。

[![Star History](assets/star-history.svg)](https://github.com/hyhmrright/brooks-lint/stargazers)
