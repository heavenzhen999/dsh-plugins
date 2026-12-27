---
STATUS: DONE
TASK: 3.1
RC: 0
EVIDENCE: task-back/impl-3.1.log
---

## 变更摘要

- 新增 `packages/dsh-open-in-editor/src/client/components/menu/editor-menu-icon.tsx`：`EditorMenuIcon({ id, variant })` 普通/默认两套变体；默认变体在编辑器图标位叠加宿主 `IconCheckOutlineRegular` 对勾。
- 新增 `packages/dsh-open-in-editor/src/client/components/menu/copy-path-menu-icon.tsx`：`CopyPathMenuIcon` 复用宿主 `IconCopyOutlineRegular`；图标复用 `EditorIcon`（图像优先、失败回落线稿），组件文件不含槽注册调用。
- 按 `R-1-CL-VIEW-1/4`（一组件文件一个导出组件、导出名同义）将计划中的单文件 `context-menu-icons.tsx` 拆为两个组件文件并配套 `editor-menu-icon.module.css`（规避 `dsh/no-inline-style`）。
- 新增 `packages/dsh-open-in-editor/src/client/components/menu/context-menu-register.ts`：`registerContextMenuIcons(slots)` 以单次 `slots.inject(CONTEXT_MENU_ICON_SLOT, function* …)` 遍历统一 entry 列表（`EDITOR_ORDER` 每个编辑器的 `dsh-open-in-editor.editor.<id>`、`dsh-open-in-editor.editor.default.<id>` 与 `dsh-open-in-editor.copy-path`），循环内仅保留一个 `slots.register` 调用点，返回注入 disposer。
- 新增 `tests/client/components/menu/context-menu-icons.spec.tsx`（7 条）与 `tests/client/components/menu/context-menu-register.spec.ts`（4 条），并补充测试 stub 的 `IconCheckOutlineRegular` 替身；临时默认 OFF 开关验证 RED→GREEN 后已移除。
- 更新 `packages/dsh-plugin-shared/README.md` 中 `CONTEXT_MENU_ICON_SLOT` 使用方清单行为 `dsh-open-in-editor` 及两个真实导入文件。
- 未改组合根接线、未删旧 DOM 注入、未改 `tasks.md`、未创建提交。

## 证据明细

- typecheck：RC=0，失败 0 条。
- test：初始 RED RC=1（2 文件导入失败，635 条通过）；开关 OFF RED RC=1（4 失败 / 642 通过）；开关 ON GREEN RC=0（646 通过）；摘除开关并拆分后最终 RC=0（35 文件 / 646 条通过）。
- check-repo shared：RC=0，失败 0 条；check-repo slots：RC=1，仅 1 条 3.3 汇合的未汇合告警，无 `R-1-CL-SLOT-2` 同槽重复注册。
- 整改后 final 验证：typecheck RC=0；test RC=0（35 文件 / 646 条通过）；oxfmt --check / oxlint：RC=0，失败 0 条；完整命令与输出见 `task-back/impl-3.1.log`。

model: deepseek-v4.1-flash；reasoning_effort: 未随派发提供
