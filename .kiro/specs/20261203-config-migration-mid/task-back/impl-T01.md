---
STATUS: DONE
TASK: T01
RC: 0
EVIDENCE: task-back/baseline-T01.log
---

## 变更摘要

- 共享契约核对四项全「一致」：`registerBundleConfigPage(ctx, { packageName, namespace, fields, card })`、`ConfigCardProps` = `{ state, actions, t }`、`ConfigFieldSpec.kind` 取值域含 `'boolean'`、`SettingsFieldRow` props 与 `isDraftAtDefault(spec, text)`；无签名变化，未触发 `Revalidation Triggers`。
- M1 先例（`dsh-cost-panel`）同形写法「一致」：注册点 `register.ts:79-85`、座位适配 `CostPanelSettingsCardSeat(props: ConfigCardProps)`、行标签 `reset: t(KEY.settingsResetDefault)` / `invalid: t(KEY.settingsInvalidValue)`；字典逐字「恢复默认」在 `i18n/index.ts:275`。三包当前这两个键命中均为 0，本批须新增同名同形。
- 三包唯一出处已记：「键名 / 类型 / 默认值」以 `figma shared/config.ts:54-56`（`enabled=false`）、`open-in-editor shared/config.ts:56-60`（三键 `true`）、`git-worktree shared/worktree-switches.ts:18-23`（四键 `true`，键序即渲染序）为判据；NS 与包名出处一并记入日志第 3 节。
- 旧子槽名改写前读数：`src` + `tests` + `README.md` 合计 28 命中，`docs/limits/*` 另 3 命中（含注释命中，逐路径逐行号清单见日志第 4 节）。
- 聚合 Tab 现状：`PLUGINS_SETTINGS_CARD_ORDER` 登记 8 张卡，实际仍注册 `heaven.plugins.settings.item` 的 5 包（git-worktree / open-in-editor / ui-plus / figma-mcp / prompt-hub）；M1 三包已迁出。
- 需求 3.4 承接位置：共享 `plugin-config-page.tsx` `FormConfigPage:307-309` → `DefaultValuesPage:338-381`（`:378` 出 `role=status` 可修提示），既有测试 `plugin-config-page.spec.tsx:347` / `:370`；本批只读共享层，不新增包内实现。
- 门禁与测试基线：`pnpm install --frozen-lockfile` RC=0；`pnpm check:repo` RC=0；三包 `test` RC=0（457 / 638 / 905 用例全过，失败 0）。
- 本任务无源码 / 测试 / 文档改动，改动面仅 `{spec}/task-back/`。

## 证据明细

- `pnpm install --frozen-lockfile`：RC=0（Already up to date，`node_modules` 已就位）
- `pnpm check:repo`：RC=0，失败 0；日志 `task-back/logs/check-repo-T01.log`
- `pnpm -C packages/dsh-figma-mcp test`：RC=0，18 files / 457 tests，失败 0；日志 `task-back/logs/test-dsh-figma-mcp-T01.log`
- `pnpm -C packages/dsh-open-in-editor test`：RC=0，31 files / 638 tests，失败 0；日志 `task-back/logs/test-dsh-open-in-editor-T01.log`
- `pnpm -C packages/dsh-git-worktree test`：RC=0，39 files / 905 tests，失败 0；日志 `task-back/logs/test-dsh-git-worktree-T01.log`
- 主证据（命令 + 输出 + 逐路径命中清单 + 契约核对表 + 3.4 承接位置）：`task-back/baseline-T01.log`
- 未内联日志正文；本任务不产生源码改动，故无代码路径证据。
