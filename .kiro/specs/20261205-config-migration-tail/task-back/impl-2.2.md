---
STATUS: READY_FOR_REVIEW
TASK: 2.2
RC: 0
EVIDENCE: task-back/logs/impl-2.2.log
---

## 变更摘要

- 新建 `packages/dsh-prompt-hub/src/client/components/settings/fields.ts`：导出 `PROMPT_BUTTON_FIELD`（`kind: 'boolean'`、`field: 'promptButtonEnabled'`、`labelKey` 复用既有 `KEY.settingsRowPromptButton`、新增 `hintKey`、`defaultValue` 引用 `CONFIG_DEFAULTS.promptButtonEnabled`）与 `PROMPT_HUB_FIELDS`。
- i18n：`KEY` 新增 `settingsHintPromptButton: 'settings.hintPromptButton'`，`zh` / `en` 各补一条说明文案（en 无 CJK、两侧非空）。
- 测试：新建 `tests/client/components/settings/fields.spec.ts` 5 例，锁表长/形态、字段名与 `CONFIG_DEFAULTS` 键逐字一致、默认值表 `{ promptButtonEnabled: true }` 与 `CONFIG_DEFAULTS` 相等、规格只带取词键、两键在 zh / en 均非空。
- RED→GREEN：RED 因字段表模块不存在 RC=1（1 failed / 20 passed，535 passed）；GREEN RC=0（21 files / 544 tests passed）；typecheck RC=0；oxfmt --check RC=0。
- 未触碰 `prompt-hub-settings-card.tsx`、`settings/register.ts`、`client/index.ts`、`packages/dsh-plugin-shared/**` 与 `tasks.md`。

## 证据明细

- 实际读到的 spec 节号：`requirements.md` 需求 2 验收标准 **2.2**（一项布尔配置，带标签与说明）与 **2.5**（文案可在包字典 `zh` / `en` 查到）；`design.md` **§File Structure Plan**（`packages/dsh-prompt-hub/src/client/components/settings/fields.ts` 新建立点）、**§Components and Interfaces → #### UiPlusFields**（字段表契约模板：只带取词键、默认值取 `CONFIG_DEFAULTS`）、**#### PromptHubFields / PromptHubSettingsCard**（单条布尔字段、其余契约同形）。契约真源只读：`packages/dsh-plugin-shared/src/client/components/settings/config-field-specs.ts` 的 `ConfigFieldSpec` / `ConfigFieldBase`。
- RED：`task-back/logs/impl-2.2-red.log` — `Error: Cannot find module '.../src/client/components/settings/fields.ts'`；`Test Files 1 failed | 20 passed (21)`、`Tests 535 passed`、RC=1。
- GREEN：`task-back/logs/impl-2.2.log` — `Test Files 21 passed (21)`、`Tests 544 passed (544)`、RC=0（新增 5 例 + 字典新增键带出的 4 例参数化断言）。
- typecheck：`task-back/logs/impl-2.2-typecheck.log` — `tsc --noEmit` RC=0。
- 格式：`oxfmt --check` 对三个改动文件 RC=0（首次检查 i18n 长行不合规，已按 oxfmt 折行，diff 仅新增 5 行）。
- 改动面（`git status --porcelain`）：`M packages/dsh-prompt-hub/src/client/i18n/index.ts`、`?? packages/dsh-prompt-hub/src/client/components/settings/fields.ts`、`?? packages/dsh-prompt-hub/tests/client/components/settings/fields.spec.ts`。
