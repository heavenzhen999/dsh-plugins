---
STATUS: DONE
TASK: 3.1
RC: 0
EVIDENCE: task-back/impl-3.1.log
---

# 任务 3.1 评审回执

## Review Verdict
- VERDICT: APPROVED
- TASK: 3.1
- MECHANICAL_RESULTS:
  - Tests: PASS（独立复跑 `pnpm -C packages/dsh-figma-mcp typecheck` RC=0；`pnpm -C packages/dsh-figma-mcp test` RC=0，20 files / 484 tests passed）
  - TBD/TODO grep: CLEAN（改动 9 文件 0 命中）
  - Secrets grep: CLEAN（改动文件无凭据/密钥字面量；仅既有 description 文案出现「Personal Access Token」字样）
  - Static checks: PASS（typecheck RC=0；改动 8 个源/测试文件 `oxlint --deny-warnings` RC=0、9 文件 `oxfmt --check` RC=0；`node scripts/check-repo.mjs spec` RC=0）
  - Boundary: WITHIN（仅 `packages/dsh-figma-mcp` 下 connection-view、配置卡、卡样式、i18n 与对应测试；未改共享包、服务端 / `card-api.ts`、`tasks.md`；未创建提交）
  - Boundary audit: CLEAN（测试只直接依赖 2.1 已交付的共享 `ActionRow split` 与 `DOT_STATE_OF_TIER`，未新增跨边界耦合或写入链路；测试仍经宿主 `SettingsForm` 保存）
  - RED phase: VERIFIED（`task-back/impl-3.1-red.log`：5 files / 13 tests failed、462 passed，失败点为 `connection-view` 模块缺失与段序 / split 结构 / 描述行 / 字典新键断言，与验收标准直接相关；修复后全量 RC=0）
- FINDINGS:
  1. 段序与结构符合 SC-1：`figma-mcp-settings-card.tsx` 按 `section[data-config-section="params"]`（仅 `SettingsFieldRow(enabled)`）→ `section[data-config-section="verify"]`（唯一 `ActionRow variant="split"`）→ `div[data-guide]` 渲染；独立 `data-config-section="status"` 段、`Tag` 徽章、`StateDot` 状态段与旧 `verifyResultOf` / 状态样式 `.statusRow` / `.summary` 已移除；无段标题节点；使用前置块文案键与链接、启用字段说明 `hintKey` 未改。
  2. 操作行符合「左标题 + 描述行（状态点 + 状态句）+ 右侧唯一按钮」：`ActionRow` split 分支内部根含 `data-action-row-title`、`data-action-row-description`（含 `StateDot`）与唯一 `Button`；卡测试断言标题文本取 `KEY.verifyTitle`、描述行含绿/黄/红/灰点、行内按钮恰 1 个且文案为「测试」；集成测试断言整页顺序为字段 → 操作行 → 使用前置 → 宿主保存键。
  3. 四态取句优先级与按钮态正确：`connection-view.ts` 纯函数按「`testing` 进行中 → `result` 最近结果 → 状态读数档位句」只返回一条描述句与一个档位；首读在飞取 `statusUntested`（「未测试：点「测试」…」），读数落定按 `ready/plugin-disconnected/dependency-missing/unmounted/null/闭集外` 映射四档完整句（含 `statusNoSurface` / `statusUnknown`）；测试中按钮禁用且文案取「测试中…」，非测试态文案取「测试」并受 `controlsDisabled` 禁用；`zh` 状态句与工作区 `01-figma-mcp.html` 稿面逐字一致（含未测试 / 测试中 / 已连接 / 状态表五句），`en` 锁步。
  4. 刷新保持与零写盘已锁定：测试结果存于卡状态，`runTest` 成功后重拉读数只写 `bridgeStatus` / `loading`，不覆盖 `result`；组件测试断言刷新回读另一档（`plugin-disconnected`）仍保持成功结果句与绿点、重挂载才恢复档位句；测试点击零写入（`writes` / `saves` 为 0）、取数序列 `status → probe → status`；失败结果与原因 / 下一步文案经断言；恢复默认新增用例断言只改草稿、`mutateCalls=0`。
  5. 字典清理与范围合理：移除不再渲染的 `testHint`、`statusConnecting*`、全部 `*Summary` 徽章短键，新增 `statusUntested` / `statusTesting` 并改写状态句；全仓检索旧键仅在 `dsh-open-design-mcp`（其独立任务 3.2/4.1 负责）与规则文档出现；`integration-save.spec.tsx` 的 `base: { enabled: true }` 属宿主草稿基线夹具修正，使复位按钮初始禁用 / 复位后禁用断言成立，不掩盖实现问题。
  6. 非阻塞备注（FYI）：包 README / `docs/limits/figma-mcp.md` 仍描述旧配置页形态，按 `tasks.md` 由 4.3 统一收口，不属本任务边界。
- REMEDIATION: 无
- SUMMARY: Figma 配置卡按批准稿面改为「启用 → 连接测试 split 操作行 → 使用前置」两段加提示块，四态取句优先级、按钮文案与禁用、刷新保持与测试零写盘均经独立测试与静态检查验证，改动在边界内，评审通过。

## 证据路径
- 改动文件：
  - `packages/dsh-figma-mcp/src/client/components/settings/connection-view.ts`（新建）
  - `packages/dsh-figma-mcp/src/client/components/settings/figma-mcp-settings-card.tsx`
  - `packages/dsh-figma-mcp/src/client/components/settings/figma-mcp-settings-card.module.css`
  - `packages/dsh-figma-mcp/src/client/i18n/index.ts`
  - `packages/dsh-figma-mcp/tests/client/components/settings/connection-view.spec.ts`（新建）
  - `packages/dsh-figma-mcp/tests/client/components/settings/figma-mcp-settings-card.spec.tsx`
  - `packages/dsh-figma-mcp/tests/client/components/settings/integration-save.spec.tsx`
  - `packages/dsh-figma-mcp/tests/client/components/settings/register.spec.ts`
  - `packages/dsh-figma-mcp/tests/client/i18n/locales.spec.ts`
- 验证证据：本次独立复跑 `pnpm -C packages/dsh-figma-mcp typecheck` RC=0、`pnpm -C packages/dsh-figma-mcp test` RC=0（20 files / 484 tests passed）；实现者落盘证据 `task-back/impl-3.1.log`、`task-back/impl-3.1-red.log`、`task-back/impl-3.1.md` 与复跑 RC 一致。
- 规格对照：`.kiro/specs/20261215-config-page-form-revision/requirements.md`（1.1, 1.2, 2.1–2.6, 5.2, 5.3）、`design.md`（Boundary Commitments、Architecture、File Structure Plan、Components and Interfaces → Figma Client：FigmaMcpSettingsCard 与 connection-view、Error Handling、Testing Strategy）、`ui-design.md`（SC-1 屏明细与核对要点）、`tasks.md`（任务 3.1 与边界 / 依赖）
- 本次评审实测：`git status --porcelain`、`git diff --stat`、`git diff`（源码与测试）、`git ls-files --others --exclude-standard packages/`、改动文件占位符与密钥 grep、旧键全仓检索、`worktree` 稿面 `01-figma-mcp.html` 状态句对照、`oxlint --deny-warnings`、`oxfmt --check`、`node scripts/check-repo.mjs spec`、独立 typecheck 与全量 test
