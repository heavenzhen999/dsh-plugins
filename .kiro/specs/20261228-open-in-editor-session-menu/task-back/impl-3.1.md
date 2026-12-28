---
STATUS: READY_FOR_REVIEW
TASK: 3.1
RC: 0
EVIDENCE: task-back/impl-3.1.md
---

## 变更摘要

- `packages/dsh-open-in-editor/src/client/index.ts`：移除旧会话头槽位 effect、`OpenInAppMenuSeat`、`openInAppMenuSlotMeta`、`CONVERSATION_SESSION_HEADER_UTILITIES_SLOT` 导入与 `ui-conversation` 槽类型座位导入；新增 `sessionListOf(ctx.sessions)` 探针（要求 `list` 具备 `getSnapshot`/`subscribe`，形状不全时返回 `undefined` fail-open），在早退前把 `sessionCwd = (id) => sessionList?.getSnapshot()?.byId?.[id]?.cwd` 与 `lookupWorktreePath` 同批传入 `setWorkspacePathDeps`，并把同一 `sessionList` 作为 `sessionsSource` 传给会话贡献；在 `contextMenus` 判空与图标槽 effect 之后新增名称 `'dsh-open-in-editor: session menu'` 的 `ctx.effect`，按 `readShowMenuItems(scope)` 仅在开关值变化时注销/重挂 `registerSessionMenuContribution`（传入 `contextMenus`、`localeTranslateOf(ctx.locale, NS)`、`localeSourceOf(ctx.locale)`、`sessionList`），清理时先停止 scope 订阅，再幂等注销并清空句柄；保留设置卡、`openInEditorMenu` 服务出口、图标槽 effect 与工作区菜单 effect，`inject` 五服务与可选 `ctx.get('contextMenus')` 判空/早退语义不变。
- `packages/dsh-open-in-editor/src/client/components/menu/register.ts`：删除 `OPEN_MENU_SLOT_ID`、`OPEN_MENU_SLOT_ORDER`、`openInAppMenuSlotMeta`、`OpenInAppMenuSlotMeta`、`OpenMenuSeatScope` 及槽/会话/`ui-slots` 导入；`HeaderSeatSettingsView` 收敛为 `SessionMenuSettingsView`；仅保留 `readShowMenuItems`、`readWorkspaceMenuConfig` 与最小设置读面，读取行为未变。
- 删除 `packages/dsh-open-in-editor/src/client/components/menu/open-in-app-menu-seat.tsx`。
- 仅注释同步：`src/client/behaviors/session-path.ts`（`setSessionCwd` 标注旧 Seat 已移除、保留为模块内兜底，解析逻辑未动）、`src/client/components/settings/{fields.ts,settings-card.tsx}`（旧「会话头覆盖」表述改为「会话菜单打开方式」）、`src/client/components/menu/{open-in-app-menu.tsx,editor-icon.tsx}`（移除「自建」「会话头菜单」旧语义）；`editors-api.ts` 无冲突注释未改。
- 既有测试最小调整（不新增集成/回归断言，新增断言留给任务 3.2）：
  - `tests/client-index.spec.ts`：删除旧头部槽位注册测试块与旧导入；与 `contextMenus` 相关的既有断言改为按 `workspace` 归属统计（fake 允许同 id 不同 target 的会话双目标贡献并按其 `target:id` 判重）；槽位/effect 计数更新为新接线事实。
  - `tests/client/components/menu/register.spec.ts`：删除旧槽常量与 meta 用例，保留设置读取测试。
  - `tests/client/components/menu/service.spec.ts`：槽位注入期望只含设置卡。
  - `tests/client/components/menu/open-in-app-menu.spec.tsx`：删除旧 `OpenInAppMenuSeat` 适配组件测试块与导入。
  - `tests/client/components/menu/menu-service-integration.spec.tsx`：fake 注册表按 `target:id` 判重并只把工作区目标暴露给既有工作区断言；移除旧头部槽位注入断言。
- 未修改 `tasks.md`、配置、locale 文案、文档、版本号、共享包、host 侧路由或其它被禁文件；未创建提交。

## 证据明细

- RED（实现前，调整后的既有测试）：`pnpm -C packages/dsh-open-in-editor test --maxWorkers=1` → RC=1；`Test Files 2 failed | 33 passed (35)`，`Tests 7 failed | 629 passed (636)`；失败集中在 `tests/client-index.spec.ts`（4 条）与 `tests/client/components/menu/service.spec.ts`（3 条），原因是旧实现仍向 `conversation.session.header.utilities` 注入/注册旧头部槽位，而调整后的断言期望仅剩新接线。
- GREEN（实现后，最终一次运行）：
  - `pnpm -C packages/dsh-open-in-editor test --maxWorkers=1` → RC=0；`Test Files 35 passed (35)`，`Tests 636 passed (636)`。
  - `pnpm -C packages/dsh-open-in-editor typecheck` → RC=0。
  - `pnpm exec oxfmt --check <改动文件>` → RC=0（All matched files use the correct format）。
- 旧符号清理核对：`rg -n 'OpenInAppMenuSeat|open-in-app-menu-seat|openInAppMenuSlotMeta|OPEN_MENU_SLOT_ID|OPEN_MENU_SLOT_ORDER|HeaderSeatSettingsView|OpenMenuSeatScope|OpenInAppMenuSlotMeta|CONVERSATION_SESSION_HEADER_UTILITIES_SLOT' packages/dsh-open-in-editor/src packages/dsh-open-in-editor/tests` → RC=1（无匹配）。
- 完整命令输出（含 RED 失败段、最终 GREEN/typecheck/oxfmt 段、旧符号核对与改动文件清单）：`task-back/impl-3.1.log`。
