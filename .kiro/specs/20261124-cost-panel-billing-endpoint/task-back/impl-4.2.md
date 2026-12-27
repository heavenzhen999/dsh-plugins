---
STATUS: READY_FOR_REVIEW
TASK: 4.2
RC: 0
EVIDENCE: task-back/impl-4.2.log
---

## 变更摘要

- 唯一改动文件 `docs/limits/cost-panel.md`，两行就地改写：第 15 行（「## 依赖的非公开契约」表末行）与第 63 行（「通道与读数方案可任意组合（当前机制）」条目）。`git diff --numstat` = `2 2`，区段恰为 `@@ -15 +15 @@` 与 `@@ -63 +63 @@`；第 3 行版本号与其余 69 行零改动；未建提交、未 `git add`。
- 登记①（五套方案各自的计费端点来源，需求 1.1）在第 15 行「字面量」列；登记②（固定私有计费地址 + 自建中转不兼容，需求 5.1）与登记③（本地 AMR 档案缺失 → `error` + `no-endpoint`、零请求、按需求 4.1 不跨厂商回落）在同行「失效后果」列 ①②③；「上游变更时的安全降级」句同在 ① 并点名 `tests/behaviors/balance/balance.spec.ts` 的 404 用例。以上为第 1 轮已就位内容，本轮未再改。
- **整改第 1 轮**：`:63` 改为「计费端点与相对路径由读数方案决定（指向端点表）、凭据由通道决定；例外是 `open-design`（端点与凭据同取 AMR 档案 `apiUrl` / `controlKey`）」；`:15` ① 补不可达分支（`timeout` / `network-error`）；`:63` 注明缓存键「端点」分量 = 通道地址 `binding.baseUrl`。
- **整改第 2 轮（本轮，逐字照抄评审目标文本）**：把 `:63` 的「故把某套方案指到不实现该接口的通道上读不到数……不会读到别的通道的数」整段替换为评审给定文本（含「同域三套（`deepseek` / `opencode-go` / `openrouter`）……两种情况都不会读到别的通道的数」）；同条标题「组合错了只表现为读不出数」改为「组合错了只表现为读不出该通道的数」。除 `:63` 外零改动，未自行增删任何措辞。

## 证据明细

1. **改后 `:63` 全文（整改第 2 轮结果，供逐字对照）**：

   > `- **通道与读数方案可任意组合，组合错了只表现为读不出该通道的数（当前机制）**：\`kind\` 与 \`sourceProviderId\` 不再断言相等，实例可以「任意通道 × 五套方案」组合；写端点只校验两件事——\`kind\` 属于五套方案（否则 \`400 unknown-kind\`）、通道标识非空（空串或非字符串 → \`400 invalid-field\`），不校验两者同名或同族。读数时**计费端点与相对路径由读数方案决定**（五套方案各一条，见「依赖的非公开契约」的端点表）、**凭据由通道决定**；例外是 \`open-design\`——端点与凭据同取本地 AMR 档案的 \`profiles.prod.apiUrl\` / \`controlKey\`。故组合错了只表现为读不出该通道的数：同域三套（\`deepseek\` / \`opencode-go\` / \`openrouter\`）指到不实现该接口的通道上会失败（\`error\` / \`unauthorized\` 态、无数值）；固定源两家不随通道走，绑到自建中转上要么读到厂商自己那份账、要么该根拒绝这枚中转凭据而失败（见「依赖的非公开契约」的端点表 ②）。两种情况都不会读到别的通道的数；缓存键含通道、方案、端点、窗口四个分量（其中「端点」分量实为通道地址 \`binding.baseUrl\`，不是解析后的计费根；见 \`src/behaviors/balance-scheduler.ts\` 的 \`readCacheKeyOf\`），互不污染。不修的理由：组合是否真能读数是取数能力问题（端点要调研、要真机验收），不是校验面能判定的；本包不伪造数值，也不替用户猜某通道该配哪套方案。`

   与评审给定文本的差异为零：新句逐字一致；替换点之后的「；缓存键含……互不污染。不修的理由……」原样保留；标题两处（条目标题）已按评审要求改。

2. **改后 `:15`（第 1 轮内容，本轮未动，三列摘录）**：

   | 列 | 内容 |
   | --- | --- |
   | 依赖面 | **五套读数方案的计费端点来源**（按方案解析，不等于「通道地址」） |
   | 字面量 | `deepseek` / `opencode-go`：通道地址；`command-code`：固定根 `…/alpha/billing`（`GET {该根}/credits`）；`openrouter`：通道地址 / 回落 `https://openrouter.ai/api/v1`；`open-design`：AMR 档案 `profiles.prod.apiUrl`（与凭据同源） |
   | 失效后果 | **后果＝报错 / 拒绝**；① 私有地址 + 上游改名 / 改路径 / 下线 / 地址不可达（`timeout` / `network-error`）→ `error` + `http-<status>` / `timeout` / `network-error`（含 404 用例定位）；② 自建中转不兼容；③ AMR 缺失 → `error` + `no-endpoint`、零请求、不跨厂商回落 |

   实现侧：`src/behaviors/balance/billing-base.ts:23-27,51-76`；`registry.ts:130-137`；`src/behaviors/balance/http.ts:64,66`（`timeout` / `network-error`）。

3. **门禁 RC（`task-back/impl-4.2.log`）**：
   - 整改第 1 轮：`check:repo` RC=0、`check:standards` RC=0、`check:gate` RC=0、`fmt:check` RC=0。
   - **整改第 2 轮（本轮，按要求只复跑一项）**：`pnpm check:repo` RC=0（`check:repo通过（扫描 18 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。

4. **逐条验收对照**：
   - 评审第 2 轮要求（逐字照抄、只改 `:63`）：新句与给定文本逐字一致；标题已改为「组合错了只表现为读不出该通道的数」；`git diff` 区段仍只有 `@@ -15 +15 @@` 与 `@@ -63 +63 @@`，`:15` 本轮零改动。
   - 评审第 1 轮 REMEDIATION 1（`:63` 端点/凭据归属 + Open Design 例外）：保留在第 2 轮未触碰的前半句，`rg '通道决定端点'` 零命中。
   - 评审第 1 轮 REMEDIATION 2（`:15` 补不可达）、REMEDIATION 3（缓存键「端点」= `binding.baseUrl`）：均在位。
   - 需求 5.1 / 5.2 承接说法、任务原文的「本地档案缺失呈现为读取失败」+ 需求 4.1 口径：见证据 2 的第 15 行各列。

5. **边界自检**：`git status --porcelain` 仅 `M docs/limits/cost-panel.md`（另有本回执与评审回执两份 untracked 报告）；`packages/**`、`tasks.md`、`历史计划归档` 零改动；第 3 行未碰；无提交、无 `git add`。

6. **结构与措辞同构性**：`:15` 仍是同三列表的一行；`:63` 仍是原条目的一条，标题层级与「不修的理由」尾句未变；全篇无「原先……现改为」并存说明；未引用 `历史计划归档`，`check:repo` 的 `coordinates` 段对该文件零命中（含在 RC=0 内）。

7. **未做的验证（据实说明）**：本轮按指示只跑 `check:repo`；包级 `test` / `typecheck` 未跑（文档票无测试面，`packages/**` 零改动，4.1 已有 78 文件 / 1925 用例全绿）。
