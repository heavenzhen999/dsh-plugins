---
VERDICT: APPROVED
TASK: 4.1
RC: 0
EVIDENCE: task-back/review-4.1.md
---

## 评审摘要

- 增量复评结论：上一轮两处阻塞已按 REMEDIATION 修正，口径与实现事实源一致，其余 DocsSet 改动保持不变；复评通过（APPROVED）。
- 阻塞 1 已解除：`docs/limits/open-in-editor.md:24-25` 与 `docs/projects/internal-contracts/open-in-editor.md:103-106` 现写明「形状不全时仍注入恒返回 `undefined` 的 `sessionCwd` 回调、不传 `sessionsSource`（observe 仅含 locale 源）；注入存在时 `readSessionCwd` 不回读模块内注册表；路径仅 worktree 命中可用、否则为 `null`，菜单仍可注册、贡献返回空数组」。与 `src/client/index.ts:147-160`（恒注入 `sessionCwd: (id) => sessionList?.getSnapshot()?.byId?.[id]?.cwd`）、`session-path.ts:103-112`（注入存在即不回读 `registry`）、`design.md:487/541` 逐项一致。
- 阻塞 2 已解除：`docs/projects/internal-contracts/open-in-editor.md:90` 现写明「注销后 `resolve` 返回空；中止以 `AbortError` 拒绝、不产出动作」，与 `session-menu-contribution.ts:84/87/91`（`signal.throwIfAborted()`）及 `session-menu-contribution.spec.ts:627-668`（断言 `AbortError` 拒绝）一致。
- 其余复核维持首轮结论：10 个 DocsSet 文件边界内（加 `task-back/impl-4.1.md`）；双目标 id/order、设置文案、官方共存与手动停用、历史 profile 停用行人工处理、旧槽/Seat/「覆盖官方」清理、共享使用方清单、能力降级行号（`:155`/`:169` 与登记表 192/193 行一致）均正确；未改生产源码/配置/测试/版本号/旧 spec 产物。
- FYI（非阻塞）：`docs/standards/05-测试与能力降级.md` 登记表无「说明」列，design 的「与说明」无对应载体，行号已校准；`docs/todo/20261126-配置聚合待迁移.md` 与未跟踪构建产物 `packages/dsh-open-in-editor/lib/types/**/open-in-app-menu-seat.d.ts` 属 DocsSet 外残留。

## 证据明细

- 整改后独立复跑（本 worktree）：
  - `node scripts/check/r-docs/index.mjs` → RC=0，`check:docs通过（扫描 12 项）`
  - `node scripts/check/r-pkg/index.mjs` → RC=0，`check:pkg通过（扫描 25 项）`
  - `node scripts/check/r-repo/index.mjs` → RC=0，`check:repo通过（扫描 6 项）`
  - `pnpm exec oxfmt --check` → RC=0（1066 文件，全部格式正确）
  - 占位符 grep（`TBD|TODO|FIXME|HACK|XXX`）于两份整改文档 CLEAN；`git diff --name-only` 仍仅列 10 个 DocsSet 文件。
- 整改差异核对（`git diff`）：
  - `docs/limits/open-in-editor.md`：`会话工作区路径与会话菜单观察源` 条（24-25 行）改为「同一会话列表源（形状有效时）作为 `sessionsSource`」「仍注入 `sessionCwd` 但其回调恒返回 `undefined`（注入存在时不回读模块内注册表）」「路径只有 `worktreeSessionLookup` 命中可用、否则 `null`，贡献返回空数组、菜单不出现」；其余段与首轮一致。
  - `docs/projects/internal-contracts/open-in-editor.md`：§5 会话菜单贡献条（90 行）改为「注销后 `resolve` 返回空；中止以 `AbortError` 拒绝、不产出动作」；工作区路径解析条（103-106 行）改为「`sessionCwd`（`sessionList?.getSnapshot()?.byId?.[sessionId]?.cwd`，`sessionList` 为结构化判空后的会话列表源）」「注入存在时以它为唯一来源（`readSessionCwd` 不回读注册表），未安装 deps 或未提供 `sessionCwd` 时回落注册表」「形状不全时 `sessionList` 为 `undefined`，仍注入恒返回 `undefined` 的 `sessionCwd` 回调且不传 `sessionsSource`；路径仅 worktree 命中可用、否则 `null`」。
- 实现事实源（只读核对，与首轮相同）：
  - `src/client/index.ts:64-77`（`sessionListOf` 结构化判空）、`:147-160`（恒调用 `setWorkspacePathDeps` 注入 `lookupWorktreePath` 与 `sessionCwd`）、`:186-191`（`sessionsSource: sessionList`、`localeSource`）。
  - `src/client/behaviors/session-path.ts:103-112`（注入存在时不回读注册表，缺失时回退；恒 resolve、异常吞并）。
  - `src/client/components/menu/session-menu-contribution.ts:20-23,57-62,84/87/91,92-125,128-151`（id/order、observe 源过滤、中止 `throwIfAborted`、动作树与幂等注销）。
  - `src/client/i18n/index.ts:126-130,163-167`（设置显示名）；`cordis.patch.yml`（仅自身 insert）；`context-menu-register.ts:23-26`（`dsh-open-in-editor.open-with`）；共享 `contracts/context-menu.ts`（`session`/`sessionHeader`/`children`）。
- 首轮通过项（复核未变）：旧口径 grep 于 DocsSet 无真实旧描述（仅共存段合法出现 `ui-open-in-app`/`disabled: true` 作为历史停用行说明）；`CONVERSATION_SESSION_HEADER_UTILITIES_SLOT` 使用方仅 `dsh-git-worktree`（消费文件 `tests/client-index.spec.ts`），`CONTEXT_MENU_ICON_SLOT` 仍含 `dsh-open-in-editor`；`docs/limits/plugin-shared.md` 已移除「会话头菜单」；`docs/standards/05-测试与能力降级.md:192-193` 行号与 `src/client/index.ts:155/169` 对应，`// degrade:` 标记位于 `session-path.spec.ts:242` 与 `client-index.spec.ts:859`；历史 profile 停用行说明同时见于包中英文 README 与 `docs/limits/open-in-editor.md`。
- 结论：无剩余阻塞发现，任务 4.1 通过。
