---
STATUS: DONE
TASK: 4.5
RC: 0
EVIDENCE: task-back/impl-4.5.log
---

## 变更摘要

- 清单/组合根测试补齐：服务存在时徽章、hero 武装、设置卡、holder 照常执行；工作区贡献动作经 `apply` 打开对应路径管理弹窗；holder props 无 `toast`/`onToastDone`；服务缺失降级用例带 `// degrade: git-worktree-context-menus` 标记（不抛、不注册菜单贡献/图标槽、不注入菜单 DOM，字典/服务出口/设置卡/徽章/hero/holder 照常且清理幂等）。
- 管理弹窗测试补齐 `ManagerModalHolder`：`openFor` 空/非空渲染与关闭，全程无 `ui-toast` 自渲染 Toast，无 `role="menu"` 注入。
- 贡献测试补齐：`fork-entry-contribution` 注销后/注销期间在飞查询返回后不产出动作且不再触发查询；`workspace-menu-contribution` 注销后 resolve 不产出动作；严格宿主（重复贡献 id 抛错）下双开关多次切换重挂不抛错，卸载后订阅回收且不再重挂。
- 生产代码按 RED 结果最小修正：两个贡献在 `disposed` 后 resolve 早退返回 `[]`，分叉贡献在异步查询返回后再次检查 `disposed`，避免卸载后残留异步结果影响菜单（GitWorktreeWorkspaceContribution、GitWorktreeForkContribution 边界内）。
- 未改 `tasks.md`、`docs/standards/**` 登记表、宿主或其它包；未创建提交。

## 证据明细

- RED：定向 vitest RC=1，失败 3 条 / 通过 25 条（2 文件失败）。
- 修复后定向验证：RC=0，失败 0 条（4 文件 / 158 条通过）。
- 终验 typecheck：RC=0，失败 0 条。
- 终验 test：RC=0，失败 0 条（44 文件 / 901 条通过）。
- `node scripts/check-repo.mjs slots`：RC=0，失败 0 条；`shared`：RC=0，失败 0 条。
- 改动文件 `oxfmt --check` / `oxlint`：RC=0，0 warnings / 0 errors。
- 完整命令与输出：`task-back/impl-4.5.log`。

model: deepseek-v4.1-flash；reasoning_effort: 未随派发提供
