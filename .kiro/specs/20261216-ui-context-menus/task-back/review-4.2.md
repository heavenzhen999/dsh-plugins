---
STATUS: APPROVED
TASK: 4.2
RC: 0
EVIDENCE: task-back/impl-4.2.md
---

## 变更摘要

- 评审对象：未提交的工作区改动 `packages/dsh-git-worktree/src/client/components/menu/workspace-menu-contribution.ts`、`packages/dsh-git-worktree/tests/client/components/menu/workspace-menu-contribution.spec.ts`（其余未跟踪 spec 目录与 `.kiro/steering/roadmap.md` 属上游上下文，非本任务改动）。
- 实现注册 `workspace` 目标贡献：id `dsh-git-worktree.workspace-manage`、order 500（宿主 rename 100 / delete 300 之后），resolve 返回单动作 `manage`（label `t('menuWorktreeManage')`，icon key `dsh-git-worktree.workspace-manage`）。
- `run` 以捕获的 `workspaceId` / `path` / `displayTitle` 调 `onManage({ workspaceId, path, title })`；不派发 Escape；不吞异常，由宿主接收拒绝；注销或信号取消后旧动作不执行；注销函数幂等。
- 新增 10 条测试覆盖固定 id/target/order、中英文案（Worktree 管理 / Worktree Manager）、图标 key、locale observe、AbortError、回调参数、无 keydown Escape、异常拒绝、其它贡献隔离、注销后不可解析与旧动作不执行。
- 未改 tasks.md、组合根接线（4.4）、图标组件与注册助手（4.1）、会话头分叉贡献（4.3），未创建提交。
- 结论：实现与 design `GitWorktreeWorkspaceContribution` 一致，需求 3.1、3.2、5.1–5.5、6.4 由具体可观察行为与测试覆盖，批准。

## 证据明细

- 机械验证（评审者本地实跑，worktree 内）：
  - `pnpm -C packages/dsh-git-worktree typecheck` → RC=0。
  - `pnpm -C packages/dsh-git-worktree test` → RC=0，45 文件 / 915 条通过（含新增 10 条）。
  - `node scripts/check-repo.mjs shared` → RC=0（9 包扫描通过）。
  - `node scripts/check-repo.mjs slots` → RC=1，仅 `context-menu-register.ts:56 R-1-CL-SLOT-2` 一条，属任务 4.4 组合根接线承接。
  - `oxfmt --check` 两改动文件 → RC=0；`oxlint` 两改动文件 → RC=0（0 warnings / 0 errors）。
- 占位标记：两改动文件无 `TBD`/`TODO`/`FIXME`/`HACK`/`XXX`。
- 密钥检查：改动文件无任何密钥、token 或凭据字面量。
- 边界：改动仅落在 `_Boundary: GitWorktreeWorkspaceContribution_`（贡献模块 + 其测试）与 task-back 回执，无越界修改；`.log` 保持未跟踪。
- 边界审计：贡献只依赖共享窄契约类型、既有图标 key 常量与宿主注入的 `onManage`；不引用宿主菜单 DOM、不派发键盘事件、不跨插件持有状态，无隐藏耦合或越界协作。
- RED 证据：`task-back/impl-4.2.log` 记录初始 RED（test RC=1，新模块导入失败，905 条既有通过，第 191–213 行）与临时开关 OFF RED（RC=1，10 条失败 / 905 条通过，第 422 行起），与验收标准相关。
- requirements 对应：3.1 由 `resolve` 单动作文案/图标 key 测试证明；3.2 由 `run` 传 `{ workspaceId, path, title: displayTitle }` 给 `onManage` 证明（真实弹窗接线属 4.4）；5.1 由 `observe`/独立注册与其它贡献隔离测试、order 500 证明；5.2/5.3 由 resolve 的 `signal.throwIfAborted()` 与取消/注销后不执行证明（同步解析无陈旧异步结果）；5.4 由 disposed+aborted 守卫与注销后旧动作不执行测试证明；5.5 由 disposer 单次调用测试证明；6.4 由实现只依赖 target 与窄契约、无 DOM 判别证明。
- 测试质量：断言针对行为（文案、图标 key、回调入参、不派发 Escape、异常拒绝、注销后不可解析/不执行、重复注销只调用一次宿主 disposer），破坏实现会失败；未做搭架子式断言。
