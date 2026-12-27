---
STATUS: DONE
TASK: 4.3
RC: 0
EVIDENCE: task-back/impl-4.3.log
---

## 变更摘要

- 新增 `packages/dsh-git-worktree/src/client/components/menu/fork-entry-contribution.ts`：注册 `sessionHeader` 目标贡献（id `dsh-git-worktree.fork-entry`、order 600），`resolve` 以捕获的 `sessionId` 与 `signal` 调用会话归属查询，等待后检查取消信号；未命中/失败/取消返回空动作列表。
- 命中时按「分叉新会话」（`fork-new`、`menuForkNew`）在前、「分叉会话」（`fork-current`、`menuForkCurrent`）在后返回两行动作，沿用分叉图标 key `dsh-git-worktree.fork`，`failureLabel` 设为 `errorForkFailed` 作异常兜底。
- 两行动作复用 `createForkEntryActions` 既有分叉流程；`showError`/`showNotice` 适配为 `contextMenus.notify(message)` / `contextMenus.notify(message, true)`，复用既有文案键，不再依赖 holder 自渲染 Toast。
- 新增 `packages/dsh-git-worktree/tests/client/components/menu/fork-entry-contribution.spec.ts`（15 条）：固定 id/target/order、注销与幂等、中英文案与图标 key/兜底文案、`sessionId` 与信号透传、命中/未命中/查询失败/取消输出、两行动作执行与成功/失败通知、注销与取消后不执行。
- 行为类任务按 Feature Flag Protocol：临时默认 OFF 开关验证 RED→GREEN 后已移除。
- 未改组合根接线、图标组件/注册助手、工作区管理贡献、旧 DOM 注入/探针/Toast 接线、`tasks.md`；未创建提交。

## 证据明细

- 初始 RED（模块缺失）：test RC=1，1 文件失败 / 0 条用例失败（915 条通过）。
- 开关 OFF RED：test RC=1，15 条失败 / 915 条通过；开关 ON GREEN：test RC=0，0 条失败（46 文件 / 930 条通过）。
- 终验：typecheck RC=0，0 条失败；test RC=0，0 条失败（46 文件 / 930 条通过）；shared RC=0，0 条失败；oxfmt --check RC=0，0 条失败；oxlint RC=0，0 条失败；slots RC=1，仅 1 条 4.4 承接的汇合告警。
- 完整命令与输出：`task-back/impl-4.3.log`。

model: deepseek-v4.1-flash；reasoning_effort: 未随派发提供
