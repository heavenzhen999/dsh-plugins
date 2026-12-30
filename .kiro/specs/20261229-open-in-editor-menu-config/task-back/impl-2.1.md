---
STATUS: READY_FOR_REVIEW
TASK: 2.1
RC: typecheck=0 targeted=0 full-package=1
EVIDENCE: .kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-2.1.log, .kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-2.1-red.log
---

## 变更摘要

- `packages/dsh-open-in-editor/src/client/i18n/index.ts`（修改）：`KEY` 新增 14 条取值——复制目录开关 2 条（`settings.showCopyDirectory.{label,description}`）+ 已安装软件表格 12 条（块标题/说明、三列列头、行内显示开关、上移/下移、加载/空/错误/只读）。`zh` / `en` 两侧同步补齐，键集由 `OpenInEditorKey` 锁定、双向对称。父项文案 `menu.toggle` 值改为「在应用中打开 / Open in」（键名与槽注册键不变）；三个开关的显示名与说明按新职责就地改写（`showMenuItems` / `showWorkspaceMenu` 不再把「复制目录」写成子菜单内的一行，新增 `showCopyDirectory`），卡片描述同步为三入口口径。未改 `locale/*.json` 元数据。
- `packages/dsh-open-in-editor/src/client/components/menu/context-menu-register.ts`（修改）：`OPEN_WITH_MENU_ICON_KEY` 槽组件由 `slotComponentOf('', 'regular')`（通用兜底线稿）改为官方同款 `IconRightUpOutlineRegular`（`size: 14`，与编辑器行/复制目录行同边）。编辑器普通/默认 key 与其槽组件、复制目录 key 与其槽组件、全部 key 字符串一字未动。
- `packages/dsh-open-in-editor/tests/client/i18n/locales.spec.ts`（修改）：键集终态纳入新增键组；新增「`KEY` 每个取值在 zh/en 两侧都有非空词条且不回显键名」「表格键齐备（列头/行操作/四态/仅显示开关带 `{app}`/块级恢复默认复用共享复位文案）」两例，改写父项文案与三开关文案断言。
- `packages/dsh-open-in-editor/tests/client/components/menu/context-menu-register.spec.ts`（修改）：父项用例改为「渲染官方同款箭头图标、不走内联图像分支、非编辑器线稿」，并新增「既有编辑器普通/默认与复制目录图标未回归」一例。
- `packages/dsh-open-in-editor/tests/stubs/ui-primitives.ts`（修改）：测试替身补 `IconRightUpOutlineRegular`（同形 `IconProps`，plain svg），否则替身模块下父项槽组件取到 `undefined`。
- 边界：只改 `_Boundary: ContextMenuIconRegistry, i18n_` 的实现与对应测试/替身；未改菜单贡献构造器与贡献实现、设置卡与字段表、宿主侧、共享包、`locale/**` 元数据、README/limits/内部契约；未改 `tasks.md`，未创建提交，未引入 feature flag。

## 证据明细

- TDD RED：`task-back/impl-2.1-red.log`；先落测试后 `vitest run tests/client/i18n/locales.spec.ts tests/client/components/menu/context-menu-register.spec.ts --maxWorkers=1` RC=1，`Test Files 2 failed (2)` / `Tests 7 failed | 21 passed (28)`（`Start at 20:18:06`）。失败签名与待改行为一一对应：`expected [ 'app.androidstudio', …(59) ] to deeply equal [ 'app.androidstudio', …(73) ]`（缺 14 条新键）、`expected '打开方式' to be '在应用中打开'`（父项文案）、`expected '会话菜单打开方式' to be '会话菜单打开入口'`（开关显示名）、`父项图标仍走内联图像分支`（父项仍把注入 `src` 当编辑器图标渲染）；同批 21 条既有用例保持绿，说明红点是行为差异而非桩崩塌。
- TDD GREEN：`task-back/impl-2.1.log` CMD 1，同命令 RC=0，`Test Files 2 passed (2)` / `Tests 28 passed (28)`（`Start at 20:19:57`）。
- `pnpm -C packages/dsh-open-in-editor typecheck` RC=0（CMD 2，仅 `$ tsc --noEmit` 一行，无诊断）。
- 全包 `pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` RC=1（CMD 3）：37 文件 34 通过、691 用例 684 通过、7 条红点。其中 3 条为改动前既有的 `tests/client/components/settings/open-in-editor-fields.spec.ts` 字段表红点（1.2 扩键遗留，由 3.2 / 3.3 承接，本票未越界修改）；另 4 条是本次字典改动的直接后果、落在 2.1 边界外的下游 spec，待其所属任务同步字面断言：`session-menu-contribution.spec.ts` ×3（父项标签字面 `'打开方式'` / `'Open with'`，由 2.3 的贡献测试同步）、`settings-card.spec.tsx` ×1（`showMenuItems` 显示名与说明字面，由 3.3 的设置卡测试同步）。
- 静态：改动 5 文件 `oxlint --config .oxlintrc.json --format=unix --deny-warnings` RC=0 无诊断（CMD 4）；`pnpm check:repo` RC=0「扫描 6 项」（CMD 5）。
- 可观察完成逐条：① 文案字典测试通过（locales.spec 20 条，含键集对称与 `KEY` 全覆盖）；② 菜单父项测试通过（父项图标官方同款 + 父项文案取词）；③ 「界面无未命中字典的新文案」由「`KEY` 每个取值 zh/en 双侧非空、且不回显键名」守护，组件级接线由 3.1 / 3.3 的「文案命中字典」用例复核。
- 设计契约核对：design「ContextMenuIconRegistry」三条约束全部落地——槽组件换为 `IconRightUpOutlineRegular`、编辑器/复制目录图标注册不变、槽注册键（含 `OPEN_WITH_MENU_ICON_KEY = 'dsh-open-in-editor.open-with'`）不变（既有 key 集合用例保持绿）。

## 下游消费的文案键（供 3.1 / 3.3 对齐）

- 复制目录开关：`KEY.showCopyDirectoryLabel` / `KEY.showCopyDirectoryDescription` → `settings.showCopyDirectory.{label,description}`。
- 表格块：`KEY.editorPreferencesLabel` / `KEY.editorPreferencesDescription` → `settings.editorPreferences.{label,description}`。
- 列头：`KEY.editorPreferencesColumnApp` / `…ColumnVisible` / `…ColumnOrder`。
- 行操作：`KEY.editorPreferencesShowApp`（唯一带 `{app}` 的键，`fmt` 后为「显示 <app>」/「Show <app>」）、`KEY.editorPreferencesMoveUp`、`KEY.editorPreferencesMoveDown`。
- 四态：`KEY.editorPreferencesLoading` / `…Empty` / `…Error` / `…ReadOnly`。
- 块级「恢复默认」不新增键，复用既有共享复位文案 `KEY.settingsResetDefault`（zh「恢复默认」/ en「Restore default」）。

## Status Report

- STATUS: READY_FOR_REVIEW
- TASK: 2.1
- TASK_BRIEF: 把菜单父项文案改为「在应用中打开 / Open in」、父项图标槽换用官方同款箭头图标（既有编辑器普通/默认与复制目录图标不变），并补齐三个开关、已安装软件表格、加载/空/错误/只读与恢复默认等 zh/en 文案键（键集对称），附 i18n 与图标测试
- FILES_CHANGED: packages/dsh-open-in-editor/src/client/i18n/index.ts, packages/dsh-open-in-editor/src/client/components/menu/context-menu-register.ts, packages/dsh-open-in-editor/tests/client/i18n/locales.spec.ts, packages/dsh-open-in-editor/tests/client/components/menu/context-menu-register.spec.ts, packages/dsh-open-in-editor/tests/stubs/ui-primitives.ts, .kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-2.1.log, .kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-2.1-red.log, .kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-2.1.md
- REQUIREMENTS_CHECKED: 1.1, 3.4, 3.5, 3.6, 3.8, 3.9, 4.6
- DESIGN_CHECKED: File Structure Plan（i18n/index.ts、context-menu-register.ts 的 Modified Files 条目）、Components and Interfaces · ContextMenuIconRegistry（三条责任与「槽注册键不变、仅父项组件实现替换」契约）、System Flows · 菜单解析（父项 `label: t('menu.toggle')` 的文案口径）、Testing Strategy · 单元测试
- RED_PHASE_OUTPUT: task-back/impl-2.1-red.log — RC=1，`Tests 7 failed | 21 passed (28)`，失败签名见「证据明细」
- TESTS_RUN: `pnpm -C packages/dsh-open-in-editor exec vitest run tests/client/i18n/locales.spec.ts tests/client/components/menu/context-menu-register.spec.ts --maxWorkers=1` RC=0（2 文件/28 用例全通过）；`pnpm -C packages/dsh-open-in-editor typecheck` RC=0；`pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` RC=1（37 文件/691 用例，684 通过；3 条既有 1.2 遗留字段表红点 + 4 条本次字典改动引出的下游字面断言，均在 2.1 边界外，分别由 2.3 / 3.3 承接）；`npx oxlint --config .oxlintrc.json --format=unix --deny-warnings` 改动 5 文件 RC=0；`pnpm check:repo` RC=0
- EVIDENCE: .kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-2.1.log（CMD 1-5 的命令、RC 与失败清单）、.kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-2.1-red.log（RED 原始输出）、.kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-2.1.md（本回执）
- BLOCKERS: 无
- NEXT: 2.2 可开工；2.3 落地时同步 `session-menu-contribution.spec.ts` 的父项标签字面，3.3 落地时同步 `settings-card.spec.tsx` 的开关显示名与说明字面，届时全包红点应回落到 0
