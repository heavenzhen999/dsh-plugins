---
STATUS: DONE
TASK: 8.1
RC: 0
EVIDENCE: task-back/validate-full.md
---

## 变更摘要

- 仅新增验证产物 `task-back/validate-full.md` 与 `task-back/validate-full.log`；未改产品源码、测试、文档、版本、配置与 `tasks.md`，未提交。
- 在 worktree 运行一次全量测试：`pnpm -r --workspace-concurrency=1 test -- --maxWorkers=1`，RC=0；9 包 / 300 测试文件 / 5783 用例全通过，失败 0；dsh-open-in-editor 35 文件 / 620 用例。
- 逐条建立 26 条需求（1.1–1.4、2.1–2.8、3.1–3.4、4.1–4.6、5.1–5.4）的实现位/测试位覆盖矩阵，未满足需求 ID：无。
- 跨任务一致性核对：路由清单、35 项名册、两开关配置、默认项服务端持久化/降级、图标内联/无独立路由、版本 0.18.0 lockstep 在实现/测试/文档三处一致。
- 设计端到端对齐：design.md 组件/契约/系统流/删除文件均在代码中有落点（EditorCatalog、Locator fixed、LastOpenedStore、EditorsRoute、OpenEditorRoute、editors-api、EditorIcon/EditorMenuIcon、context-menu-register、OpenInAppMenu、WorkspaceMenuContribution、Config/SettingsCard/i18n、组合根）。
- 结论：`GO`（旁证：7.2 静态门禁 RC=0、7.3 真实宿主冒烟 GO，均不替代本次全量结果）。

## 证据明细

- 全量命令与结果：`pnpm -r --workspace-concurrency=1 test -- --maxWorkers=1` → RC=0，失败数 0（300 文件 / 5783 用例）。
- 原始日志：`task-back/validate-full.log`（783 行，`.log` 保持不跟踪）；报告：`task-back/validate-full.md`（首行 `RC=0 失败清单=无`，末行 `0`）。
- 覆盖矩阵结论：26/26 满足；未满足需求 ID：无。
- 未运行 `pnpm check:all` / typecheck / build / smoke（避免重复静态门禁与冒烟；由 7.2/7.3 既有证据旁证）。
- dsh-open-in-editor 包级分项：35 测试文件 / 620 用例通过，失败 0。
- 未触碰 `tasks.md`、未创建提交；工作区除本任务证据文件外无改动。
