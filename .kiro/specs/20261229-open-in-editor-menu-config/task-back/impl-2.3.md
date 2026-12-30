---
STATUS: READY_FOR_REVIEW
TASK: 2.3
RC: typecheck=0 targeted=0 full-package=1
EVIDENCE: .kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-2.3.log, .kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-2.3-red.log
---

## 变更摘要

- `packages/dsh-open-in-editor/src/client/components/menu/session-menu-contribution.ts`：撤回自带的行构造，改为接线共用构造器 `buildEditorMenuActions`（2.2）。
  - 新增设置面 `SessionMenuSettings`（`openEntry` / `copyEntry` / `preferences`）与依赖字段 `readSettings`、`settingsSource`，二者可选：缺省按 `DEFAULT_SETTINGS`（两开关同开、偏好为空，与 host schema 默认值一致）与「不并入观察源」处理，故既有装配（4.1 前的 `client/index.ts`）不改也能工作。
  - `resolve` 每次现取最新快照：读设置 → 两开关全关直接返回 `[]` → 解析会话路径 → 打开入口启用时才探测已装编辑器 → 交构造器产出。复制行不再依赖探测结果，关闭打开入口不再发 `/editors` 请求。
  - 允许动作集只剩「父项 + 顶层复制行」：父项文案/图标、子项顺序与显隐、复制行顶层化、失败提示、在飞去重、注销后不执行，全部由构造器决定；本文件不再出现 `writeClipboard` / `openEditor` / 图标 key 的直接引用。
  - 分隔线口径固定：`session` 传 `{ parent: false, copy: true }`，`sessionHeader` 传 `{ parent: true, copy: true }`——会话头保留既有父项前分隔线，复制行作为顶层行各带一条；父项缺席时首项复制行承接分隔标记，构造器保证同一行只落一次。
  - 路径解析（显式 path → worktree → 会话 cwd）、中止（`signal.throwIfAborted` + 每次 await 后复检）、注销（`disposed` 复检 + 幂等注销）与异步结果丢弃语义逐条保留。
- `packages/dsh-open-in-editor/tests/client/components/menu/session-menu-contribution.spec.ts`：32 例（原 24 例改写 + 新增 8 例），新增 `makeSettings` 设置夹具（可读、可写、带可观察源）。
  - 新规则断言：父项文案「在应用中打开 / Open in」、子项按 `editorPreferences` 排序并隐藏关闭项、复制行顶层化且不进子菜单、两个目标的分隔线口径、全部隐藏时只留复制行。
  - 开关组合四态（两开 / 关入口 / 关复制 / 两关）逐条断言，关入口与两关两例同时断言不探测编辑器；设置观察源并入 `observe` 且设置变化后重解析取最新快照；缺省 `readSettings` 按默认值。
  - 既有语义用例保留：双目标注册与幂等注销、路径回退与 worktree 优先、cwd 晚到、失败提示（zh/en 打开失败、复制失败）、在飞去重、取消与过期解析丢弃、注销后动作不执行。
- 边界：只改这两个文件 + 三份规格产物；未改 `workspace-menu-contribution.ts`（2.4）、`src/client/index.ts`（4.1）、`editors-api` / `register.ts` / 构造器 / 设置卡、共享包与宿主、`tasks.md`；未创建提交；未引入 feature flag（临时或无）。

## 证据明细

- TDD RED：`task-back/impl-2.3-red.log`——新断言先落盘后同命令 RC=1，`Test Files 1 failed (1)` / `Tests 17 failed | 15 passed (32)`（旧实现父项文案仍为「打开方式」、复制行仍在子菜单、无 `readSettings`/`settingsSource`）。
- TDD GREEN：`task-back/impl-2.3.log` CMD 1 RC=0，`Test Files 1 passed (1)` / `Tests 32 passed (32)`。
- `pnpm -C packages/dsh-open-in-editor typecheck` RC=0（CMD 2，仅 `$ tsc --noEmit`，无诊断）。
- `pnpm exec oxfmt --check` 两改动文件 RC=0（CMD 3，`All matched files use the correct format.`）；`pnpm exec oxlint --config .oxlintrc.json --format=unix --deny-warnings` 同两文件 RC=0、无诊断（CMD 4）。
- 全包 `pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` RC=1（CMD 5）：38 文件 34 通过、722 用例 713 通过、9 条红点。
  - 本票消除的 3 条：`session-menu-contribution.spec.ts` 原父项字面 `'打开方式'` 与折叠结构断言已随新规则改写，该文件 32/32 全绿。
  - 既有 4 条（与 2.1 / 2.2 回执记录的同一批一致，非本票引入）：`open-in-editor-fields.spec.ts` ×3（1.2 扩键遗留字段表，3.2 / 3.3 承接）、`settings-card.spec.tsx` ×1（2.1 字典改动的下游字面断言，3.3 承接）。
  - 本票行为变更引出的 5 条过期断言（**未修改，如实记录**）：均为「会话菜单顶层只有 `openWith`、复制行在子菜单内」的旧形状断言——`tests/client-index.spec.ts` ×1、`tests/client/components/menu/menu-service-integration.spec.tsx` ×4。这两处的会话形状随 2.3 变为「父项 + 顶层复制行」，但其主体是组合根 / 三目标集成面（4.1 的 `_Boundary: ClientCompositionRoot_`，且 2.4 将同步扰动同一文件的 workspace 断言），故按「不改客户端组合根」的边界约束留给 4.1 一次性改写，避免与 2.4 并行改同一测试文件。
- 规格产物不含本机绝对路径：两份日志的 worktree 绝对前缀已改写为 `./`，本机绝对路径 0 命中。

## 可观察完成逐条

1. 会话贡献测试通过：`session-menu-contribution.spec.ts` 32/32 绿（含新增的双开关、设置重解析、偏好排序隐藏、分隔线、无编辑器/全隐藏、失败提示、注销幂等）。
2. 父项与复制行行为符合新规则：父项 id `openWith` / 文案「在应用中打开」/ 官方箭头图标 / 仅打开入口启用且有可见编辑器时出现、子项只含编辑器；复制行 id `copy-path` 恒为顶层、由 `showCopyDirectory` 独立控制、`separatorBefore` 由目标口径决定；两开关互不控制对方。

## 设计契约核对

- design「SessionMenuContribution · Responsibilities & Constraints」：id/order 不变、两目标共用同一解析、`observe` 返回 locale + 会话列表 + 设置 scope 源、`resolve` 读三键并交构造器——逐条落地。
- design「Contracts」：贡献契约沿用 `ContextMenuContribution<'session' | 'sessionHeader'>`，新增依赖字段 `readSettings` 与 `settingsSource`（可选，缺省按默认值）——签名与可选性一致。
- design「System Flows · 菜单解析与分隔线」：设置快照 → 两门判定 →（入口启用）解析编辑器 → 构造器 → 分隔线规则；复制门不依赖编辑器探测。
- 2.2 回执的调用口径逐字沿用：`session` 传 `{ parent: false, copy: true }`、`sessionHeader` 传 `{ parent: true, copy: true }`，父项缺席时首项复制行承接分隔标记且不重复。
- Testing Strategy「集成测试 · 会话 session / sessionHeader 贡献」中属于本贡献单测面的条目（父项文案/图标、可见编辑器顺序、复制行顶层化、开关独立性、分隔线、注销）已在本 spec 内覆盖；跨贡献的集成面（三目标共享、挂载门）归 4.1。

## Status Report

- STATUS: READY_FOR_REVIEW
- TASK: 2.3
- TASK_BRIEF: 会话行/标题与会话头两个目标改用共用动作构造器（父项「在应用中打开」、复制行顶层化、子项按 `editorPreferences` 过滤排序），保留会话头父项前分隔线且复制行按规则再带分隔线、不重复，按 `showMenuItems` 与 `showCopyDirectory` 独立过滤并通过设置观察源重解析，保持路径解析/取消/注销/异步丢弃语义，补齐贡献测试
- FILES_CHANGED: packages/dsh-open-in-editor/src/client/components/menu/session-menu-contribution.ts, packages/dsh-open-in-editor/tests/client/components/menu/session-menu-contribution.spec.ts, .kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-2.3.log, .kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-2.3-red.log, .kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-2.3.md
- REQUIREMENTS_CHECKED: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 4.1, 4.3, 4.5, 5.3, 5.4, 5.5, 5.6
- DESIGN_CHECKED: Components and Interfaces · SessionMenuContribution（Responsibilities & Constraints 四条 + Contracts）与 EditorMenuActionBuilder（复用口径）、System Flows · 菜单解析与分隔线、Requirements Traceability（1.x / 2.x / 4.x / 5.3-5.6）、Testing Strategy · 单元测试与集成测试
- RED_PHASE_OUTPUT: task-back/impl-2.3-red.log — RC=1，`Test Files 1 failed (1)`，`Tests 17 failed | 15 passed (32)`
- TESTS_RUN: 目标 `pnpm exec vitest run tests/client/components/menu/session-menu-contribution.spec.ts --maxWorkers=1` RC=0（1 文件 / 32 用例全通过）；`pnpm -C packages/dsh-open-in-editor typecheck` RC=0；`pnpm exec oxfmt --check`（改动 2 文件）RC=0；`pnpm exec oxlint --config .oxlintrc.json --format=unix --deny-warnings`（改动 2 文件）RC=0；`pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` RC=1（38 文件 / 722 用例，713 通过；9 条红点 = 既有 4 条 + 本票行为变更引出的 5 条集成形状断言，见「证据明细」）
- EVIDENCE: .kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-2.3.log（CMD 1-5 的命令、RC 与失败清单）、.kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-2.3-red.log（RED 原始输出）、.kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-2.3.md（本回执）
- BLOCKERS: 无
- NEXT: 2.4 可开工（工作区沿用 `{ parent: true, copy: true }` 与同一构造器）；4.1 接线时把 `readSettings: () => ({ openEntry: readShowMenuItems(scope), copyEntry: readShowCopyDirectory(scope), preferences: readEditorPreferences(scope) })` 与 `settingsSource: settingsObservableSource(scope)` 传入，并把挂载门改为两开关 OR；同时收口 5 条会话形状过期的集成断言（`tests/client-index.spec.ts` ×1、`tests/client/components/menu/menu-service-integration.spec.tsx` ×4）与既有 4 条下游红点（3.2 / 3.3）
