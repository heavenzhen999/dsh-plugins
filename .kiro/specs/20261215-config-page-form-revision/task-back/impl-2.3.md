---
STATUS: READY_FOR_REVIEW
TASK: 2.3
RC: 0
EVIDENCE: task-back/impl-2.3.log
---

## 变更摘要

- `plugin-config-page.tsx` 导出内部类型 `SavePreparation`（`proceed` + 可选 `edits`）与 `SavePreparer`，`PluginConfigPageProps` 增加可选 `prepareSave`。
- `FormConfigPage` 的 `onSave`：缺省 `prepareSave` 时仍直接 `actions.save()`，保存流程与现状一致；提供时以页内 `useRef` 在途标志阻挡准备阶段重复点击并等待准备结果。
- 准备成功（`proceed: true`）：先把 `edits` 的字段文本经宿主字段动作 `actions.edit` 写入表单模型草稿，再调用一次 `actions.save()`；准备失败（`proceed: false` 或抛错）跳过宿主保存。
- 共享包不新增失败文案或字典键，失败呈现仍由插件 gate / 卡自行负责；未改动宿主保存键禁用与失败语义。
- `plugins-config-slot.ts` 的 `BundleConfigPageOptions` 增加可选 `prepareSave` 并透传至 `PluginConfigPage`；未触碰 barrel、其它组件文件、其它包或 `tasks.md`，未创建提交。
- 类型目前从 `settings/plugin-config-page.tsx` 导出，barrel `src/client/index.ts` 未改，留给 2.4 按使用点转出。

## 证据明细

- RED：`task-back/impl-2.3-red.log`，`pnpm -C packages/dsh-plugin-shared test` RC=1，4 failed / 324 passed（成功路径 edits 未入草稿、失败路径未跳过保存、防重入未生效、slot 选项未透传；无钩子回归用例已通过）。
- 最终验证（完整输出见 `task-back/impl-2.3.log`）：
  - `pnpm -C packages/dsh-plugin-shared typecheck` RC=0
  - `pnpm -C packages/dsh-plugin-shared test` RC=0（23 files / 328 tests passed）
- 改动文件：
  - `packages/dsh-plugin-shared/src/client/components/settings/plugin-config-page.tsx`
  - `packages/dsh-plugin-shared/src/client/behaviors/plugins-config-slot.ts`
  - `packages/dsh-plugin-shared/tests/client/components/settings/plugin-config-page.spec.tsx`
  - `packages/dsh-plugin-shared/tests/client/behaviors/plugins-config-slot.spec.ts`
