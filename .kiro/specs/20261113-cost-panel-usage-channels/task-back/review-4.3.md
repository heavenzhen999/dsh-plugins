## Review Verdict
- VERDICT: APPROVED
- TASK: 4.3
- MECHANICAL_RESULTS:
  - Tests: PASS（`npx vitest run --maxWorkers=1` → RC=1，`Test Files 1 failed | 29 passed (30)`、`Tests 1 failed | 855 passed (856)`，日志 `/tmp/rv-test-4.3.log`；唯一失败 = `tests/behaviors/pricing-table.spec.ts > 三家齐备且顺序 = PANEL_PROVIDERS`，归 4.4。上一轮 review-4.2 记录的 routes×3 + settings×1 已全部清零，本任务新增 2 例全绿）
  - TBD/TODO grep: CLEAN（6 个改动文件 0 匹配）
  - Secrets grep: CLEAN（无硬编码密钥/凭据）
  - Static checks: PASS（`pnpm typecheck` → RC=2，`grep 'error TS'` 仅 `src/behaviors/pricing-table.ts` 1 条，日志 `/tmp/rv-tc-4.3.log`；`npx oxlint --config ../../.oxlintrc.json` 四文件 `Found 0 warnings and 0 errors`）
  - Boundary: WITHIN（只动 `src/client/components/settings/provider-panel.tsx`、`settings-model.ts` / `src/shared/types.ts` 的注释、`tests/client/components/settings/settings.spec.tsx`、`tests/client/components/panels/panels.spec.tsx`、`tests/routes/index.spec.ts`；未触 registry / credentials / pricing-table / 适配器 / locale 字典 / 样式表，tasks.md 只由控制器勾选，4.3 行仍为未勾）
  - Boundary audit: CLEAN（无隐藏跨边界依赖；客户端新增的 provider 名字面量只有 `provider-panel.tsx:179` 的 `isQuotaToolChannel = id === 'opencode-go'`，注释写明它只服务只读工具 `opencode_go_quota`，与控制器裁决一致，不是把下游行为上推）
  - RED phase: VERIFIED（首轮 `/tmp/red-4.3.log`：`Unable to find a label with the text of: command-code 低额阈值（%）`；自纠轮 `/tmp/red-4.3b.log`：`Tests 1 failed | 24 passed (25)`，`command-code` 曾随类别出现 quota 三行。`panels.spec.tsx` 周窗例属回归钉，实现前即绿，报告 CONCERNS② 已如实声明，不计为 RED）
- FINDINGS:
  1. FYI — 判据确实拆成两条，未把 quota 一起放开：`provider-panel.tsx:176` `isPercentChannel = PROVIDER_KINDS[id] === 'percent'` 门控 `:248` 的低额阈值 + 进度维度；`:179` `isQuotaToolChannel = id === 'opencode-go'` 门控 `:303` 的 quota 三行。跨五家 DOM 输出与改前一致，`:337` 的 `last` 标记仍在 monthly 行，`P4`（末行标记唯一 / 三行是二级卡直接子节点）仍绿。
  2. FYI — 正向/负向矩阵齐备：`settings.spec.tsx` 的 `P3b 类别判定`（`PERCENT_IDS` = opencode-go / command-code / open-design 三家各出 `settingsLowThreshold` + `settingsProgressDimension` + 3 个 radio；`MONEY_IDS` = deepseek / openrouter 两项全无）与 `P3`（quota 三行仅 opencode-go 出现且初值 20/10/10，deepseek / openrouter / command-code / open-design 四家逐键 `queryByLabelText(...).toBeNull()`）。若把判据回退成 `id === 'opencode-go'`，P3b 必红（首轮 RED 即此因）；若把 quota 三行放开到类别，P3 必红（自纠轮 RED 即此因）。
  3. FYI — 控制器裁决 1 落点正确：需求 6.1 枚举的四项（凭据只读状态、余额警告阈值、低额阈值、进度维度）不含 quota，且「范围外」明确不为两家新增 `*_quota` 只读工具，故 quota 保留单家判据与需求原文一致，不构成「与 Open Code Go 相同集合」的违约。
  4. FYI — 裁决 2 落点正确且仅注释：`settings-model.ts:78,80`（`lowThresholdPercent` / `progress` 改为订阅窗口类口径）、`shared/types.ts:261,264`（`ConfigProviderRow` 同两项）；金额型字段与联合类型 `customer` 契约零变化，`shared/types.ts` 其余改动（`PANEL_PROVIDERS` 五键、`PROVIDER_KINDS`）属 1.1 且已 APPROVED。
  5. FYI — 需求 6.3 口径复用既有判定、零新增样式与文案 key：`view.ts:330` `low: 100 - percent < config.lowThresholdPercent` 未改（`view.ts` 本轮只含 1.1 的颜色键类型放宽），新例只断言既有的 `data-low` 属性与 `[data-window]` 行数；`git status` 无 locale / CSS diff。
  6. Suggestion — `src/client/components/panels/view.ts:157` 的 `CardConfig.lowThresholdPercent` 注释仍写「仅 opencode-go 消费」。该文件不在 4.3 边界内，实现者不改是正确处置；建议在收尾或后续清理任务里统一为类别口径，避免共享面残留两套说法。
  7. Suggestion — `panels.spec.tsx:786-801` 的周窗例断言值依赖 `mount` 缺省的 `lowThresholdPercent: 30`（同文件 `:323`），与例内注释「100 − 96 = 4 < 30」自洽；该例为回归钉，无新增面板实现，故不增加 4.3 的行为面风险。
- REMEDIATION: N/A（APPROVED；第 6、7 条为非阻塞建议）
- SUMMARY: 设置卡低额阈值与进度维度已按 `PROVIDER_KINDS[id] === 'percent'` 改成类别判定、quota 三行按控制器裁决保留 `opencode-go` 单家判据，正负向矩阵与「只有周窗的快照渲染一行维度」均有测试钉住，边界内改动与仅注释的共享面调整合规，全量仅剩归 4.4 的 pricing-table 1 例。
