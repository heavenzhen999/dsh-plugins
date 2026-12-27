---
STATUS: DONE
TASK: 3.2
RC: 0
EVIDENCE: task-back/impl-3.2.log
---

## 变更摘要

- 新增 `packages/dsh-open-in-editor/src/client/components/menu/editor-failure.ts`：`openEditorFailureText(cause, t)` 复用共享 `openErrorMessage`；自建打开菜单改为复用该助手（行为不变）。
- 新增 `packages/dsh-open-in-editor/src/client/components/menu/workspace-menu-contribution.ts`：`registerWorkspaceMenuContribution` 注册 id `dsh-open-in-editor.workspace`、目标 `workspace`、order 400；`resolve` 按可见编辑器（名册顺序、同组去重）生成 `editor:<id>` 动作并末尾追加 `copy-path`，默认编辑器用默认图标 key 变体表达，`observe` 返回 locale 可观察源。
- 编辑器动作 `run` 仅在打开成功后 `writeRememberedApp`；失败经 `contextMenus.notify` 呈现映射后的本地化文案并正常结束；同编辑器在飞期间忽略重复执行；取消或注销后不执行动作。
- 复制动作 `run` 写入工作区绝对路径，返回 `false` 或抛错时以拒绝触发宿主 `failureLabel` 提示。
- 新增 `packages/dsh-open-in-editor/tests/client/components/menu/workspace-menu-contribution.spec.ts`（22 条），覆盖注册、动作 id/顺序/文案/图标 key、默认回落、探测失败/空表、取消与最新解析、locale 重解析、打开/复制成功与失败、在飞保护与注销。
- 按 Feature Flag Protocol 临时默认 OFF 开关验证 RED→GREEN 后已移除；未改组合根、图标组件/注册助手、既有菜单组件行为、`tasks.md`；未创建提交。

## 证据明细

- typecheck：RC=0，失败 0 条。
- test：最终 RC=0，失败 0 条（36 文件 / 668 条通过）；历史 RED：初始 RC=1（新模块导入失败，失败 1 文件）；开关 OFF RC=1（22 失败 / 646 通过）；开关 ON 修订期望后 RC=0；摘除开关后 RC=0（36 文件 / 668 条通过）。
- check-repo shared：RC=0，失败 0 条。
- check-repo slots：RC=1，失败 1 条（`context-menu-register.ts:66` 3.3 承接的汇合告警，无本任务新增违规）。
- oxfmt --check / oxlint：RC=0，失败 0 条。
- 完整命令与输出见 `task-back/impl-3.2.log`。

model: deepseek-v4.1-flash；reasoning_effort: 未随派发提供
