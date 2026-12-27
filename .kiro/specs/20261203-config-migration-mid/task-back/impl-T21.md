---
STATUS: DONE
TASK: 2.1
RC: 0
EVIDENCE: task-back/logs/test-figma-21.log
---

## 变更摘要

- 新建 `src/client/components/settings/figma-mcp-fields.ts`：导出 `FIGMA_MCP_FIELDS`（`readonly ConfigFieldSpec[]`），唯一一项 `{ kind: 'boolean', field: 'enabled', labelKey: KEY.enabledLabel, hintKey: KEY.enabledDesc, defaultValue: CONFIG_DEFAULTS.enabled }`；默认值只从包内既有 `CONFIG_DEFAULTS.enabled` 取，未另立常量；不声明 `disabledReasonKey`。
- 本包字典 `src/client/i18n/index.ts`：`KEY` 补 `settingsResetDefault` / `settingsInvalidValue`（键名与字面量均与 M1 先例 `dsh-cost-panel` 同名同形），zh 补「恢复默认」「取值不合法」、en 补「Restore default」「Invalid value」；zh 复位文案逐字为「恢复默认」，无「重置」字样。
- 新建 `tests/client/components/settings/figma-mcp-fields.spec.ts`（12 条）：字段数 = 配置项数 = 1、字段名与 `CONFIG_DEFAULTS` 键逐字一致、默认值表 = `{ enabled: false }` = `CONFIG_DEFAULTS`、形态只有 `boolean`、无 `disabledReasonKey`、标签/说明的成品文案在 zh 与 en 两侧均可查、两条新字典键在 `KEY` 与 zh/en 词条表各存在。
- 未触碰共享包、另两包、聚合 Tab、注册点与 `tasks.md`；无 `TODO` / `TBD` / `FIXME`。

## 证据明细

- RED：`pnpm -C packages/dsh-figma-mcp test` → `RC=1`，`FAIL tests/client/components/settings/figma-mcp-fields.spec.ts`，`Error: Cannot find module '../../../src/client/components/settings/figma-mcp-fields.ts'`；其余 18 个既有 spec 文件、457 条用例全绿（基线通过），失败 1 条套件。日志 `task-back/logs/test-figma-21-red.log`。
- GREEN：`pnpm -C packages/dsh-figma-mcp test` → `RC=0`，`Test Files 19 passed (19)` / `Tests 469 passed (469)`（457 基线 + 12 新增；本仓 `test` 恒跑全包，无过滤）。日志 `task-back/logs/test-figma-21.log`。
- 类型：`pnpm -C packages/dsh-figma-mcp typecheck` → `RC=0`（`tsc --noEmit` 无输出）。日志 `task-back/logs/typecheck-figma-21.log`。
- 静态核对：`grep -n '重置' packages/dsh-figma-mcp/src/client/i18n/index.ts` → RC=1（零命中）；`grep -rn 'TODO\|TBD\|FIXME'` 三个改动文件 → RC=1（零命中）。
- 设计对照：字段表形状与 `design.md`「Components and Interfaces → 包内字段表」的样例外，`KEY` 具体键名取包内字典既有 `enabledLabel` / `enabledDesc`（design 样例写的 `settingsEnabled` / `settingsEnabledHint` 在包内无对应键，改名会牵连本票边界外的卡）。

## CONCERNS

- design 样例的 `labelKey: KEY.settingsEnabled` / `hintKey: KEY.settingsEnabledHint` 在包内字典不存在；本票按「字段名与包内配置键逐字一致、文案已有键不另立」复用了既有 `KEY.enabledLabel` / `KEY.enabledDesc`（值与 `settings.enabled.label` / `settings.enabled.desc` 一致）。若 3.1 的卡改写要按 design 字面改名，应作为那条票的重命名动作，而不是本票新增重复键。
- 两条新键的字面量取 M1 先例的驼峰形（`'settingsResetDefault'`），与本包既有 `.` 分隔键（`settings.enabled.label`）风格并存；这是任务票「按 M1 先例、不另立键名」的直接结果，消费方经 `KEY` 引用、不受影响。
