STATUS: READY_FOR_REVIEW
TASK: 4.3
RC: typecheck=2（仅 `src/behaviors/pricing-table.ts` 1 条，归 4.4，无新增）; vitest=1（`Test Files 1 failed | 29 passed (30)`、`Tests 1 failed | 855 passed (856)`；唯一失败 = `tests/behaviors/pricing-table.spec.ts` 1 例，归 4.4；settings 面与 routes 面已清零）
EVIDENCE: /tmp/red-4.3.log · /tmp/red-4.3b.log · /tmp/green-4.3b-spec.log · /tmp/test-4.3b.log · /tmp/tc-4.3b.log · /tmp/baseline-4.3.log

## Status Report

- STATUS: READY_FOR_REVIEW
- TASK: 4.3
- TASK_BRIEF: 设置卡低额阈值与进度维度按**通道类别**（`PROVIDER_KINDS[id] === 'percent'`）判定——`opencode-go` / `command-code` / `open-design` 出现、`deepseek` / `openrouter` 不出现；quota 三行按控制器裁决仍单家（`opencode-go`，`opencode_go_quota` 工具专属），新两家不出现；面板低额提示沿用既有「剩余低于阈值即标橙」的百分比行判定，只有周窗的快照在面板上渲染一行维度
- FILES_CHANGED: packages/dsh-cost-panel/src/client/components/settings/provider-panel.tsx、packages/dsh-cost-panel/src/client/components/settings/settings-model.ts（仅注释）、packages/dsh-cost-panel/src/shared/types.ts（仅注释）、packages/dsh-cost-panel/tests/client/components/settings/settings.spec.tsx、packages/dsh-cost-panel/tests/client/components/panels/panels.spec.tsx、packages/dsh-cost-panel/tests/routes/index.spec.ts
- REQUIREMENTS_CHECKED: 6.1, 6.2, 6.3
- DESIGN_CHECKED: 153-163（Modified Files · `provider-panel.tsx` 条）、435-456（通道类别常量）、457-468（设置卡类别判定）
- RED_PHASE_OUTPUT: ① 首轮（类别可见性）：新 P3b 失败于 `Unable to find a label with the text of: command-code 低额阈值（%）`（/tmp/red-4.3.log）；② 自纠轮（quota 单家）：P3 的新增负向断言失败——`command-code` 曾随类别出现 quota 三行（`Tests 1 failed | 24 passed (25)`，/tmp/red-4.3b.log）
- TESTS_RUN: ① 自纠后 `npx vitest run tests/client/components/settings/settings.spec.tsx tests/client/components/panels/panels.spec.tsx --maxWorkers=1` → RC=0、`Tests 103 passed (103)`（/tmp/green-4.3b-spec.log）；② 全量 `npx vitest run --maxWorkers=1` → RC=1、`Tests 1 failed | 855 passed (856)`，唯一失败 = `pricing-table.spec.ts`「三家齐备且顺序 = PANEL_PROVIDERS」（归 4.4）（/tmp/test-4.3b.log）；③ `pnpm typecheck` → RC=2，`grep 'error TS'` 仅 `src/behaviors/pricing-table.ts` 1 条（/tmp/tc-4.3b.log）；④ `npx oxlint --config ../../.oxlintrc.json`（6 个改动文件）→ `Found 0 warnings and 0 errors`
- CONCERNS: ① `tests/client/components/panels/panels.spec.tsx` 新增 1 例在实现前即绿：面板窗口维度行本来由数据存在性（`percentByWindow` 键）泛化，前序任务已落地，故该例是需求 6.3 的**回归钉**而非 RED；未改任何面板实现。② `tests/routes/index.spec.ts` 的「三家」期望按外框允许修正为五家（`members` 仍 = `PANEL_PROVIDERS` 全集、顺序固定、不过滤），只同步被断言值语义，未改行为。③ **已按控制器裁决自纠**：低额阈值+进度维度 = `isPercentChannel`（类别），quota 三行 = `isQuotaToolChannel`（`id === 'opencode-go'`，工具专属），两处判据分开、渲染结构其余不变；P3 标题与断言随之改回「仅 opencode-go」并补 `command-code` / `open-design` 不出现的负向断言。④ `settings-model.ts` / `shared/types.ts` 的「仅 opencode-go」注释按类别口径改写（`lowThresholdPercent` / `progress` 两条），`quota` 一条本就写明只被 `opencode_go_quota` 消费、保持原判据措辞；纯注释、无行为变化。⑤ 未改 `registry.ts` / `credentials.ts` / `pricing-table.ts` / 适配器 / locale 字典；无新增样式与文案 key；无新增依赖；无任何 git 写操作。
- EVIDENCE: `src/client/components/settings/provider-panel.tsx:32`（`PROVIDER_KINDS` 导入）、`:176`（`const isPercentChannel = PROVIDER_KINDS[id] === 'percent'`）、`:179`（`const isQuotaToolChannel = id === 'opencode-go'`）、`:248`（低额阈值 + 进度维度统一由 `isPercentChannel` 门控）、`:303`（quota 三行由 `isQuotaToolChannel` 门控，仍为 `.providerCard` 直接子节点、末行 `last` 标记不变）；`src/client/components/settings/settings-model.ts:78,80`（类别口径注释）、`src/shared/types.ts:261,264`（类别口径注释）；测试 `tests/client/components/settings/settings.spec.tsx:73-74`（`PERCENT_IDS` / `MONEY_IDS`）、`:343`（五家面板数量断言）、`:553-566`（P3：quota 三行仅在 opencode-go；command-code / open-design / deepseek / openrouter 四家皆无）、`:576-593`（P3b：订阅窗口类三家出低额阈值 + 三项 radio、按金额计两家三项全无）；`tests/client/components/panels/panels.spec.tsx:786-801`（`command-code` 只有周窗 → `[data-window]` 恰 1 行、`data-window="weekly"`、`data-low="true"`）；`tests/routes/index.spec.ts:158-176`、`:275-295`（五家顺序期望）；日志 /tmp/red-4.3.log、/tmp/red-4.3b.log、/tmp/green-4.3b-spec.log、/tmp/test-4.3b.log、/tmp/tc-4.3b.log

## 变更摘要

- `provider-panel.tsx`：`isOpenCodeGo` 拆成两条判据——`isPercentChannel = PROVIDER_KINDS[id] === 'percent'`（低额阈值 + 进度维度），`isQuotaToolChannel = id === 'opencode-go'`（quota 三行）；渲染结构其余不变，末行标记语义不变。
- `provider-panel.tsx`：头部与分节注释改为「订阅窗口类通道 / quota 仅工具对应的一家」，消除陈旧口径。
- `settings.spec.tsx`：`IDS` 扩到五家（R1/R2/P1 表述与面板数量断言随之改五家）；新增 P3b 类别矩阵（三家出现、两家不出）。
- `settings.spec.tsx`：P3 恢复「quota 三行仅 opencode-go（工具专属）」口径，补 command-code / open-design 不出现 quota 三行 label 的负向断言（裁决项 1）。
- `settings-model.ts` / `shared/types.ts`：`lowThresholdPercent` / `progress` 注释改为类别口径；`quota` 注释保持工具专属措辞（裁决项 2，纯注释）。
- `panels.spec.tsx`：新增 1 例——`command-code` 只有周窗的快照只渲染一行维度且剩余低于阈值即标橙（需求 6.3，回归钉）。
- `routes/index.spec.ts`：`members` / `providers` 期望由三家改五家（顺序 = `PANEL_PROVIDERS`），语义不变。
- 未触碰 registry / credentials / pricing-table / 适配器 / locale 字典 / tasks.md；无新增依赖、无 git 写操作。
