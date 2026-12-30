---
STATUS: READY_FOR_REVIEW
TASK: 2.2
RC: typecheck=0 targeted=0 full-package=1
EVIDENCE: .kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-2.2.log, .kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-2.2-red.log
---

## 变更摘要

- `packages/dsh-open-in-editor/src/client/components/menu/editor-actions.ts`（新增）：共用动作构造器 `buildEditorMenuActions(deps, options)` 与四个契约面 `EditorMenuActionDeps` / `EditorMenuActionOptions` / `EditorMenuSeparatorOptions` / `MenuTranslate`，按 design「EditorMenuActionBuilder」逐字实现：
  - 可见编辑器取生效顺序：`resolveEditorPreferences(installed.map(id), preferences)` 过滤 `visible === false`，偏好顺序优先、未列项按名册顺序追加、重复 id 取首个、未装与名册外 id 忽略。
  - 父项 `id: 'openWith'`、`label: t('menu.toggle')`（=「在应用中打开」）、`icon: { key: OPEN_WITH_MENU_ICON_KEY }`（官方同款箭头）、无 `run`；**仅当** `openEntry` 为真且可见编辑器非空时产出，`children` 只含编辑器子项（复制行不进子菜单）。
  - 编辑器子项 `id: 'editor:<id>'`、标签取调用方 `labelOf(entry)`、图标 `editorMenuIconKey(id, default ? 'default' : 'regular')` + 非空 `src`；`run` 保留「`isDisposed` 短路 → 在飞集合去重 → `openEditor` → 失败经 `notify(openEditorFailureText(...))` → `finally` 释放」的既有语义，并把 `options.directory` 原样作为打开请求的 `cwd`。
  - 顶层复制行 `id: 'copy-path'`、`label: t('menu.item.copyPath')`、`icon: { key: COPY_PATH_MENU_ICON_KEY }`、`failureLabel: t('copyPath.failed')`；`run` 为 `writeClipboard(directory)`，返回 `false` 时抛出同文案；仅在 `copyEntry` 为真时产出。
  - 返回顺序固定「父项（可选）→ 顶层复制行（可选）」，无空父项；`openEntry` 与 `copyEntry` 互不控制对方。
  - 分隔线：`separator.parent` 只施加一次——落父项；父项缺席（入口关闭或可见编辑器为空）时落首项复制行；`separator.copy` 落复制行自身；两者同时为真也只产生一个 `separatorBefore`，开关导致相邻行缺席时不留多余标记。
  - 注销：入口 `isDisposed()` 为真直接返回 `[]`；已构造动作的 `run` 在注销后不再打开编辑器、不再写剪贴板、不再 `notify`。
- `packages/dsh-open-in-editor/tests/client/components/menu/editor-actions.spec.ts`（新增）：23 例构造器单测，覆盖 tasks 要求的全部场景——开关组合（四组合 + 注销）、无可见编辑器、无已装编辑器、偏好顺序/未装与名册外 id 忽略、三个目标共用同一输出（同一 options 换 `labelOf` 只变标签）、分隔线五种口径、默认态变体与内联图标、打开成功（**断言请求体 `{ editorId, cwd }` 与调用方 `directory` 一致**）/失败（zh `工作区目录不存在` / en `Failed to open`）、同编辑器重复点击去重与释放、复制成功/失败（zh `复制失败` / en `Copy failed`）与注销后不写剪贴板。
- 边界：只新增构造器与其测试；未改 `session-menu-contribution.ts` / `workspace-menu-contribution.ts`（2.3 / 2.4 承接）、未改 `context-menu-register.ts`（图标 key 只读复用）、未改共享包与宿主侧、未改 `tasks.md`、未创建提交、未引入 feature flag。

## 整改轮（第 1 轮 REJECTED 后）

1. **格式化**：`npx oxfmt` 写入两文件后，`npx oxfmt --check` 两文件 RC=0（`All matched files use the correct format.`）；全仓 `fmt:check` 的失败清单回到 4 条既有项，本票两个文件不在其中。
2. **目录转发判别力**：测试桩 `stubFetch` 现记录每个 `init.body`（`openEditorBodies()`），「打开成功」用例断言 `toEqual([{ editorId: 'vscode', cwd: DIRECTORY }])`——不再只看调用次数，需求 1.5 的目录转发被真正断言。
3. 重跑全部验证命令（见下），结论不变：目标套件 23/23 绿、typecheck 绿、oxlint 绿、oxfmt 绿；全包 7 条下游红点与全仓门禁 4 项失败均为本票边界外的既有项。

## 供 2.3 / 2.4 复用的调用口径

- 依赖：`contextMenus`（失败提示出口）、`t`、`inFlight`（贡献内持有的 `Set<string>`，跨多次 resolve 复用）、`isDisposed`（贡献 `disposed` 变量）。构造器不做路径解析与编辑器探测，调用方在 `resolve` 内先解析目录、再 `listInstalledEditors`、再读配置。
- 选项：`installed`（探测结果）、`preferences`（`readEditorPreferences`）、`directory`（解析后的路径）、`openEntry`（会话 `showMenuItems` / 工作区 `showWorkspaceMenu`）、`copyEntry`（`readShowCopyDirectory`）。
- 标签：会话两个目标传应用名（`t('app.<id>')`），工作区传「在 {name} 中打开」（`fmt(t('open.workspaceIn'), { name })`）。
- 分隔线：会话 `session` 传 `{ parent: false, copy: true }`；会话头 `sessionHeader` 与工作区 `workspace` 传 `{ parent: true, copy: true }`——工作区首项（父项或其缺席时的复制行）与复制行各一条，无需调用方再判首项。
- 空结果即「不注入任何条目」：`openEntry` / `copyEntry` 都关、或复制关且无可见编辑器时返回 `[]`。

## 证据明细

- TDD RED：`task-back/impl-2.2-red.log`——先落测试后同命令 RC=1，`Test Files 1 failed (1)` / `Tests no tests`，`Error: Failed to resolve import "../../../../src/client/components/menu/editor-actions.ts"`（构造器尚未创建；新模块的合法 RED 签名）。
- TDD GREEN：`task-back/impl-2.2.log` CMD 1 RC=0，`Test Files 1 passed (1)` / `Tests 23 passed (23)`（整改轮重跑同结果）。
- `pnpm -C packages/dsh-open-in-editor typecheck` RC=0（CMD 2，仅 `$ tsc --noEmit`，无诊断）。
- 静态：改动 2 文件 `npx oxlint --config .oxlintrc.json --format=unix --deny-warnings ...` RC=0 无诊断（CMD 3）；`npx oxfmt --check` 同两文件 RC=0（CMD 4）。
- 全包 `pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` RC=1（CMD 5）：38 文件 35 通过、714 用例 707 通过、7 条红点——与 2.1 回执记录的同一批下游红点逐条一致，无新增：`open-in-editor-fields.spec.ts` ×3（1.2 扩键遗留字段表，由 3.2 / 3.3 承接）、`settings-card.spec.tsx` ×1（2.1 字典改动的下游字面断言，由 3.3 承接）、`session-menu-contribution.spec.ts` ×3（父项标签字面 `'打开方式'` 等，由 2.3 承接）。本票新增的 23 例全部计入通过侧（691 → 714 用例）。
- 全仓 `pnpm check:all` RC=1（CMD 6，15 项 11 绿 4 红），红点全部落在本票边界外、均为本 spec 前序任务的产物：
  - `fmt:check`：4 条既有项 `packages/dsh-open-in-editor/src/client/components/menu/editors-api.ts`、`src/host/behaviors/config.ts`、`tests/host/behaviors/index.spec.ts`、`tests/shared/editor-preferences.spec.ts`（本票两文件不在清单内，已回到整改前的既有基线）。
  - `check:code`：1 处 `src/shared/types/config.ts` 的接口声明顺序（`ConfigValues → Config`）。
  - `check:host`：1 处 `src/host/behaviors/config.ts:22` 的 `.default(...)` 需直取 `CONFIG_DEFAULTS.<路径>`。
  - `test`：全仓测试中的本包 7 条下游红点（同上）。
  - 绿项：`lint`、`check:repo`、`check:pkg`、`check:docs`、`check:test`、`check:client`、`check:config`、`check:gov`、`check:rule-cases`、`typecheck`、`build`。
- 规格产物不含本机绝对路径：两份日志内的 worktree 绝对前缀已改写为仓库相对路径。

## 可观察完成逐条

1. 构造器测试通过：`editor-actions.spec.ts` 23/23 绿，覆盖开关组合、无可见编辑器、无已装编辑器、分隔线、打开失败、复制失败、重复点击。
2. 三个目标可共用同一动作输出：同一 `options` 只换 `labelOf` 时，断言动作 id 序列、子项顺序与图标完全一致、仅标签变化（「标签完全由调用方传入的 labelOf 决定」一例），分隔线差异由 `separator` 两个布尔表达（工作区 / 会话 / 会话头三种口径各有用例）。

## 设计契约核对

- design「EditorMenuActionBuilder · Contracts」：`buildEditorMenuActions(deps, options): readonly ContextMenuAction[]` 的函数名、入参顺序与字段与契约逐字一致（`installed` / `preferences` / `directory` / `openEntry` / `copyEntry` / `labelOf` / `separator{parent,copy}`；`contextMenus` / `t` / `inFlight` / `isDisposed`）。
- 后置条件「父项（可选）→ 顶层复制行（可选），无空父项」与不变量「两开关互不控制对方、复制行不进入子菜单」由「开关组合」与「无可见编辑器」两组用例守护。
- Data Contracts：「父项 `openWith`、子项 `editor:<id>`、复制行 `copy-path`、`separatorBefore` 仅由构造器设置」——四种动作的 id 与图标 key 均有逐字断言。
- Testing Strategy「`buildEditorMenuActions`：父项/子项/顶层复制行与分隔线在开关组合、无可见编辑器、无已装编辑器下的输出」全部落地。

## Status Report

- STATUS: READY_FOR_REVIEW
- TASK: 2.2
- TASK_BRIEF: 新增三个菜单目标共用的菜单动作构造器（父项、编辑器子项、顶层复制行与分隔线），保持打开/复制/默认态标记/失败提示/重复点击忽略语义，按调用方标签与分隔线选项区分三个目标，并补齐构造器单元测试
- FILES_CHANGED: packages/dsh-open-in-editor/src/client/components/menu/editor-actions.ts, packages/dsh-open-in-editor/tests/client/components/menu/editor-actions.spec.ts, .kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-2.2.log, .kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-2.2-red.log, .kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-2.2.md
- REQUIREMENTS_CHECKED: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 2.1, 2.2, 2.3, 2.7, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6
- DESIGN_CHECKED: Components and Interfaces · EditorMenuActionBuilder（Responsibilities & Constraints 四条 + Contracts + 前置/后置/不变量）、System Flows · 菜单解析与分隔线（构造顺序与分隔线规则）、Data Contracts & Integration（动作 id 与图标 key）、Testing Strategy · 单元测试（构造器用例清单）
- RED_PHASE_OUTPUT: task-back/impl-2.2-red.log — RC=1，`Test Files 1 failed (1)`，`Failed to resolve import ... editor-actions.ts`
- TESTS_RUN: 目标 `pnpm exec vitest run tests/client/components/menu/editor-actions.spec.ts --maxWorkers=1` RC=0（1 文件 / 23 用例全通过）；`pnpm -C packages/dsh-open-in-editor typecheck` RC=0；`pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` RC=1（38 文件 / 714 用例，707 通过；7 条红点与 2.1 记录同一批，由 2.3 / 3.2 / 3.3 承接）；`npx oxlint --config .oxlintrc.json --format=unix --deny-warnings`（改动 2 文件）RC=0；`npx oxfmt --check`（改动 2 文件）RC=0；`pnpm check:all` RC=1（15 项 11 绿；`fmt:check` 4 条既有文件、`check:code` 与 `check:host` 各 1 处前序任务面规则红点、`test` 为本包 7 条下游红点，均在本票边界外）
- EVIDENCE: .kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-2.2.log（CMD 1-6 的命令、RC、全包失败清单与门禁清单）、.kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-2.2-red.log（RED 原始输出）、.kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-2.2.md（本回执）
- BLOCKERS: 无
- NEXT: 2.3 可开工（会话双目标按上文调用口径接线并同步 `session-menu-contribution.spec.ts` 的父项字面与折叠结构），2.4 可并行（工作区沿用 `{ parent: true, copy: true }`）；`fmt:check` 的 4 条既有文件与 `check:code` / `check:host` 各 1 处分别由 1.2 / 1.4 面收尾时清除
