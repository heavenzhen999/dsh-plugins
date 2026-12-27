---
VERDICT: APPROVED
TASK: 3.3
RC: 0
EVIDENCE: task-back/impl-3.3.log、task-back/impl-3.3-red.log（本次独立复核输出：/tmp/rv33-tc.log、/tmp/rv33-test.log、/tmp/rv33-lint.log、/tmp/rv33-degrade.log）
---

## Review Verdict
- VERDICT: APPROVED
- TASK: 3.3
- MECHANICAL_RESULTS:
  - Tests: PASS（独立复核 `vitest run` 4 个受影响文件 `--maxWorkers=1` → RC=0，4 files / 156 tests；全量证据取 `task-back/impl-3.3.log`：45 files / 912 tests RC=0，按派发要求未重跑全量）
  - TBD/TODO grep: CLEAN（三个源码文件零命中）
  - Secrets grep: CLEAN（api_key/secret/password/token 赋值模式零命中）
  - Static checks: PASS（`pnpm -C packages/dsh-git-worktree typecheck` 独立复核 RC=0；`oxlint --deny-warnings` 作用域本包 RC=0）
  - Boundary: WITHIN（`src/client/index.ts`、`src/client/components/menu/fork-entry-actions.ts`、`src/client/components/menu/fork-entry-contribution.ts` 三个源码文件 + 四个对应测试，全部落在 PluginWiring / ForkEntryActions / 前置 ForkEntryContribution 内）
  - Boundary audit: CLEAN（无跨边界协作、无新增隐藏依赖；前置贡献只改构造入参，`contextMenus.notify` 适配器、resolve、开关注册逐字未动）
  - RED phase: VERIFIED（`task-back/impl-3.3-red.log`：typecheck RC=2 且错误全部指向旧契约（`SessionsServiceLite.create` 仍必需、上下文无 `uiWorkspace`）；`client-index.spec.ts` 4 failed / 76 passed，失败点正是 A3 旧 `current` 优先、缝 4/6 未调用 `uiWorkspace.openSession`、缝 5 未调用 `openWorkspace`）
- FINDINGS:
  1. FYI — 独立执行 `node scripts/check-repo.mjs degrade`：RC=1，恰好 2 处 `R-2-CM-DEGRADE-2`，均由本任务移除 ui-workspace 路线引起（登记行 `docs/standards/2-common-能力降级.md:77` 的代码位置已无读取口 + 标记缺失）。该行号（`src/client/index.ts:266`、`:554`）现已硬失效，按任务 4.1 文本「删除 `git-worktree-ui-workspace` 行 / 复核实际行号并跑 degrade」承接，属计划内中间态，不构成本任务缺口。
  2. FYI — 需求 5.4 的零命中只覆盖 `src` 与 `tests`（实测 `list.current`、`ISessions.open`、`sessions.create`、`reuseOrCreateBlank`、`git-worktree-ui-workspace` 均为 0）；文档面仍有 3/2/23/4/1 处命中，由 4.1 就地改写，不在本任务边界。
  3. FYI — 删除 `reuseOrCreateBlank` 后 `ForkEntryActionsDeps.workspaces.list.getSnapshot().archivedSessionIds` 已无消费者（仅类型声明与组合根适配处的形状保留）；design 421 契约仍显式列出该字段，故按 design 保留是正确取舍，清理由 design 侧同批决定，不计缺陷。
- SUMMARY: 会话路线已收敛为 rc.2 单一路线（当前会话只读 `retainedBy.mainView > 0` 首行，导航只经必需 `uiWorkspace`），`forkNewSession` 恒走 `openWorkspace`、`forkSession` 恒经传入 `openSession`，旧字段/旧方法/退化创建路线及其专用夹具零残留，独立复核 typecheck、受影响测试、静态检查与边界审计均绿。

## 独立复核记录
- 真实 diff（未提交工作区，非实现者口头报告）：`git diff --stat` 7 文件，+90/−171；`index.ts` 逐行核对 `SessionListSnapshot` 去 `current`、`currentSessionIdOf` 只剩 `retainedBy.mainView > 0` 的 `Object.entries(byId).find` 单分支、`SessionsServiceLite` 去 `create`、`UiWorkspaceLite.openSession` 转必需、`WorktreeClientContext.uiWorkspace` 必需、`openSession` 只剩 `ctx.uiWorkspace.openSession(id)`、分叉贡献构造改传 `ctx.uiWorkspace`——与 design 240/407-408/443-448/457 及任务 57-61 行逐条对应。
- `inject` 清单未变且含 `uiWorkspace`（design 457 的「inject 列表不变」要求满足），测试 `client-index.spec.ts:292-296`、`:1131-1133` 双处断言；跨包消费者检索（`ForkEntryActionsDeps` / `WorktreeClientContext` / `createForkEntryActions`）在本包之外零命中，必需字段收紧不波及他包。
- 判别力抽查：`client-index.spec.ts:1277-1293`（缝 6）把 `ctx.get` 对该服务置空后仍断言 `uiWorkspace.openSession` 被调用且旧 `sessions.open` 零调用——若回退分支被重新引入必红；`:1335-1345`（A3）保留 `current: 's2'` 却期望 `s1`，旧字段一旦被读即红。`fork-entry-actions.spec.ts:276-294` 用同一 deps 挂 `create`/`open` 探针跑成功/静默放弃/失败三段，零触达断言有效；`uiWorkspace?:` 仅存在于测试的 `makeDeps` 选项包（默认补齐 stub），不构成契约可选。
- 保留项核实：`// degrade: git-worktree-context-menus`（`client-index.spec.ts:1683`，紧随其后用例存在）、`// degrade: git-worktree-open-in-editor-menu`（`manager-modal.spec.tsx`，本任务未触碰）仍在位；`git-worktree-ui-workspace` 标记与用例已删（任务 61 行要求）。
- 8.2 无回归面：本 diff 未改徽章/`/worktree` 命令/工具/`worktreeSessionLookup` 服务出口/任何 host 端点；分叉提示仍走前置 `contextMenus.notify`，`src/client/menu` 内 `toast/Toast` 零命中（需求 4.1/4.2/4.4 文案键与回调未动）。
- 证据新鲜度：`impl-3.3.log`（02:11）晚于最后一次源码改动，满足「证据产生于当前代码状态之后」，故不重跑全量；本次仅补跑 typecheck 与受影响 4 文件（单 CPU）。
