---
STATUS: DONE
TASK: 4.2
RC: 0
EVIDENCE: task-back/impl-4.2.log
---

## 变更摘要

- 新增 `packages/dsh-git-worktree/src/client/components/menu/workspace-menu-contribution.ts`：`workspace` 目标贡献 `id: 'dsh-git-worktree.workspace-manage'`、`order: 500`（宿主 rename 100 / delete 300 之后），`resolve` 返回单动作 `id: 'manage'`、文案 `t('menuWorktreeManage')`、图标 key `WORKSPACE_MANAGE_MENU_ICON_KEY`（`dsh-git-worktree.workspace-manage`）。
- 动作 `run` 以捕获的 `workspaceId` / `path` / `displayTitle` 调 `onManage({ workspaceId, path, title: displayTitle })`，不派发 Escape 键盘事件；异常以拒绝交给宿主反馈；注销或取消后旧动作不执行；注销函数幂等；`observe` 可选带 locale 源。
- 新增 `packages/dsh-git-worktree/tests/client/components/menu/workspace-menu-contribution.spec.ts`（10 条）：固定 id/target/order、中英文案与图标 key、locale 源、取消信号、管理回调参数与无 Escape 派发、异常拒绝、其它贡献不受影响、注销后不可解析且旧动作不执行。
- 行为类任务按 Feature Flag Protocol：临时默认 OFF 开关验证 RED→GREEN 后已移除；`check-repo shared` 首轮报注销函数与 open-editor 逐字相同（`R-2-CM-SHARE-1`），已改为单条 `if (!disposed)` 守卫形态消除重复并复验通过。
- 未改组合根接线、图标组件/注册助手、会话头分叉贡献、旧 DOM 注入/探针/Toast、`tasks.md`、`packages/dsh-plugin-shared/README.md`；未创建提交。

## 证据明细

- 初始 RED test：RC=1，1 文件失败 / 0 条用例失败（模块缺失导入失败），905 条既有用例通过。
- 开关 OFF RED test：RC=1，10 条失败 / 905 条通过；开关 ON GREEN test：RC=0（45 文件 / 915 条通过）。
- 终验（R2）typecheck：RC=0，失败 0 条；test：RC=0（45 文件 / 915 条通过）。
- 终验（R2）check-repo shared：RC=0，失败 0 条；slots：RC=1，仅 1 条 4.4 承接的汇合告警，无其它违规。
- 终验（R2）oxfmt --check：RC=0，失败 0 条；oxlint：RC=0，失败 0 条。
- 完整命令与输出：`task-back/impl-4.2.log`。

model: deepseek-v4.1-flash；reasoning_effort: 未随派发提供
