---
STATUS: READY_FOR_REVIEW
TASK: 1.2
RC: typecheck=0 test=1
EVIDENCE: .kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-1.2.log, .kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-1.2-red.log
---

## 变更摘要

- `packages/dsh-open-in-editor/src/shared/config.ts`：`CONFIG_DEFAULTS` 增 `showCopyDirectory: true` 与 `editorPreferences: []`（显式 `readonly EditorPreference[]`），四键顺序 = `showMenuItems` / `showWorkspaceMenu` / `showCopyDirectory` / `editorPreferences`。
- `packages/dsh-open-in-editor/src/shared/types/config.ts`、`src/shared/types/index.ts`：新增值对象 `EditorPreference { id; visible }`；`ConfigValues` 扩到四键（`editorPreferences: readonly EditorPreference[]`），`Config` 侧对应 `Volatile<readonly EditorPreference[]>`，并按契约导出。
- `packages/dsh-open-in-editor/src/host/behaviors/config.ts`：新增 `editorPreferenceSchema`（`id` 默认空串、`visible` 默认 `true`，两元素字段各带默认值）；四键全标 `.volatile()`，布尔三键的 `.default(...)` 指向 `CONFIG_DEFAULTS`，数组 `.default([...CONFIG_DEFAULTS.editorPreferences])` 因 schemastery `.default` 只接受可变数组而取真源副本（仍同源）；模块内两处「两键」注释就地改为「四键」。
- `packages/dsh-open-in-editor/tests/host/behaviors/config.spec.ts`：schema 契约从两键改写为四键，15 条覆盖四键默认值（schema `meta.default` 与 `CONFIG_DEFAULTS` 同源、键序）、偏好数组按设置表单写入形状 `{ id, visible }` 原样 round-trip、元素字段默认值、非法元素（非布尔 `visible` / 非字符串 `id` / 非对象元素 / 整体非数组）拒收、旧键（`showWorkspaceEditorRows`、`showCopyPath`、`customCommands`、`workspaceMenuItems`）静默忽略。
- `packages/dsh-open-in-editor/tests/host/behaviors/index.spec.ts`：`makeConfig` 替身补齐两个新键（类型面扩到四键后编译必需），未改任何断言。
- 边界：未改 `.kiro/specs/**` 下 tasks.md，未创建提交，未改共享包，未引入 feature flag，改动仅落在 `_Boundary: ConfigSchemaAndDefaults_` 及其类型/测试同步面。

## 证据明细

- TDD RED 原始输出：`.kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-1.2-red.log`；RED 态由临时回退四个实现文件到 HEAD 版本（保留新测试）构造，`pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` 得 RC=1、12 条新断言全红且失败文件仅 `tests/host/behaviors/config.spec.ts`；随后按 `sha256` 校验逐字节恢复实现（恢复前后四文件摘要一致）。
- TDD GREEN：恢复实现后 `tests/host/behaviors/config.spec.ts` 15/15 全绿（RC=0）。
- `pnpm -C packages/dsh-open-in-editor typecheck`：RC=0（`tsc --noEmit` 无输出）。
- `pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1`：RC=1；35/36 测试文件、650/653 用例通过。唯一红点为 `tests/client/components/settings/open-in-editor-fields.spec.ts` 的 3 条断言（字段数 / 字段名 / 默认值表与 `CONFIG_DEFAULTS` 的同源不变量）——该文件属设置卡字段面，扩行需 i18n 文案键（票 2.1）与三布尔行接线（票 3.3），不属本票边界，留待 2.1 / 3.3 承接，本票未越界改它。
- 可观察完成：四键 schema 与默认值测试通过；`showCopyDirectory` 与 `editorPreferences` 经 schema 解析接受写入（round-trip 用例即宿主设置服务 `{ op: 'set', path: ['editorPreferences'], value }` 的写入形状）。
