---
STATUS: APPROVED
TASK: 4.4
RC: 0
EVIDENCE: task-back/impl-4.4.md
---

## 变更摘要

- 评审对象：`packages/dsh-git-worktree/src/client/index.ts`、`panels/manager-modal-holder.tsx`、`menu/fork-entry-actions.ts`、`package.json`、`tests/client/client-index.spec.ts`；删除 `legacy/workspace-menu-adapter.{ts,module.css}`、`menu/fork-entry-menu.{ts,module.css}`、`tests/client/legacy-menu.spec.tsx`、`legacy-menu-fakes.ts`、`menu/fork-entry-menu.spec.tsx`；`packages/dsh-plugin-shared/README.md` 仅把 `borrowCellClasses` 使用方行改为「无 / —」以保持 shared 检查通过（新常量行留给 5.1）；`.kiro/steering/roadmap.md` 修改时间为 01:15（实现前上游上下文，非本任务改动）。
- 组合根以 `ctx.get?.('contextMenus')` 可选读取并结构化判空（对象且含 `register`/`notify` 函数）；`inject` 数组未加入 `contextMenus`；服务存在时在 `ctx.effect` 注册图标槽（单次 `registerContextMenuIcons`）、工作区贡献 effect、分叉贡献 effect；服务缺失/残缺时跳过三者，字典、服务出口、设置卡、徽章、hero 武装、holder 照常。
- 两个贡献 effect 均按对应开关先 `disposeContribution?.()` 再按新状态注册，`scope.subscribe` 变化重挂，清理时停止订阅并幂等注销（重复调用只触发一次宿主 disposer）；管理弹窗 `openManagerFor` 去除了 Escape 派发，holder 仅保留 `openFor` 条件 Modal，移除 Toast 状态/props/渲染；分叉与工作区动作分别委托 `registerForkEntryContribution` / `registerWorkspaceMenuContribution`。
- 包清单 `dsh.client.inject` 仅增加 `@deepseek-ai/dsh-client-ui-context-menu`，无依赖版本条目变化；`fork-entry-actions.ts` 仅注释改指新贡献文件。
- 测试更新为 fake `contextMenus` 驱动：服务存在/缺失（含 null、空对象、缺 register/notify 残缺）、图标槽注册 2 key、贡献 id/target/order、开关关→开→关→重开与 dispose 幂等、动作经贡献执行及失败经 `notify`、探针槽/Toast 负向断言；保留既有 `// degrade: git-worktree-ui-workspace` 标记。
- 结论：实现与 design 的 PluginWiring（git-worktree）、GitWorktreeWorkspaceContribution、GitWorktreeForkContribution、GitWorktreeIconRegister、系统流程「贡献注册与开关生命周期」「会话头分叉入口解析」、File Structure Plan 及需求 3.3–3.6、4.5–4.7、5.4、5.5、6.2、7.3、8.5 一致，批准。

## 证据明细

- 新鲜度：改动文件最后修改时间均早于 `task-back/impl-4.4.log`（12:51:05）；日志终验段 `typecheck` RC=0，`test` RC=0（44 文件 / 891 条通过），`check-repo slots` / `shared` RC=0，`oxfmt --check` / `oxlint` RC=0。
- 评审者独立复查：`pnpm -C packages/dsh-git-worktree typecheck` RC=0；`node scripts/check-repo.mjs slots` RC=0；`node scripts/check-repo.mjs shared` RC=0；改动 TS/TSX `oxfmt --check` RC=0、`oxlint --config .oxlintrc.json` RC=0。全包 test 未重跑（复用新鲜落盘证据，无代码改动）。
- 占位标记/密钥：改动文件无 `TBD`/`TODO`/`FIXME`/`HACK`/`XXX`，无密钥/token/凭据字面量。
- RED 证据：`task-back/impl-4.4.log` 第 1–438 行记录 `test` RC=1（20 failed / 871 passed，失败均为新贡献 effect 标签缺失等与验收相关断言），第 439–446 行为旧测试引用已删模块的 typecheck 中间态，最终复绿，证据有效。
- 残留检索：`packages/dsh-git-worktree/{src,tests,package.json}` 中 `workspace-menu-adapter`、`fork-entry-menu.ts`、`ForkEntrySessionProbe`、`currentHeaderSessionId`、`showToast`、`mountForkEntryMenu`、`installWorktreeWorkspaceMenu`、`officialT`、`data-dsh-git-worktree-ws`、`borrowCellClasses` 仅剩测试负向断言 `fork-entry-session-probe` 与 `CONVERSATION_SESSION_HEADER_UTILITIES_SLOT` 未注册断言；`packages/dsh-git-worktree/README.md:102` 旧注入描述按 tasks 6.2 文档收口承接；生产代码无旧菜单 DOM 注入、aria 反查、文案判别或类名借用（`MutationObserver` 仅存于范围外的 `legacy/hero-arming-injection.ts`）。
- 边界遵守：改动落在 PluginWiring / GitWorktreeWorkspaceContribution / GitWorktreeForkContribution / GitWorktreeIconRegister 范围；`dsh-plugin-shared/README.md` 单行为消费方删除后的共享检查必要同步，已披露且不替代 5.1 收口；未改宿主、未保留 DOM 回退、未改配置开关语义与文案。
- 测试质量：断言覆盖服务存在/缺失两路、开关生命周期与重复注销、动作经贡献执行与 notify 回退、图标槽 key 集合、旧探针/Toast 不再出现；移除实现即失败；不再依赖旧 DOM 夹具。
- 非阻塞备注：`src/client/i18n/index.ts:197` 仍有旧「DOM aria-label 与可见文本同源」口径注释（未在本任务边界内，建议 6.2 文档收口顺带清理）；`tests/stubs/ui-primitives.ts` 的 Toast 替身已无业务引用，属宿主原语替身面，非旧接线。
- 本次评审 model：deepseek-v4.1-flash；reasoning_effort：未随派发提供。
