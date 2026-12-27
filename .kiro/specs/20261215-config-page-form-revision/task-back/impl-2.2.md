---
STATUS: READY_FOR_REVIEW
TASK: 2.2
RC: 0
EVIDENCE: task-back/impl-2.2.log
---

## 变更摘要

- `ConfigFieldKind` 增加 `slider`，新增 `SliderFieldSpec`（`defaultValue`、`min`、`max`、可选 `unit`）并并入 `ConfigFieldSpec`；`parseDraft` 按十进制数值边界校验，宿主转换 / 默认值表 / `isAtDefault` / `isDraftAtDefault` 自动覆盖该形态。
- `SettingsFieldRow` 的 native 分支新增滑块：直接渲染 `input[type="range"]`（`min` / `max` / 当前草稿值 / `disabled`）与相邻读数节点（值 + `unit`），空或非法草稿读数回落已保存取值、再回落默认值。
- 字段壳、标签与说明仍取宿主字段类；滑块控件与读数使用共享模块新增的 `.sliderControl` / `.slider` / `.sliderValue` 样式；拖动仅把数值文本交 `onEdit`，复位沿用 `SettingsResetButton` 与默认值判据。
- 滑块样式对齐已定稿稿面 00 底座：容器间隙 12px；范围输入 `appearance: none`、`height: 24px`、`margin: 0`、`background: transparent`、`cursor: pointer`、`flex: 1`；WebKit / Firefox 轨道 4px 高 / 4px 圆角、滑块 16×16 / 8px 圆角；读数 `flex: none`、`min-width: 40px`、`font-size: 12px`、等宽字体、弱化字色 `var(--dsw-alias-label-secondary)` 与右对齐。
- 其他字段形态渲染路径与既有断言未改；未触碰 barrel、其它组件文件或其它包，未创建提交。

## 证据明细

- 整改先写失败断言：`task-back/impl-2.2-red.log`，`pnpm -C packages/dsh-plugin-shared test` 输出 1 failed / 322 passed（RC=1；滑块样式用例因容器间隙仍为 8px 失败）。
- 最终验证（完整输出见 `task-back/impl-2.2.log`）：
  - `pnpm -C packages/dsh-plugin-shared typecheck` RC=0
  - `pnpm -C packages/dsh-plugin-shared test` RC=0（23 files / 323 tests passed）
- 改动文件：
  - `packages/dsh-plugin-shared/src/client/components/settings/config-field-specs.ts`
  - `packages/dsh-plugin-shared/src/client/components/settings/settings-field-row.tsx`
  - `packages/dsh-plugin-shared/src/client/components/settings/settings-field-row.module.css`
  - `packages/dsh-plugin-shared/tests/client/components/settings/config-field-specs.spec.ts`
  - `packages/dsh-plugin-shared/tests/client/components/settings/settings-field-row.spec.tsx`
