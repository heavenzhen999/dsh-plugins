---
STATUS: DONE
TASK: 2.2
RC: 1（仅 L1d 红，5.2 承接；新 spec 13/13、typecheck 0）
EVIDENCE: task-back/logs/test-oie-22-red.log, task-back/logs/test-oie-22.log, task-back/logs/test-oie-22-spec.log, task-back/logs/typecheck-oie-22.log
---

## 变更摘要

- 新建 `src/client/components/settings/open-in-editor-fields.ts`：导出 `OPEN_IN_EDITOR_FIELDS`（`readonly ConfigFieldSpec[]`），恰三项 `{ kind: 'boolean', field, labelKey, hintKey, defaultValue }`——`showMenuItems` / `showWorkspaceMenu` / `showWorkspaceEditorRows`，键序逐位等于 `src/shared/config.ts` 的 `CONFIG_DEFAULTS` 键序（`src/behaviors/config.ts` 的 schema 键序同向，亦即屏 SC-06 的字段顺序）。默认值只从 `CONFIG_DEFAULTS` 取（包内唯一默认值出处，schema 侧 `.default(CONFIG_DEFAULTS.x)` 也指向它），未写第二份 `true` 字面量。标签 / 说明复用三行既有 `KEY`（`showMenuItemsLabel` 等），不另立字段文案；不声明 `disabledReasonKey`（第三项联动判据留给 3.3 的卡）。
- 本包字典 `src/client/i18n/index.ts`：`KEY` 补三键——`settingsResetDefault` / `settingsInvalidValue`（键名与字面量均与 M1 先例 `dsh-cost-panel`、同波 2.1 同形）、`showWorkspaceEditorRowsDisabledReason`（`settings.showWorkspaceEditorRows.disabledReason`，沿用本包点分键风格）；zh / en 各补三条成品文案。zh 复位文案逐字「恢复默认」。联动禁用原因是 **`{field}` 模板**：zh `「{field}」未打开，该选项不可用；先打开「{field}」，再来设置这里。`，en `"{field}" is off, so this option is unavailable; turn "{field}" on first, then set this item.`——相邻项标签只在本包字典存一份，卡侧（3.3）用 `fmt` 注入 `KEY.showWorkspaceMenuLabel` 取词，改标签不会让原因静默失真。
- 新建 `tests/client/components/settings/open-in-editor-fields.spec.ts`（13 条）：字段数 = 配置项数 = 3、字段名与 `CONFIG_DEFAULTS` 键逐字一致、键序同时逐位等于 `CONFIG_DEFAULTS` 与 SC-06 顺序、形态只有 `boolean`、默认值表三键全 `true` 且与 `CONFIG_DEFAULTS` 同源、源码无 `defaultValue: true/false` 第二份字面量、无 `disabledReasonKey`、标签/说明取词键在 zh/en 双侧可查、三条新键在 `KEY` 与 zh/en 各存在、zh 复位逐字「恢复默认」全文无「重置」、联动原因是 `{field}` 模板且不内联标签原文、`fmt` 注入后含不可用语义与恢复动作且占位符不留残。
- 已按评审回退越界文件：`tests/client/i18n/locales.spec.ts` 整文件恢复到 HEAD，无任何改动。

## 证据明细

- RED：`pnpm -C packages/dsh-open-in-editor test` → `RC=1`，`FAIL tests/client/components/settings/open-in-editor-fields.spec.ts`，`Error: Cannot find module '../../../src/client/components/settings/open-in-editor-fields.ts'`；其余 31 个 spec 文件、638 条用例全绿（基线通过）。日志 `task-back/logs/test-oie-22-red.log`。
- 包级 test（预期中间态）：`pnpm -C packages/dsh-open-in-editor test` → `RC=1`，`Test Files 1 failed | 31 passed (32)` / `Tests 1 failed | 650 passed (651)`；唯一红点是 `tests/client/i18n/locales.spec.ts > L1d`（字典键集闭集锁，`tests/**` 归 5.2，本票未触碰）。日志 `task-back/logs/test-oie-22.log`。
- 本票新 spec 独立复跑：`cd packages/dsh-open-in-editor && npx vitest run tests/client/components/settings/open-in-editor-fields.spec.ts` → `RC=0`，`Test Files 1 passed (1)` / `Tests 13 passed (13)`（证明三条新键的存在性与模板断言不依赖 `locales.spec` 的白名单）。日志 `task-back/logs/test-oie-22-spec.log`。
- 类型：`pnpm -C packages/dsh-open-in-editor typecheck` → `RC=0`（`tsc --noEmit` 无输出）。日志 `task-back/logs/typecheck-oie-22.log`。
- 静态核对：`grep -n '重置' src/client/i18n/index.ts` → RC=1（零命中）；`grep -n 'disabledReasonKey' src/client/components/settings/open-in-editor-fields.ts` → RC=1（零命中）；三个改动文件 `oxlint --deny-warnings` → RC=0，`oxfmt --check` → RC=0。日志 `task-back/logs/lint-oie-22.log`、`task-back/logs/fmt-oie-22.log`。
- 边界核对：`git status --short` 中本票改动只有 `src/client/i18n/index.ts` 与两个新文件；工作树内另有 2.3 票的 `dsh-git-worktree` 改动，非本票所写。

## CONCERNS

- 已回退 `tests/client/i18n/locales.spec.ts` 的越界 hunk（整文件恢复到 HEAD），L1d 红由 5.2 承接；本票按「中间态」条款交付 1 条红，未再为让门禁变绿改动后续票文件。
- 联动禁用原因改为 `{field}` 模板：标签原文只在 `KEY.showWorkspaceMenuLabel` 一处，3.3 的卡按 `fmt(t(KEY.showWorkspaceEditorRowsDisabledReason), { field: t(KEY.showWorkspaceMenuLabel) })` 取词即可；本票不碰卡、不改消费方式。
- 联动禁用原因的取词键命名无 M1 先例（M1 只有复位 / 非法值两键）：本票按本包既有 `settings.<field>.<suffix>` 点分风格命名 `settings.showWorkspaceEditorRows.disabledReason`；若 3.3 另有命名约定，应由该票改键名而不是新增重复键。
- design 的「包内字段表」样例只给了 figma 的 `settingsEnabled` 字面示意；本票按「字段名与包内配置键逐字一致、字段文案已有键不另立」复用三行既有 `KEY`（与 2.1 的同样处理一致），未新增 `settingsShowMenuItems` 一类重复键。
