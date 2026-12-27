---
STATUS: APPROVED
TASK: 3.3
RC: 0
EVIDENCE: task-back/review-3.3.md
---

## 变更摘要
- 核实 `src/client/index.ts`：删除旧注入导入、`SIDEBAR_WORKSPACES_ROW_MENU_SLOT` 再导出与伪槽探针；`inject` 仍为五服务且不含 `contextMenus`；字典、服务出口、session-path、设置卡、自建菜单槽与配置读取保持不变。
- `scope` 就绪后以 `ctx.get('contextMenus')` 读取一次并结构化判空（非对象或缺 `register`/`notify` 视为缺失）；存在时新增图标槽 effect（`registerContextMenuIcons` 返回 disposer）与工作区菜单 effect（双开关先注销再注册、清理停止订阅并幂等注销）；缺失时只跳过菜单贡献，前述注册照常。
- 删除 `src/client/components/workspace-menu/*`（4 文件）、`tests/client/components/menu/workspace-menu.spec.tsx`、`tests/client/components/workspace-menu/*`（2 文件）；本包 src/tests 旧伪槽、`menu-cell`、DOM/注入符号检索零命中。
- 测试改为上下文菜单接线断言（存在/缺失/残缺、id/target/order、双开关重挂、清理幂等、图标槽回收），并清理 `service.spec.ts` / `service-face.spec.tsx` 旧引用。
- `package.json` 仅 `dsh.client.inject` 增加 `@deepseek-ai/dsh-client-ui-context-menu`，无依赖版本条目；共享 README 三行导出使用方清单同步以通过 shared 门禁（共享导出面与 `menu-cell`/伪槽未动，属 5.1）。
- 独立复跑：typecheck RC=0；test RC=0（34 files / 587 passed）；`check-repo shared` RC=0、`slots` RC=0；改动文件 oxfmt/oxlint RC=0。
- RED 证据在 `task-back/impl-3.3.log` 可核实（7 failed / 580 passed）；无 TBD/TODO/FIXME 与密钥；边界内改动，无残留 DOM 回退。
- model: deepseek-v4.1-flash；reasoning_effort: 未随派发提供。

## 证据明细
- `git diff HEAD`：14 个跟踪文件（`src/client/index.ts`、`package.json`、4 个源目录删除、3 个测试文件修改、3 个测试/夹具删除、`packages/dsh-plugin-shared/README.md`）；`roadmap.md` 为既有未提交改动，非本任务产出。
- `packages/dsh-open-in-editor/src/client/index.ts`：`contextMenusOf`（64–69）、`localeSourceOf`/`localeTranslateOf`（77–107）、`contextMenuSlotsOf`（110–112）；`apply` 157 行读取、178 行缺失早退（位于 160 行自建菜单 effect 之后，自建槽在缺服务时照常注册）、181 行图标槽 effect、184–204 行贡献 effect。
- 宿主契约核对：`node_modules` 中 `@deepseek-ai/dsh-client-locale` 类型含 `getSnapshot`/`subscribe`/`bind`，适配面与真实服务一致；`ContextMenusLike` 含 `register`/`notify`。
- `packages/dsh-open-in-editor/tests/client/client-index.spec.ts`「· 上下文菜单服务接线」5 条：读取一次与贡献注册、图标 slot 注入与 disposer 回收、双开关关闭/重开、清理停订阅且重复清理不抛、服务缺失/残缺时 injectCalls 仅 `[PLUGINS_BUNDLE_CONFIG_SLOT, CONVERSATION_SESSION_HEADER_UTILITIES_SLOT]` 且 effect 5 个、服务出口照常。
- `pnpm -C packages/dsh-open-in-editor typecheck`：RC=0。
- `pnpm -C packages/dsh-open-in-editor test`：RC=0，34 files / 587 tests passed。
- `node scripts/check-repo.mjs shared`：RC=0；`node scripts/check-repo.mjs slots`：RC=0。
- `oxfmt --check`（改动文件）RC=0；`oxlint`（改动 ts/tsx）RC=0，0 warnings / 0 errors。
- 残留检索（本包 src/tests，排除 gitignored `lib/`）：`SIDEBAR_WORKSPACES_ROW_MENU_SLOT|menu-cell|borrowCellClasses|OfficialCellClasses|classToken|installWorkspaceMenuInjection|nativeSlotPresent|subscribeNativeSlot|row-menu|visibleWorkspaceItems|MutationObserver|document.body|createRoot` 零命中；`open-in-app-menu.tsx` 的 `data-menu-side`/`aria-label` 属需求 7.1 保留的自建会话头菜单，非旧注入。
- 删除确认：`src/client/components/workspace-menu/`、`tests/client/components/workspace-menu/`、`tests/client/components/menu/workspace-menu.spec.tsx` 均不存在。
- 遗留说明（非阻塞）：gitignored 的 `packages/dsh-open-in-editor/lib/types/client/workspace-menu/*.d.ts` 与 `lib/types/client/index.d.ts` 仍见旧声明，属增量构建产物残留、非源码引用；`contextMenusOf` 同时要求 `notify` 为函数，较 design「缺 register → undefined」更严格但更安全。
