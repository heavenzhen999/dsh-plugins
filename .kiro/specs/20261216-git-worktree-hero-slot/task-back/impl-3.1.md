---
STATUS: DONE
TASK: 3.1
RC: 0
EVIDENCE: task-back/impl-3.1.log（RED 日志：task-back/impl-3.1-red.log）
---

## 变更摘要
- `src/client/components/panels/manager-modal-holder.tsx`：改为 `shell.overlay` 条目组件，`useSyncExternalStore(state.subscribe, state.getSnapshot)` 订阅打开态；关闭态返回 `null`，打开态渲染 `WorktreeManagerModal`（`cwd = path`、`onClose = state.close`、`OpenInAppMenu` 每渲染经 `resolveOpenInAppMenu()` 现取）；不渲染 Toast、不建 body root、不派发 Escape。
- `src/client/index.ts`：`apply` 内创建 `createManagerModalState()` 单例，`openManagerFor` 只写 `state.open(path)`；删除常驻 body root 的 holder effect（`createRoot` / `appendChild(data-dsh-git-worktree-modal)` / unmount）与 `openFor` / `renderHolder` / `closeManager`；`OpenInAppMenu` 惰性解析函数提到 apply 作用域供注入面共用。
- `src/client/index.ts`：改为受 `ctx.effect` 持有的 `ctx.slots.inject(SHELL_OVERLAY_SLOT, () => ctx.slots.register({ name: SHELL_OVERLAY_SLOT, id: 'worktree-manager-modal', order: 100, locale: NS, inject: () => ({ state, resolveOpenInAppMenu }) }, ManagerModalHolder))`，effect 标签 `dsh-git-worktree: manager modal overlay`；保留前置菜单贡献、图标槽、徽章、设置卡、字典、服务出口与 hero 注入 effect。
- 行为变更按 TDD 先 RED 后 GREEN；未引入临时开关——holder 与组合根为一次性替换，旧/新 holder API（`openFor` 与 `state`）互斥，暂留旧路径即违反「不留旧路径残留」，RED 证据为下列 14 条失败用例。
- `tests/client/components/panels/manager-modal.spec.tsx`：holder 用例改为状态源驱动——关闭态 `role="dialog"` 为 0、容器空、底层按钮点击监听命中、无 `ui-toast`；打开态出现宿主动弹、`manager-close` 关闭、再次打开恰 1 个 dialog；`OpenInAppMenu` 每渲染现取（A→B→undefined）；unmount 后无残留 portal。保留 `// degrade: git-worktree-open-in-editor-menu` 用例。
- `tests/client/client-index.spec.ts`：删除 react-dom / `createRoot` 观测与 `openFor` 断言；新增浮层槽段断言 meta（name/id/order/locale/inject 仅含 state 与惰性解析）、工作区动作经 `openManagerFor` 只写状态快照、全程零 `appendChild` 与无 `data-dsh-git-worktree-modal` body 节点 / Toast、disposer 重复调用幂等且条目回收；同步 effect 标签与注入面顺序断言。

## 证据明细
- RED（实现前）：`vitest run tests/client/client-index.spec.ts tests/client/components/panels/manager-modal.spec.tsx --maxWorkers=1` → RC=1，2 个测试文件失败 / 14 条用例失败（浮层槽 meta 与 body root 归零、holder 状态源渲染等；旧 holder 在 `props.openFor.path` 抛错），全文 `task-back/impl-3.1-red.log`。
- GREEN：`pnpm -C packages/dsh-git-worktree typecheck` → TYPECHECK_RC=0；`pnpm -C packages/dsh-git-worktree exec vitest run --maxWorkers=1`（等价包 `test` 脚本，并发压到 1）→ TEST_RC=0，46 个测试文件 / 916 条用例全通过、失败 0，全文 `task-back/impl-3.1.log`（首段 FMT_RC=0 / LINT_RC=0，中段 TYPECHECK_RC=0，末段 TEST_RC=0）。
- 附加自查：`oxfmt --check`、`oxlint --config .oxlintrc.json --deny-warnings` 对 4 个改动文件 RC=0；`TODO|FIXME|TBD` 检索零命中；`git status --short` 仅 4 个改动文件，未暂存、未提交、未改 `tasks.md`。
- 未覆盖项：`shell.overlay` 与宿主 `Modal` portal 的 z-index 相对层级属实机确认（design「ManagerModalHolder」风险项，承接 6.x 实机确认），本任务不宣称已实机验证。
