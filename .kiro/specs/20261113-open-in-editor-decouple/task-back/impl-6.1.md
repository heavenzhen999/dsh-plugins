---
STATUS: DONE
TASK: 6.1
RC: 0
EVIDENCE: task-back/impl-6.1.log
---

## 变更摘要
- `open-in-editor-settings-card.tsx`：删除勾选区三组（应用 / 自定义命令 / 已勾选但不可用）、自定义命令表 `CustomCommandsTable` 与整宽区块 `commandsSection`，连同其探测、条目拼装、缓冲与校验逻辑一并移除；文件由 634 行收到 217 行（增量全在头注释与三行卡体）。
- 卡体改为三行：`showMenuItems` / `showWorkspaceMenu` / `showWorkspaceEditorRows`，每行 `commit('<field>', 布尔)` 单键实时写，无保存/放弃按钮。「注入编辑器行」行 `disabled = disabled || !value.showWorkspaceMenu`，从属关系取壳下发 `value`（非本地草稿），上层重开即恢复。
- `ToggleRow` 的 `desc` 改为可选（第三行无对应文案键），前两行 desc 保持原键。
- 第三行标签暂借 `KEY.workspaceMenuItemsTitle`（「要注入的条目」）：新键 `settings.showWorkspaceEditorRows.label` 与旧键删除同属任务 6.2（键集由 `tests/client/i18n/locales.spec.ts` 期望表锁定），本票未动字典面。
- `settings-card.spec.tsx` 重写：12 用例覆盖三开关、三行单键写入、从属禁用/恢复、会话头开关独立性、渲染值来源唯一、行内 saved/error、disabled 透传、卡头文案与 data-last；删除全部勾选组与命令表用例。
- 未改 `i18n/index.ts`、未改 CSS（初次尝试新增 `.dependent` 缩进容器后回退，样式面保持零改动）、未碰 `smoke.spec.ts` / `behaviors/index.spec.ts`、未改版本串。

## 证据明细
- RED（`task-back/impl-6.1.log`）：新 spec 在旧实现上 12 用例 **11 失败 1 通过**（仅「scope 缺席」这条不依赖卡体的用例天然通过）。因旧实现仍 import 已删除的 `menu/apps-api.ts`，首次运行连模块图都无法加载；补一次性临时垫片（跑完即删、未入库）后才取得逐用例 RED。
- `pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` → **RC=1**；`Test Files 8 failed | 17 passed (25)`，`Tests 240 passed (240)`（0 个用例级失败）。8 个失败文件 0 test 加载，根因均为**派发单已点名的已知红点**：`apps-api.ts` 已删（`open-in-app-menu.tsx`、`open-in-app-menu.spec.tsx`、`service-face.spec.tsx`、`workspace-menu.spec.tsx`）、`src/commands/open.ts` 已删（`smoke.spec.ts`、`behaviors/index.spec.ts`）、`builtin-editors.ts` 导出面收敛（`client-index.spec.ts`、`service.spec.ts`、`session-path.spec.ts`）。
- `settings-card.spec.tsx` 单文件 **RC=0，12/12 全绿**；版本渲染两行断言（现 297/299 行，改动前为 477/479 行，内容逐字保留 `v0.10.0`）仍绿，`tests/version.spec.ts` 3/3 通过。
- `pnpm -C packages/dsh-open-in-editor typecheck` → **RC=2，27 条**（改动前 61 条）。设置卡相关 **15 条 → 0 条**。剩余 27 条逐条落在派发单点名的已知红点文件内：`open-in-app-menu.tsx` 5、`service-face.spec.tsx` 4、`open-in-app-menu.spec.tsx` 4、`behaviors/index.spec.ts` 4、`workspace-menu.spec.tsx` 3、`smoke.spec.ts` 2、`rows.tsx` 2、`mount.ts` 2、`run-api.ts` 1。
- `pnpm lint` → **RC=0**；`pnpm fmt:check` → **RC=0**（562 文件）。
- 日志：`/tmp/t61b-test.log`、`/tmp/t61b-typecheck.log`、`/tmp/t61b-lint.log`、`/tmp/t61b-fmt.log`、`/tmp/t61b-baseline-test.log`（改动前基线，RC=1 / 228 passed）、`/tmp/t61b-typecheck-before.log`（改动前 61 条）。

## 遗留与承接
- **任务 6.2**：新增 `settings.showWorkspaceEditorRows.label` 并删除自定义命令族与勾选组共 22 个文案键；本票第三行借用的 `workspaceMenuItemsTitle` 应随之替换，`settings-card.spec.tsx` 的卡头文案用例同步改键名。
- **任务 10.1**：`smoke.spec.ts` 与 `behaviors/index.spec.ts` 的旧键 / 旧模块引用仍红；5 个菜单类单测文件的 `apps-api.ts` import 与 `resetBuiltinEditorsCache` 引用仍红（任务 7.x / 8 接线后收口）。
- **样式面**：三行从属目前只靠「禁用」表达，无缩进视觉。若评审认为需要层级视觉，需新开样式改动（本票范围仅两个文件）。
