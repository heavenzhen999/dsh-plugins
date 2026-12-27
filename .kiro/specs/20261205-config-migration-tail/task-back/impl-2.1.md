---
STATUS: READY_FOR_REVIEW
TASK: 2.1
RC: 0
EVIDENCE: task-back/logs/impl-2.1.log
---

# 2.1 · dsh-ui-plus 字段表与字典键

## 变更摘要

- 新建 `packages/dsh-ui-plus/src/client/components/settings/ui-plus-fields.ts`：`UIPLUS_FIELDS` 两项——`modelBadge`（`select`，三值）→ `enabled`（`boolean`），默认值逐项取 `CONFIG_DEFAULTS`，不写第二份字面量。
- 三值选项以 `satisfies readonly { value: ModelBadgeMode; labelKey: UiPlusKey }[]` 在编译期锁住；取值与 `ConfigValues.modelBadge` 联合类型逐字一致，三枚选项键复用既有 `KEY.modelBadgeOption*`。
- 取词键：两项各 `labelKey`（沿用 `KEY.modelBadgeLabel` / `KEY.enabledLabel`）；`modelBadge.hintKey` 沿用既有 `KEY.modelBadgeDescription`（不新造文案）；`enabled.hintKey` 取新增常态说明键。
- i18n 新增四键（zh / en 同集）：`enabledHint`（常态）、`enabledOffHint`（假态：工具未注册给模型 + 把启用字段打开并保存）、`settingsInvalidValue`（取值不合法）、`settingsResetDefault`（逐字「恢复默认」，沿用宿主词典；包内原本无同名键，故本票补上供 3.1 取词）。
- 未触碰：`packages/dsh-plugin-shared/**`、`ui-plus-settings-card.tsx`、`register.ts`、`tasks.md`、其它包；未提交、未 `git add`。
- 票面口径差异（不阻断，报评审裁）：票面「zh / en 各补两键」列的是假态键 + `settingsInvalidValue`，但 design「新增启用字段常 / 假两态说明键」与需求 1.2「两项各带标签与说明」都要求常态说明键；本票按 design 落成「常态 + 假态」两枚说明键，另补非法值与复位键（共四键）。

## 证据明细

- **RED（先写用例）**：`pnpm -C packages/dsh-ui-plus test -- --maxWorkers=1` → RC=1，`Error: Cannot find module '.../src/client/components/settings/ui-plus-fields.ts'`（14 个用例文件 1 个收集失败，192 个既有用例仍过）。日志：`task-back/logs/impl-2.1-red.log:54`。
- **GREEN**：同命令 → RC=0，14 文件 / 209 用例全过（基线 192 + 新增 17）。日志：`task-back/logs/impl-2.1.log`。
- **类型**：`pnpm -C packages/dsh-ui-plus typecheck` → RC=0（reset 四键与 `satisfies` 的编译期锁在 tsc 面生效）；日志 `task-back/logs/typecheck-2.1.log`。
- **格式 / 静态**：`pnpm exec oxfmt --check`（三个改动文件）RC=0；`pnpm exec oxlint --config .oxlintrc.json --deny-warnings`（同三文件）RC=0。
- **关键用例读数**：默认值表 = `{ modelBadge: 'always', enabled: true }` 且等于 `CONFIG_DEFAULTS`；三值 = `['always','mainOnly','never']`；全部 `labelKey` / `hintKey` / `options[].labelKey` 在 zh / en 命中；字段表源码代码面（去注释）零中文；假态 zh 含「未注册给模型」与「打开并保存」、en 含 `not registered` 与 `save`；zh 字典全文不含「重置」。
- **Requirements**：1.2（两项各带标签与说明）、1.5（三值下拉 / 布尔开关形态）、3.1（假态说明含恢复动作）、3.3（文案取自包字典、按 `hintKey` 可逐条定位）。
- **Design**（`design.md` 无编号节，按标题与行号记）：`Components and Interfaces → ui-plus 客户端 → UiPlusFields`（259–275 行）、`UiPlusSettingsCard` 的说明位规则（290 行，假态键选取口径）、`Modified Files` 的 i18n 一行（162 行，「新增启用字段常 / 假两态说明键」）。
- **契约真源（只读核对）**：`packages/dsh-plugin-shared/src/client/components/settings/config-field-specs.ts` 的 `ConfigFieldSpec`（`select` 需 `options` + `defaultValue`，文字面只带键）、`settings-field-row.tsx` 的 `hintKey` / `labels.invalid` / `labels.reset` 取词通道。
