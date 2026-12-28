---
VERDICT: APPROVED
TASK: 3.1
RC: 0
EVIDENCE: task-back/review-3.1.md
---

## 评审摘要

- 接线核对：`index.ts` 按 design 在早退前安装 `setWorkspacePathDeps`（`lookupWorktreePath` + `sessionCwd` 同批）；`sessionListOf` 仅接受具 `getSnapshot`/`subscribe` 的 `sessions.list`，形状不全 fail-open；同一 `sessionList` 作为 `sessionsSource` 传入 `registerSessionMenuContribution`；会话 effect 名称、按 `readShowMenuItems` 仅值变化时摘挂、清理先 `stop()` 再幂等注销并清空句柄均与 design 逐条一致；设置卡、服务出口、图标槽、工作区 effect 与 `scope === undefined` / `contextMenus` 缺失早退语义保留。
- 旧入口退役：`OpenInAppMenuSeat`、`open-in-app-menu-seat.tsx`、`openInAppMenuSlotMeta`、`OPEN_MENU_SLOT_ID/ORDER`、`CONVERSATION_SESSION_HEADER_UTILITIES_SLOT` 在 `packages/dsh-open-in-editor/src` 与 `tests` 无残留（grep RC=1）；共享包常量与文档/旧 spec 保留属范围外。
- 边界与注释：改动全部落在 `ClientCompositionRoot`/`SessionPathResolver`/测试；`register.ts` 类型名收敛为 `SessionMenuSettingsView` 且类型检查通过；`session-path.ts` 与 fields/settings-card/open-in-app-menu/editor-icon 为注释同步，行为未动。
- 测试调整：diff 仅删除旧槽/Seat/meta 断言与按新注册形态（`target:id` 判重、只暴露工作区目标）调整既有 fake 与等价断言，无新增测试/断言，未越界承接 3.2。
- 非阻塞备注（FYI）：会话贡献的默认挂载、开关与清理直接断言按任务约定留给 3.2；gitignored `lib/types` 下仍有旧 Seat/register 的陈旧 `.d.ts`（未入库、非本任务交付面，全量构建时自然重建）。

## 证据明细

- 机械验证（在本 worktree 独立运行）：
  - `pnpm -C packages/dsh-open-in-editor test --maxWorkers=1` → RC=0，Test Files 35 passed (35)，Tests 636 passed (636)
  - `pnpm -C packages/dsh-open-in-editor typecheck` → RC=0
  - `pnpm exec oxfmt --check <12 changed files>` → RC=0
  - `pnpm exec oxlint --config .oxlintrc.json --format=unix --deny-warnings <changed files>` → RC=0
  - 旧符号 grep（`OpenInAppMenuSeat|open-in-app-menu-seat|openInAppMenuSlotMeta|OPEN_MENU_SLOT_ID|OPEN_MENU_SLOT_ORDER|HeaderSeatSettingsView|OpenMenuSeatScope|OpenInAppMenuSlotMeta|CONVERSATION_SESSION_HEADER_UTILITIES_SLOT|conversation.session.header.utilities` over src/tests）→ RC=1（无匹配）
  - TBD/TODO/FIXME/HACK/XXX grep（改动文件）→ CLEAN；密钥模式 grep → CLEAN
- RED 证据：`task-back/impl-3.1.log` 记录实现前 `test` RC=1（2 failed files / 7 failed tests：client-index.spec.ts 4、service.spec.ts 3），失败点均为旧头部槽位仍被注入/注册，与验收面相关。
- 逐项核对：
  - `src/client/index.ts:64-77` `sessionListOf`（对象 + list + getSnapshot/subscribe 探针，fail-open）；`:146-160` snapshot 读取、`sessionCwd` 与 `sessionsSource` 接线、`setWorkspacePathDeps` 早退前安装；`:163` 设置卡；`:166-170` scope/contextMenus 早退；`:173` 图标槽；`:176-200` 会话 effect（名称 `'dsh-open-in-editor: session menu'`、`readShowMenuItems`、仅值变重挂、清理顺序 stop→dispose→清空）；`:203-226` 工作区 effect 保留。
  - `src/client/components/menu/register.ts` 仅余 `readShowMenuItems`/`readWorkspaceMenuConfig`/设置读面，类型收敛无其它调用方受影响（typecheck RC=0）。
  - `tests` diff 新增行中无新增 `it`/`describe` 用例（仅改名/等价替换/删除），无集成或回归断言越界。
  - 未修改 `tasks.md`、配置、locale、文档、共享包、host 侧或其它包。
