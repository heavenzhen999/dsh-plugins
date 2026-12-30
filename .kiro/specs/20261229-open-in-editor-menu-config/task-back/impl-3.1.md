---
STATUS: READY_FOR_REVIEW
TASK: 3.1
RC: typecheck=0 targeted=0 full-package=1
EVIDENCE: .kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-3.1.log, .kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-3.1-red.log
---

## 变更摘要

- 新增 `packages/dsh-open-in-editor/src/client/components/settings/editor-preferences-table.tsx`：`EditorPreferencesTable`（props 按 design 契约：`installed` / `status` / `value` / `disabled` / `t` / `onChange` / `onReset`）。
  - 行集 = `resolveEditorPreferences(installed.map((entry) => entry.id), value)`：只留已安装且名册内的 id，偏好列出的按偏好顺序、未列项按名册顺序追加且默认显示，未安装/名册外 id 不渲染。
  - 每行含软件名（`appLabelKeyOf` → `t('app.<id>')`，名册外回退 id）、宿主 `Switch`（`label` 取 `editorPreferences.showApp` + `{app}`）、上移/下移两枚宿主 `Button`（`ghost` / `sm`）；首行上移、末行下移 `disabled`，`move()` 内再对 `target < 0 || target >= rows.length` 兜底不生效。
  - 行变更只产出**完整** `EditorPreference[]`（顺序即表格顺序）交 `onChange`；块级恢复默认走共享 `SettingsResetButton`（标签取 `settingsResetDefault`）交 `onReset`；组件内无任何写配置调用。
  - 状态按传入 `status` 渲染：`loading` / `error` / 无行 `ready` 各在 `tbody` 落一行 `colspan=3` 状态文案（取 `editorPreferences.loading|error|empty`），不渲染行开关与行操作；`disabled` 时行开关、上下移动与恢复默认全部禁用，块说明改为 `editorPreferences.readOnly`。
- 新增 `packages/dsh-open-in-editor/src/client/components/settings/editor-preferences-table.module.css`：块布局（`gap: 6px` / `padding: 12px 0`）、块头 flex、标题 13px/500、说明 12px 三级文字色、表格 100% 宽 + 表头 6×8、单元格 8px、行底 0.5px 描边、末行去描边、操作列右对齐 nowrap、按钮组 4px 间距；全部取宿主 `--dsw-alias-*` token，未新增卡片壳层/标题/保存按钮。
- 新增 `packages/dsh-open-in-editor/tests/client/components/settings/editor-preferences-table.spec.tsx`（13 例，jsdom）：只渲染已安装行、偏好顺序 + 未列项按名册追加 + 显示值、首末行边界禁用、关闭开关产出完整顺序数组、上移/下移互换、恢复默认回调（且不触发 `onChange`）、默认值下恢复默认禁用、加载/错误/空态、只读全禁用 + 只读说明、zh/en 字典逐条命中（严格取词，缺键即抛错）。

## 证据明细

- TDD RED 原始输出：`.kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-3.1-red.log` —— 先写用例、实现文件尚不存在：`Failed to resolve import .../editor-preferences-table.tsx`，`Test Files 1 failed (1)` / `Tests no tests`，RC=1。
- TDD GREEN：`pnpm -C packages/dsh-open-in-editor exec vitest run tests/client/components/settings/editor-preferences-table.spec.tsx --maxWorkers=1` → `13 passed (13)`，RC=0（`impl-3.1.log` 第 4–16 行）。
- `pnpm -C packages/dsh-open-in-editor typecheck`：RC=0（`impl-3.1.log` 第 1–3 行）。
- `pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1`：RC=1；`Test Files 5 failed | 35 passed (40)`、`Tests 14 failed | 745 passed (759)`（第 415–421 行）。14 条红点分布：`tests/locale-meta.spec.ts` ×2、`tests/client/components/settings/open-in-editor-fields.spec.ts` ×3、`tests/client-index.spec.ts` ×1、`tests/client/components/settings/settings-card.spec.tsx` ×1、`tests/client/components/menu/menu-service-integration.spec.tsx` ×7。
  - 基线判定：本票只新增 3 个文件，且 `rg 'editor-preferences-table'` 在 src/tests 其它文件中零命中——失败文件均不导入本组件，不可能因本票变红。其中 12 条与 3.2 回执登记的基线红点同文件同用例（旧键/旧路由/表格字段面由 3.3、4.1 承接）；额外 2 条 `locale-meta` 来自 4.2 提交 `5eb5049` 更新 `locale/zh.json`、`locale/en.json` 描述后，`tests/locale-meta.spec.ts` 的期望串仍为旧文案（4.3 / 5.1 收口），同样不属本票文件面。
- `pnpm exec oxfmt --check`（3 个改动文件）：RC=0；`pnpm exec oxlint --config .oxlintrc.json --format=unix --deny-warnings`（同 3 文件）：RC=0（第 422–429 行）。
- 补充自查：`pnpm check:client` RC=0（第 430–433 行）；`pnpm check:code` RC=1，唯一报错为 `packages/dsh-open-in-editor/src/shared/types/config.ts: R-CODE-SHARED-TYPES-CONFIG-FILE`——该文件由 1.2（提交 `12dab5c`）改动、本票未触碰，属既有红点，留 5.1 收口。
- 可观察完成：表格组件测试通过（13/13），SC-1 的表格结构（表头三列 + 每行名字/显示开关/上下移动）、状态（加载/空/错误/只读）、行操作（首末行边界、互换、恢复默认）与字典文案核对要点均有对应用例。

## 设计契约核对

- design「EditorPreferencesTable · Responsibilities & Constraints」：只渲染探测到的已安装软件、按 `resolveEditorPreferences` 顺序、每行开关 + 上下移动 + 首末行禁用 + 块级恢复默认、四态（loading / error / 空 / 只读）、变更经 `onChange` 不写盘——逐条落地。
- design「Contracts」：`EditorListStatus` 与 `EditorPreferencesTableProps` 按契约原样导出；`EditorPreference[]` 产出为完整顺序数组（后置条件），不显示未安装软件（不变量）。
- design「UI / 组件测试」：本票覆盖表格单件面（显隐、上下移动、恢复默认、加载/空/错误/只读）；三布尔行与表格接线、保存成败、保存前不写盘属 3.3。
- ui-design SC-1 核对要点：#2（仅已安装行 + 行内三要素）、#3（首行上移/末行下移禁用）、#4（块级恢复默认文字按钮）、#5（空/错误态）、#6（加载态、只读全禁用）、#7（沿用共享配置页样式与宿主组件，无新增壳层/标题/保存按钮）、#8（zh/en 字典命中）由本组件与用例承接；#1、#4 的「保存前只改草稿」与 #3 的「关闭后从菜单隐藏」依赖 3.3 接线与既有解析，不在本组件内。

## Status Report

- STATUS: READY_FOR_REVIEW
- TASK: 3.1
- TASK_BRIEF: 已安装软件表格组件——只渲染本机已安装行，每行软件名/显示开关/上下移动，首行上移与末行下移不可用，块级恢复默认，按传入状态渲染加载/空/错误/只读，变更只经回调交设置卡草稿；按 SC-1 补组件测试
- FILES_CHANGED: packages/dsh-open-in-editor/src/client/components/settings/editor-preferences-table.tsx, packages/dsh-open-in-editor/src/client/components/settings/editor-preferences-table.module.css, packages/dsh-open-in-editor/tests/client/components/settings/editor-preferences-table.spec.tsx, .kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-3.1.log, .kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-3.1-red.log, .kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-3.1.md
- REQUIREMENTS_CHECKED: 3.4, 3.5, 3.6, 3.7, 3.8, 3.9
- DESIGN_CHECKED: Components and Interfaces · EditorPreferencesTable（Responsibilities & Constraints、Contracts）、UI / 组件测试（表格单件面）、ui-design.md SC-1 核对要点 #2–#8
- RED_PHASE_OUTPUT: task-back/impl-3.1-red.log — RC=1，`Failed to resolve import .../editor-preferences-table.tsx`，`Test Files 1 failed (1)` / `Tests no tests`
- TESTS_RUN: 目标 `pnpm exec vitest run tests/client/components/settings/editor-preferences-table.spec.tsx --maxWorkers=1` RC=0（13/13）；`pnpm -C packages/dsh-open-in-editor typecheck` RC=0；`pnpm exec oxfmt --check`（3 文件）RC=0；`pnpm exec oxlint --config .oxlintrc.json --format=unix --deny-warnings`（3 文件）RC=0；`pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` RC=1（14 failed / 745 passed / 759，全部为既有红点：12 条同 3.2 基线 + 2 条 4.2 locale 文案期望过期）
- EVIDENCE: .kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-3.1.log（typecheck / 目标测试 / 全包测试 / oxfmt / oxlint / check:client / check:code 的 RC 与失败清单）、.kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-3.1-red.log（RED 原始输出）、.kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-3.1.md（本回执）
- BLOCKERS: 无
- NEXT: 3.3 接线时导入 `EditorPreferencesTable` 与 `EditorListStatus`，卡面自行维护探测状态（`loading` / `ready` / `error`）、表格草稿与 `value`（草稿），`onChange` 只更新本地草稿与 `EDITOR_PREFERENCES_DRAFT_FIELD` 标记，`onReset` 把草稿复位为 `[]`；`disabled` 建议只表达只读（`disabled` 会同时把块说明换成 `editorPreferences.readOnly`，若把「保存中」也传进来会造成只读文案闪现）。另需 3.3 / 4.3 收口 14 条既有红点（3 条 `open-in-editor-fields` 待三布尔行、1 条 `settings-card` 待新文案、1 条 `client-index` 与 7 条 `menu-service-integration` 待 4.1 接线、2 条 `locale-meta` 待期望串同步 4.2 新描述）。
