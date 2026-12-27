---
STATUS: DONE
TASK: 5.2
RC: 0
EVIDENCE: task-back/debug-5.2.md
---

# 任务 5.2 根因调查（U1）

- 结论：`ROOT_CAUSE` 为**旧口径随基线根 README 原样下沉，未按已批准配置页规格与现行源码复核**；不是当前 spec 需求/任务计划冲突。
- `CATEGORY: LOGIC_ERROR`（源头为 20261207-figma-two-level 留下的过期事实；当前 spec 需求 4.6 明确要求与既有配置页规格一致，故不属活的 `SPEC_CONFLICT`）。
- `NEXT_ACTION: RETRY_TASK`（在任务 5.2 自身边界内修正主题文档并复验；无需改 tasks.md 或重开 2.1）。
- `CONFIDENCE: HIGH`。

## 1 U1 根因证据链

1. **旧口径的诞生**：提交 `1cd340cd`（2026-12-10，`feat(repo): 配置页迁按包槽、门禁判据全族与 whale-on-desk 下线`，含 `20261207-figma-two-level` 的 T01–T10 两级页改动）在根 `README.md` 新增「两个开关的分工」段，写明 `dsh-figma-mcp` 在本轮删了 `config.enabled`、行开关成为唯一加载边界。这与 `20261207-figma-two-level` 当时删字段的状态一致。
2. **批准规格已推翻该事实**：`20261211-config-page-basics` 要求 figma 收敛到一级页并把 `enabled` 恢复成卡内参数：`requirements.md:37`（参数段 `enabled` 启用开关）、`:45`（边界说明：`Config` 从空 schema 变为只有 `enabled: z.boolean()`，默认 `true`）、`:52`（`enabled` 为假时不注册 5 个 `figma_*` 工具，状态路由仍可应答）；`design.md:249` 明确两层语义「profile patch 行的 `enabled` 决定包是否加载；卡内 `enabled` 决定包加载后是否注册工具」，并写明与 `dsh-ui-plus` 的 `enabled` 同义；`design.md:250/257/158` 同口径。`20261215-config-page-form-revision/requirements.md:18` 仍要求 figma 页显示「启用」字段。
3. **文档收口漏了这一段**：提交 `0c8e8887`（2026-12-12，`feat(config-page-basics): 配置页基础项一级页卡与整包配置槽迁移`）恢复 `packages/dsh-figma-mcp/src/behaviors/config.ts:11` 的 `enabled`，并把根 README 的 `跨包契约` 节由两槽改单槽，但**未改「两个开关的分工」段**（该提交 README diff 中无 `两个开关` / `在本轮把` 变更）。`20261211-config-page-basics/tasks.md:108` 的 8.2 只点名根 README「四处行槽陈述」；`task-back/impl-8.2.md:13` 只记配置页契约节改写，`task-back/review-8.2.md:14` 仅另记视觉真源漏列。旧句由此留在基线 README。
4. **本 spec 2.1 原样搬运且以旧稿自证**：`docs/projects/配置页整包配置槽契约.md:28-30` 与基线 `db303135:README.md:91-93` 逐字一致（仅标题改为 `## 4`）。`task-back/impl-2.1.md:10` 声称「口径与既有配置页规格已批准结论一致」，`review-2.1.md:11/21` 核对的是「与既有内容一致」及内容映射覆盖，未对照当前源码/20261211 规格复核事实。5.2 按 Requirement 4.6、任务 5.2 第 2 条抓出 U1。

## 2 第 4 节逐项事实核对（仅依据仓内事实与已批准规格）

第 4 节（`docs/projects/配置页整包配置槽契约.md:28-30`）需修正的不止 figma 一句：

| 现文断言 | 仓内事实 / 已批准结论 | 判定 |
| --- | --- | --- |
| 行开关 = 卸载级，关掉即整包不加载，工具/配置入口/随包技能消失 | `20261211-config-page-basics/design.md:249`：profile patch 行 `enabled` 决定包是否加载（关掉则整包不出现，卡也看不到）；figma `README.md:73` 同行口径 | 成立（保留） |
| 配置卡内「启用」= 日常停用，工具不注册给模型 | 只对 MCP 工具包成立：figma `index.ts:140` `toolsEnabled()` 读 `config.enabled`；open-design `README.md:51` 开 = 注册 MCP 工具、关 = 移除。`dsh-ui-plus` 也**有**卡内顶层 `enabled`，标签为「启用侧栏样式修正」，影响侧栏样式修正与模型徽章挂载（`dsh-ui-plus/README.md:62-69`、`src/client/components/settings/ui-plus-settings-card.tsx:46-49`），不能并入「工具不注册给模型」的单一表述 | **过度概括**，须按包限定 |
| `dsh-open-design-mcp` 有该字段 | 有：`src/shared/config.ts:10`（`enabled` 默认 `false`）、`README.md:51` | 成立 |
| `dsh-figma-mcp` 没有该字段 | 有：`src/shared/config.ts:16-20`（默认 `true`）、`src/behaviors/config.ts:11`、`src/client/components/settings/register.ts:18`（字段表只有 `enabled`）、`README.md:73-77`、`docs/limits/figma-mcp.md:20`；`index.ts:140` 读它门控工具；`20261211` 需求 3.1/4.1/4.5、`20261215` 需求 1.1 均确认 | **错误** |
| `dsh-figma-mcp` 在本轮把 `config.enabled` 删了，行开关成为唯一加载边界 | 旧口径已作废：`20261207-figma-two-level` 曾删，`20261211-config-page-basics` 已恢复为卡内参数；当前为两层（行开关决定加载、卡内 `enabled` 决定工具注册） | **错误**，删除 |
| 只列了 open-design 有字段（未提 `dsh-ui-plus`） | `dsh-ui-plus` 有顶层 `enabled` 字段：`src/shared/config.ts:14,21`（默认 `true`）、`src/behaviors/config.ts:11`、`src/client/components/settings/ui-plus-fields.ts:21-24`、`README.md:62-69`；`20261211-config-page-basics/design.md:249` 还把 figma 的 `enabled` 类比为「与 `dsh-ui-plus` 的 `enabled` 同义」 | **遗漏同类字段** |
| `dsh-cost-panel` 没有该字段 | 成立：`src/client/components/settings/config-fields.ts` 只有 `refreshMs` / 实例 / 阈值等字段，无布尔启用字段；`src/shared/types.ts:241` 明确无 `enabled` 一类字段 | 成立（可保留） |
| 无该字段的包只能「关 → 需要时开 → 用完再关」，副作用是开启期间插件真在跑 | 由错误前提推出的旧口径；仓内无已批准规格/源码支持「开启期间插件真在跑」这类断言。其余无顶层 `enabled` 的包各有局部布尔开关：`dsh-git-worktree`（5 个功能开关 + `dirName`）、`dsh-open-in-editor`（3 个显示开关）、`dsh-prompt-hub`（`promptButtonEnabled`）、`dsh-session-notification`（`volume` + 按事件 `completed/question/approval.enabled`） | **不实/无据**，删除或改写为已核事实 |

补充核对的 8 包顶层 `enabled` 配置面：`dsh-figma-mcp` 有（`true`，门控 5 个 `figma_*` 工具）；`dsh-open-design-mcp` 有（`false`，门控 MCP 工具，另有 `rawConfig`）；`dsh-ui-plus` 有（`true`，侧栏样式修正与模型徽章）；`dsh-cost-panel`、`dsh-git-worktree`、`dsh-open-in-editor`、`dsh-prompt-hub`、`dsh-session-notification` 均无顶层 `enabled` 字段。

## 3 可执行修复计划

1. **修改 `docs/projects/配置页整包配置槽契约.md` 第 4 节（第 28–30 行）**，建议口径（事实均来自上表，不引入新规则）：
   - 标题改为：「`## 4 两个开关的分工：行开关决定整包加载，配置卡的 enabled 是加载后开关`」。
   - 正文改为：行开关 = 卸载级（profile patch 行 `enabled` 决定包是否加载；关掉即整包不加载，该插件的工具、配置入口与随包技能一起消失）。配置卡内的「启用」（`enabled`）= 包加载后的功能开关（卡常在、已保存配置仍可读到）；列明有该字段的三个包：`dsh-figma-mcp`（默认 `true`，控制是否向模型注册 5 个 `figma_*` 工具，状态路由照常）、`dsh-open-design-mcp`（默认 `false`，控制是否注册 MCP 工具）、`dsh-ui-plus`（默认 `true`，标签「启用侧栏样式修正」，控制侧栏样式修正与模型徽章挂载）。再列明无顶层 `enabled` 的五个包及其实际字段：`dsh-cost-panel`（无布尔启用字段）、`dsh-git-worktree`（五个功能开关 + `dirName`）、`dsh-open-in-editor`（`showMenuItems` / `showWorkspaceMenu` / `showWorkspaceEditorRows`）、`dsh-prompt-hub`（`promptButtonEnabled`）、`dsh-session-notification`（`volume` 与 `completed.enabled` / `question.enabled` / `approval.enabled`）；这些包的整包加载仍由行开关决定。
   - 删除「`dsh-figma-mcp` 在本轮把 `config.enabled` 删了，行开关成为唯一加载边界（……）」及无据的「副作用是开启期间插件真在跑」；不要保留旧口径括注（非条款载体文档，直接改写）。
2. **不改产品源码、README 正文结构、其他 10 篇主题文档、`tasks.md`、`docs/limits/**`、规则面与 `scripts/**`**；根 README 的对应正文已在 2.1 删除，无需改。改完核对主题文档定位 blockquote、非条款载体声明与 README 链接均未受影响。
3. **任务 5.2 证据收口**：更新 `task-back/integration-content.md`（§4 一致性表与 §7 U1 改为已修正，保留根因一句与修正位置）与 `task-back/impl-5.2.md`（摘要移除 U1 阻断、记录修改文件为任务 5.2 产出的主题文档修正），保留本文件；不重跑 `pnpm check:all`（留给 6.1）。
4. **复验**：重跑任务 5.2 指定门禁 `node scripts/check-repo.mjs docs coordinates deps root package-json packages shared spec`，要求退出码 0、零条目；用 `rg -n '唯一加载边界|在本轮把|dsh-figma-mcp` 与 `dsh-cost-panel` 没有' docs/projects/` 确认旧口径 0 命中（只查主题文档，不含历史 spec）。随后按流程由 `kiro-review` 对 5.2 复核。

## 4 任务边界与上游归属

- **任务计划仍有效**：Requirement 4.6、任务 2.1 第 16 行「内容与既有配置页规格已批准结论逐项一致」、任务 5.2 第 132 行「核对配置页整包配置槽契约文档与既有配置页规格已批准结论一致」已覆盖此问题；这是执行/核对未落到实处，不需回退修改需求、设计或任务拆分。
- **修复应由任务 5.2 承接**：tasks.md:137 的 5.2 `_Boundary` 含 `Topic Docs Extraction`、`_Requirements` 含 4.6；design.md:536 明确迁移期修复「只在本任务边界内进行（README、`docs/projects/` 主题文档、对应的 `files` 条目或该包测试）」；design.md 的 This Spec Owns 也包含 11 篇 `docs/projects/` 主题文档。实现者「只能写 `task-back/` 证据文件」的理解在 tasks.md 中无此限制；若该限制来自父控制器派发 prompt，应在重试 5.2 时放开写入范围，否则将修正归给原产出任务 2.1（同样含 Topic Docs Extraction 边界，但需重开已 `[x]` 的 2.1 并重评审，成本更高）。
- **上游归属问题**：根因源头在 20261207-figma-two-level 的旧口径输入，且 20261211-config-page-basics 的 8.2 文档收口遗漏根 README 的「两个开关」段；本 spec 2.1 的搬运与评审未按已批准规格反查而继承了它。对本 spec 而言只需修正自己的主题文档副本并复验 5.2，不必回改历史 spec 或 `20261211` 的任务。

## 5 复核命令与结果（本次只读调查）

- `git show 1cd340cd -- README.md`：确认旧句于 2026-12-10 引入；`git show 0c8e8887 -- packages/dsh-figma-mcp/src/behaviors/config.ts packages/dsh-figma-mcp/src/shared/config.ts README.md`：确认 0c8e8887 恢复 figma `enabled`、且未改「两个开关」段。
- 源码/规格/README 逐项 grep 已核（见 §2 行号）；本次未修改任何产品文件或 `tasks.md`，未提交；仅新增本证据文件。
