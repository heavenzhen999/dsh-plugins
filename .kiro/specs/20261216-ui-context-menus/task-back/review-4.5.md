---
STATUS: APPROVED
TASK: 4.5
RC: 0
EVIDENCE: task-back/impl-4.5.md
---

## 变更摘要

- 评审对象：未提交改动（两个贡献源码 +1/+2 行、`tests/client/client-index.spec.ts`、`tests/client/components/menu/fork-entry-contribution.spec.ts`、`tests/client/components/menu/workspace-menu-contribution.spec.ts`、`tests/client/components/panels/manager-modal.spec.tsx`）；`.kiro/steering/roadmap.md` 修改时间为 01:15（实现前上游改动，非本任务）；`impl-4.5.md` / `impl-4.5.log` 落盘齐全且 RC=0 一致。
- 生产改动在 `_Boundary:_` 内（GitWorktreeWorkspaceContribution / GitWorktreeForkContribution）：注销后 `resolve` 早退 `[]`，分叉贡献在异步查询返回后再次检查 `disposed`，延续既有 `signal.throwIfAborted()` 与 `run` 内 `disposed || signal.aborted` 守卫。
- 新增测试覆盖：注销后在飞查询结果不产出动作且不再触发查询、注销后 resolve 不产出动作、严格宿主（重复 id 抛错）下双开关 3 次往返切换不抛错且最终注册有序、清理后订阅归零且不再重挂、服务存在时徽章/hero 武装/设置卡/holder 照常、工作区贡献经 `apply` 打开对应路径弹窗、holder props 无 toast 通道与 DOM 无 ui-toast、ManagerModalHolder 空/非空/关闭全程无 ui-toast。
- 降级用例位于 `client-index.spec.ts` 并带 `// degrade: git-worktree-context-menus` 标记：服务缺失不抛错、不注册三 effect、不注入菜单 DOM，字典/服务出口/设置卡/徽章/hero/holder 照常且清理幂等；`degrade` 门禁未绿仅因登记行由 6.1 承接（符合任务分工）。
- 需求逐条核对：3.1/3.2（resolve 文案图标 + 经 apply 开弹窗）、3.3/3.4（开关关不注册、重开重挂）、3.5（降级用例）、3.6（卸载/关闭摘除、订阅与控件清理）、4.1（两行顺序/文案/图标 key）、4.2（null 空列表）、4.3（fork-new 流程 + notify 成功/失败）、4.4（fork-current 流程 + 失败 notify）、4.5/4.6（开关门控与重挂）、4.7（卸载清理、旧动作不执行）、6.5（旧注入测试已去、改断言注册/解析与动作）、8.3（包级类型检查与测试 RC=0）。
- 结论：实现、测试与 design 的 Testing Strategy、PluginWiring（git-worktree）、两个贡献组件、System Flows、Requirements Traceability 一致，批准。

## 证据明细

- 评审者独立复查：`pnpm -C packages/dsh-git-worktree typecheck` RC=0；`pnpm -C packages/dsh-git-worktree test` RC=0（44 文件 / 901 条通过）；`node scripts/check-repo.mjs slots` RC=0；`shared` RC=0；6 个改动文件 `oxfmt --check` RC=0、`oxlint --config .oxlintrc.json` RC=0（0 warnings / 0 errors）。
- 占位标记 grep（TBD/TODO/FIXME/HACK/XXX）：0 命中；凭据/密钥 grep：仅既有测试标题中「danger token」字样，无凭据。
- `node scripts/check-repo.mjs degrade` RC=1，仅两处未登记（当前包 `git-worktree-context-menus` 与 open-in-editor 对应行），登记表由任务 6.1 承接，不属 4.5 验收命令。
- 旧注入残留：`menu-cell` / `borrowCellClasses` / `SIDEBAR_WORKSPACES_ROW_MENU_SLOT` / `data-dsh-git-worktree-ws` 在 `src/` 零命中，`tests/` 仅剩降级负向断言；`tests/client/legacy-menu.spec.tsx` 与注入夹具已不存在；hero 注入为设计明示保留项。
- `impl-4.5.log` 记录 RED（RC=1，3 failed / 25 passed）、修复后定向 RC=0（4 文件 / 158 条）、typecheck RC=0、全包 test RC=0、slots/shared RC=0、fmt/lint RC=0，与 `impl-4.5.md` 首段 RC=0 一致。

model: deepseek-v4.1-flash；reasoning_effort: 未随派发提供
