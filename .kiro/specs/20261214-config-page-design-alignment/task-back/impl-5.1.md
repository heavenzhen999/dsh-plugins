# impl-5.1 回执 · 实例字段草稿语义

- 任务：5.1（实例字段草稿语义）
- 特性：20261214-config-page-design-alignment
- 状态：READY_FOR_REVIEW
- 工作目录：`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-da2e0d15`
- 边界遵守：只改 `packages/dsh-cost-panel`（实例卡 / 配置卡 / 字段表 / 注册适配 / i18n 与相关 tests）；未改共享层与其它包、未改 `tasks.md`、未建提交。

## 逐项核对表

| 任务要求 | 实现 / 断言 | 位置 | 结论 |
| --- | --- | --- | --- |
| 10.1 编辑只改草稿、不写盘 | 实例名 / 限制模式 / 阈值均改为受控草稿；`D1` 断言改草稿后无 `updateInstance`、无宿主 `mutate`、无 `setCalls`，保存键转可点；`D2b` / `F1` 断言限制模式切换不调用 `postLimitMode` | `tests/client/components/settings/settings.spec.tsx`、`config-provider-card.tsx`、`cost-panel-settings-card.tsx` | 已实现并覆盖 |
| 10.2 保存一次批量写入 | 按实例聚合 `label` + 三窗口阈值后一次 `api.updateInstance(id, patch)`；`D2` 断言同实例改名 + 改阈值只写一次且 payload 合并；`D3` / `W3` / `W10` / `S1` 覆盖保存载荷与 id | 同上 | 已实现并覆盖 |
| 10.3 复位只改草稿、不写盘 | 名称 / 限制模式 / 阈值复位均只 `onResetDraft` 改草稿；`D3`、`W4` 断言复位后无写调用，保存后才写入默认值；`C7` / `C12b` / `L3` 覆盖卡片回调 | `config-provider-card.tsx`、`settings.spec.tsx`、`config-provider-card.spec.tsx` | 已实现并覆盖 |
| 10.4 越界 / 空草稿拒绝提交并保留已保存值、行内提示、恢复默认可点 | `D4` 覆盖越界与空草稿：行内 `role=status` 非法提示、保存禁用、点击不写、恢复默认可点并回默认；`W4` 覆盖空草稿拒交与随后复位保存 | `config-provider-card.tsx`、`cost-panel-settings-card.tsx`、`settings.spec.tsx` | 已实现并覆盖 |
| 10.5 离开页面草稿失效 | 草稿状态仅存于卡片 React state；`D5` 卸载重挂后恢复已保存值且无写调用 | `config-provider-card.tsx`、`cost-panel-settings-card.tsx`、`settings.spec.tsx` | 已实现并覆盖 |
| 10.6 保存失败保留草稿并显示原因码 | `D6` 断言失败后草稿保留、行内 `role=alert` 显示 `保存失败：<code>`、可重试成功；`S3` 覆盖改名失败；`F2` 覆盖限制模式失败且不取新结论 | `i18n/index.ts`、`cost-panel-settings-card.tsx`、`settings.spec.tsx` | 已实现并覆盖 |

## RED → GREEN

- RED：先写 `需求 10` 的 D1–D6 七条断言，首跑 **6 failed / 1 passed**（旧实现编辑即写盘、无草稿语义、无错误原因码）；日志：`task-back/red-5.1.log`。
- GREEN：实现受控草稿状态、保存聚合、复位桥与失败原因码后，D1–D6 全部通过；全包 **83 files / 1860 tests passed**；日志：`task-back/test-5.1.log`。

## 改动

| 文件 | 改动 |
| --- | --- |
| `src/client/components/settings/instance-draft.ts`（新增） | `InstanceDraftState` / `InstanceDraftEntry` / `InstanceDraftField` 草稿状态，阈值文本校验与 `InstanceDraftControl` 保存桥 |
| `src/client/components/settings/config-provider-card.tsx` | 实例卡字段改为受控草稿 props：名称 / 限制模式 / 阈值编辑只回调草稿，复位只回调 `onResetDraft`；非法草稿行走共享 `SettingsFieldRow` 行内提示；空数字草稿用不可见占位让共享复位键保持可点，编辑时剥离占位 |
| `src/client/components/settings/cost-panel-settings-card.tsx` | 卡片级草稿编辑 / 复位 / 清理；按实例聚合保存 patch 与限制模式写入；保存成功后更新本地已保存投影、失败保留草稿并给行内原因；通过隐藏标记字段把卡片级脏 / 非法态送入宿主表单模型 |
| `src/client/components/settings/config-fields.ts` | 注册字段表增加不落盘的 `__instanceDraft` 标记字段，供宿主表单统一控制保存按钮与失败态 |
| `src/client/components/settings/register.ts` | 保留共享 `registerBundleConfigPage` 注册入口；包装 `configForms` scope，在宿主写路径中剥离标记字段并触发卡片草稿批量保存 |
| `src/client/i18n/index.ts` | 新增 `instanceUpdateFailed` 中英文案（`保存失败：{code}` / `Save failed: {code}`） |
| `tests/client/components/settings/settings.spec.tsx` | 新增需求 10 的 D1–D6；旧 W / S / F 用例改为新保存语义（编辑草稿、点保存再写、保留草稿与失败原因） |
| `tests/client/components/settings/config-provider-card.spec.tsx` | 卡片回调契约改为草稿回调；C11 / C12 / C12b / L3 / L4 等改为断言只回调不写盘、非法草稿提示 |
| `tests/client/channel-label-display.spec.tsx` | 适配卡片新 props |
| `tests/client/i18n/copy-audit.spec.ts` | 字典分母读数 94 → 95（新增错误文案键） |

## 验证命令

| 命令 | RC | 摘要 | 日志 |
| --- | --- | --- | --- |
| `pnpm -C packages/dsh-cost-panel exec vitest run tests/client/components/settings/settings.spec.tsx -t '需求 10\|W[3456789]\|W10\|W11\|S1\|S1b\|S3\|F1\|F2' --maxWorkers=1` | 0 | 1 file / 28 passed, 40 skipped | `task-back/focused-5.1.log` |
| `pnpm -C packages/dsh-cost-panel test` | 0 | 83 files / 1860 tests passed | `task-back/test-5.1.log` |
| `pnpm -C packages/dsh-cost-panel typecheck` | 0 | 通过 | `task-back/typecheck-5.1.log` |
| `pnpm exec oxfmt --check packages scripts` | 0 | 通过 | `task-back/oxfmt-check-5.1.log` |
| `node scripts/check-repo.mjs` | 0 | check:repo通过（扫描 25 段 / 9 包） | `task-back/gate-5.1.log` |

## 需求与设计核对

- 需求 10.1–10.6 全部由 D1–D6 与旧用例改写后的 W / S / F 断言覆盖。
- 设计核对：`requirements.md` 需求 10；`design.md` 实例卡草稿语义与保存流；`tasks.md` 5.1 指定 `config-provider-card.tsx` 的受控 `InstanceDraftState` 与保存/复位/失败语义。

## Status Report
- STATUS: READY_FOR_REVIEW
- TASK: 5.1
- TASK_BRIEF: 实现成本面板实例字段的卡片级草稿语义与保存/复位/失败/离开页面行为
- FILES_CHANGED: packages/dsh-cost-panel/src/client/components/settings/instance-draft.ts, config-provider-card.tsx, cost-panel-settings-card.tsx, config-fields.ts, register.ts, packages/dsh-cost-panel/src/client/i18n/index.ts, packages/dsh-cost-panel/tests/client/components/settings/settings.spec.tsx, config-provider-card.spec.tsx, packages/dsh-cost-panel/tests/client/channel-label-display.spec.tsx, packages/dsh-cost-panel/tests/client/i18n/copy-audit.spec.ts
- REQUIREMENTS_CHECKED: 10.1, 10.2, 10.3, 10.4, 10.5, 10.6
- DESIGN_CHECKED: 实例卡草稿语义 / 保存流 / 字段投影
- RED_PHASE_OUTPUT: `需求 10` 新增 7 条断言首跑 6 failed / 1 passed（旧行为无草稿语义）；日志 `task-back/red-5.1.log`
- TESTS_RUN: focused 1 file/28 passed；pnpm -C packages/dsh-cost-panel test 83 files/1860 passed；typecheck RC=0；oxfmt --check RC=0；check-repo RC=0
- CONCERNS: 无功能阻塞；空数字草稿为保持共享复位键可点使用不可见占位并在编辑时剥离
- EVIDENCE: .kiro/specs/20261214-config-page-design-alignment/task-back/impl-5.1.md
