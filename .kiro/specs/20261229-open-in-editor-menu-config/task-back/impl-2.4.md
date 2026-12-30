---
STATUS: READY_FOR_REVIEW
TASK: 2.4
RC: typecheck=0 targeted=0 full-package=1
EVIDENCE: .kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-2.4.log, .kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-2.4-red.log
---

## 变更摘要

- `packages/dsh-open-in-editor/src/client/components/menu/workspace-menu-contribution.ts`：撤回平铺行构造，改为接线共用构造器 `buildEditorMenuActions`（2.2）。
  - 新增设置面 `WorkspaceMenuSettings`（`showWorkspaceMenu` / `showCopyDirectory` / `editorPreferences`，字段名直接取配置键）与依赖字段 `readSettings`、`settingsSource`（均可选）。缺省设置**直接引用 `CONFIG_DEFAULTS`**（`deps.readSettings?.() ?? CONFIG_DEFAULTS`），不另立默认值常量；缺省观察源不并入。
  - `resolve` 每次现取最新快照：读设置 → 两开关全关直接返回 `[]` → 打开入口启用时才探测已装编辑器 → 交构造器产出。复制行不依赖探测结果，关闭入口不再发 `/editors` 请求。
  - 工作区编辑器行不再平铺：允许动作集只剩「父项 `openWith`（子项为可见编辑器）+ 顶层复制行 `copy-path`」；子项标签仍为「在 {name} 中打开」，顺序与显隐交给 `editorPreferences`。
  - 分隔线口径固定为 `{ parent: true, copy: true }`：父项在场时父项带分隔线、复制行再带一条；父项缺席（关入口或无可见编辑器）时由首项复制行承接，构造器保证同一行只落一次。
  - 中止（`signal.throwIfAborted` + 每次 await 后复检）、注销（`disposed` 复检 + 幂等注销）与异步结果丢弃语义保留；`observe` 返回 locale 源与设置源。
- `packages/dsh-open-in-editor/tests/client/components/menu/workspace-menu-contribution.spec.ts`：34 例重写（原 26 例改写 + 新增 8 例），新增 `makeSettings` 设置夹具（可读、可写、带可观察源）与 `parentOf` / `childActionsOf` / `topLevelEditorIds` 断言辅助。
  - 新规则断言：折叠形态（顶层只有 `openWith` + `copy-path`、编辑器行不出现在顶层）、子项图标变体与内联数据、偏好排序与隐藏、`showWorkspaceMenu` 与 `showCopyDirectory` 四态组合、两开/首项/复制行三条分隔线口径、无可见编辑器（空表、探测失败、全部隐藏）只留复制行、缺省设置按 `CONFIG_DEFAULTS`、设置变化后重解析取最新快照。
  - 既有语义用例保留：注册 id/target/order、注销幂等与注销后不产出、locale 重解析（zh/en 文案）、abort 与过期解析丢弃、打开失败提示、在飞去重、注销后动作不执行、复制行成功/失败路径。
- 边界：只改这两个文件 + 三份规格产物；未改会话贡献（已完成）、`src/client/index.ts`（4.1）、构造器 / 配置读取 / 设置卡、共享包与宿主、`tasks.md`；未创建提交；未引入 feature flag。

## 证据明细

- TDD RED：`task-back/impl-2.4-red.log`——新断言先落盘后同命令 RC=1，`Test Files 1 failed (1)` / `Tests 26 failed | 8 passed (34)`（旧实现工作区为平铺编辑器行、无 `readSettings`/`settingsSource`、无折叠父项）。
- TDD GREEN：`task-back/impl-2.4.log` CMD 1 RC=0，`Test Files 1 passed (1)` / `Tests 34 passed (34)`。
- `pnpm -C packages/dsh-open-in-editor typecheck` RC=0（CMD 2，仅 `$ tsc --noEmit`，无诊断）。
- `pnpm exec oxfmt --check` 两改动文件 RC=0（CMD 3，`All matched files use the correct format.`）；`pnpm exec oxlint --config .oxlintrc.json --format=unix --deny-warnings` 同两文件 RC=0、无诊断（CMD 4）。
- 全包 `pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` RC=1（CMD 5）：38 文件 34 通过、732 用例 720 通过、12 条红点。
  - 本票目标文件 34/34 全绿。
  - 既有 4 条（与 2.1 / 2.2 / 2.3 回执同一批，非本票引入）：`open-in-editor-fields.spec.ts` ×3（1.2 扩键遗留字段表，3.2 / 3.3 承接）、`settings-card.spec.tsx` ×1（2.1 字典改动的下游字面断言，3.3 承接）。
  - 菜单形状过期的 8 条（**未修改，如实记录**，全部归 4.1 的组合根 / 集成面）：`tests/client-index.spec.ts` ×1、`tests/client/components/menu/menu-service-integration.spec.tsx` ×7。其中 2.3 已登记的 5 条（1 + 4）之外新增 3 条，均因工作区目标由平铺行变为「父项 + 顶层复制行」而失效——`menu-service-integration.spec.tsx` 内工作区列表形状断言（`expected ['openWith','copy-path'] to deeply equal ['editor:zed', …]`）、打开成功/失败用例按 `editor:<id>` 查找工作区动作、以及「工作区关闭 → 整块贡献消失」的挂载门断言。
- 规格产物不含本机绝对路径：两份日志的 worktree 绝对前缀已改写为 `.`，本机绝对路径 0 命中。

## 可观察完成逐条

1. 工作区贡献测试通过：`workspace-menu-contribution.spec.ts` 34/34 绿（含折叠形态、开关组合、首项与复制行分隔线、无可见编辑器、失败提示、注销幂等）。
2. 菜单中不再出现平铺编辑器行：顶层动作 id 恒为 `['openWith', 'copy-path']` 的子集，编辑器行只出现在 `openWith.children` 内；断言 `topLevelEditorIds(actions)` 为空。

## 设计契约核对

- design「WorkspaceMenuContribution · Responsibilities & Constraints」：id/order 不变、编辑器行不再平铺、读取三键并交构造器、首项（父项或父项关闭时的复制行）前带分隔线且两行同时存在时复制行再带一条、直接用目标 `path` 不做会话路径解析——逐条落地。
- design「Contracts」：贡献契约沿用 `ContextMenuContribution<'workspace'>`，新增 `readSettings` 与 `settingsSource` 依赖（可选，缺省按默认值）。
- design「System Flows · 菜单解析与分隔线」：设置快照 → 两门判定 →（入口启用）探测编辑器 → 构造器 → 分隔线规则；两门全关时不探测。
- 2.2 回执的调用口径逐字沿用：工作区传 `{ parent: true, copy: true }`（父项缺席时分隔线落到首项复制行，复制行不进入子菜单）。
- Testing Strategy「集成测试 · 工作区贡献」中属于本贡献单测面的条目（折叠父项、首项与复制行分隔线、两开关组合）已在本 spec 内覆盖；跨贡献集成面（三目标共享、挂载门）留 4.1。

## Status Report

- STATUS: READY_FOR_REVIEW
- TASK: 2.4
- TASK_BRIEF: 工作区菜单把编辑器行折叠进「在应用中打开」子菜单、复制行顶层化，按 `showWorkspaceMenu` 与 `showCopyDirectory` 独立过滤，父项或首项复制行前带分隔线且两行同时存在时复制行前再带一条，补齐贡献测试
- FILES_CHANGED: packages/dsh-open-in-editor/src/client/components/menu/workspace-menu-contribution.ts, packages/dsh-open-in-editor/tests/client/components/menu/workspace-menu-contribution.spec.ts, .kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-2.4.log, .kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-2.4-red.log, .kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-2.4.md
- REQUIREMENTS_CHECKED: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 4.2, 4.3, 4.5, 5.1, 5.2, 5.5, 5.6
- DESIGN_CHECKED: Components and Interfaces · WorkspaceMenuContribution（Responsibilities & Constraints 四条 + Contracts）与 EditorMenuActionBuilder（复用口径）、System Flows · 菜单解析与分隔线、Requirements Traceability（1.x / 2.x / 4.2-4.5 / 5.1-5.2 / 5.5-5.6）、Testing Strategy · 单元测试与集成测试
- RED_PHASE_OUTPUT: task-back/impl-2.4-red.log — RC=1，`Test Files 1 failed (1)`，`Tests 26 failed | 8 passed (34)`
- TESTS_RUN: 目标 `pnpm exec vitest run tests/client/components/menu/workspace-menu-contribution.spec.ts --maxWorkers=1` RC=0（1 文件 / 34 用例全通过）；`pnpm -C packages/dsh-open-in-editor typecheck` RC=0；`pnpm exec oxfmt --check`（改动 2 文件）RC=0；`pnpm exec oxlint --config .oxlintrc.json --format=unix --deny-warnings`（改动 2 文件）RC=0；`pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` RC=1（38 文件 / 732 用例，720 通过；12 条红点 = 既有 4 条 + 菜单形状过期 8 条，见「证据明细」）
- EVIDENCE: .kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-2.4.log（CMD 1-5 的命令、RC 与失败清单）、.kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-2.4-red.log（RED 原始输出）、.kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-2.4.md（本回执）
- BLOCKERS: 无
- NEXT: 4.1 接线时把 `readSettings: () => ({ showWorkspaceMenu: readWorkspaceMenuConfig(scope).enabled, showCopyDirectory: readShowCopyDirectory(scope), editorPreferences: readEditorPreferences(scope) })` 与 `settingsSource: settingsObservableSource(scope)` 传入，并把工作区挂载门改为 `showWorkspaceMenu || showCopyDirectory`；同时收口 8 条菜单形状过期的集成断言（`tests/client-index.spec.ts` ×1、`menu-service-integration.spec.tsx` ×7）与既有 4 条下游红点（3.2 / 3.3）
