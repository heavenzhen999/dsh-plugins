STATUS: READY_FOR_REVIEW
TASK: 3 共享动作行与导出面（第 1 轮整改：重做断言级 RED、守卫文档串、文字档复用、替身属性）
RC: 0
EVIDENCE: RED2 4 条断言失败 / 278 passed（/tmp/t3-red2.log）；整改后 shared test 282 passed RC=0（/tmp/t3-test2.log）、typecheck RC=0（/tmp/t3-typecheck2.log）

## 变更摘要

- RED 重做：先落可收集骨架（`ActionRow` 返回空 `div[data-action-row]`、module 六条空规则），spec 先定稿并 fmt，再跑出**断言级** 4 条失败（`Tests 4 failed | 278 passed`），日志 `/tmp/t3-red2.log`；随后补实现，骨架已全部替换、无残留。
- `src/client/components/settings/action-row.tsx`：`ActionRow` = 左列（标题行 + 描述行）+ 行内唯一动作按钮；props 为 `ActionRowProps` / `ActionRowAction`，文案全部由调用方传入，按钮只取 `action.label`。
- 描述行承载状态点（`StateDot`，档位经共享 `DOT_STATE_OF_TIER` 落宿主取值）与状态句，挂 `role="status"`；标题 / 描述文字档改用共享 `classes.title` / `classes.desc`，本组件只自持行布局。
- `action-row.module.css`：只写 `.row`（flex 行）、`.text`（纵向 flex 左列）、`.description`（状态点 + 状态句布局）、`.dot`、`.action`（`flex: none; margin-left: auto`）；文件头写明文字档取自 `SettingRow` 的 classes，不复制第二份文字规格。
- `src/client/index.ts` 补 barrel 导出 `ActionRow` / `type ActionRowAction` / `type ActionRowProps`（spec 直接从 barrel 导入，即导出面判据）。
- `tests/client/shell-css-consistency.spec.ts`：`:92` 的「恰为两份」改为「恰为三份」，与 `:96` 及文件头「当前三份」一致；断言数组含 `client/settings/action-row.module.css`；重跑守卫绿。
- 新增 `tests/client/components/settings/action-row.spec.tsx`：恰一枚按钮且按钮文案只含动作词、按钮子树无状态节点、按钮为行根末项且 `.action` 为 `margin-left: auto`、标题与描述同属左列（描述是标题下一兄弟）。
- `tests/stubs/ui-primitives.ts`：`StateDot` 替身只渲染真机也有的 `data-state` / `aria-hidden` / `className`，删掉 `data-host-state-dot` 与 `data-size`。
- 边界内改动，未接线任何消费包；未改 `tasks.md`、未提交、改动文件无 TODO。

## 证据明细

- RED2：`/tmp/t3-red2.log` RC=1，`Tests 4 failed | 278 passed (282)`，四条均为 `AssertionError`（按钮数 0≠1、按钮 null、按钮 null、左列类名 undefined）。
- 整改后 shared 单包：`/tmp/t3-test2.log` RC=0，`Test Files 23 passed (23)`、`Tests 282 passed (282)`。
- `pnpm -C packages/dsh-plugin-shared typecheck`：`/tmp/t3-typecheck2.log` RC=0。
- oxfmt `--check` 改动文件：`/tmp/t3-fmt2.log` RC=0；oxlint 改动文件：`/tmp/t3-lint2.log` RC=0。
- 标记唯一性：`rg -c "data-action-row': ''" packages/dsh-plugin-shared/src` = 1；`rg 'TBD|TODO|FIXME|骨架占位'` 于 `src` 与 `tests` 零命中。
