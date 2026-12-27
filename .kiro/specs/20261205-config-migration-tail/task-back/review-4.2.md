---
VERDICT: APPROVED
TASK: 4.2
RC: 0
EVIDENCE: task-back/logs/impl-4.2-typecheck.log, task-back/logs/impl-4.2-test.log, task-back/probe-4.2/
---

## 审查结论

注册点迁移按票面落地，边界未溢出，放行。

- **注册入口**：`registerSettingsCard(ctx: ConfigSlotContext)` 一次 `registerBundleConfigPage(ctx, { packageName: PLUGIN_PACKAGE_NAME, namespace: NS, fields: PROMPT_HUB_FIELDS, card: PromptHubSettingsCard })`；座位包装（`PromptHubSettingsCardSeat` / `CardSeatProps` / `PromptHubSettingsCardContext` / `SETTINGS_CARD_ID`）与旧聚合入口、旧 Tab 的 import 一并删除。
- **包名与命名空间分持**：`PLUGIN_PACKAGE_NAME = '@heavenzhen999/dsh-prompt-hub'`（槽 key）、`NS = 'heavenzhen999-dsh-prompt-hub'`（取数与字典），由一个常量推导另一个都算错，这里没有。
- **注册项形态（运行时证实）**：`{ name: 'plugins.bundle.config', key: '@heavenzhen999/dsh-prompt-hub', locale: 'heavenzhen999-dsh-prompt-hub' }`，`Object.keys` 无 `order`——票面「无 `order`」达成。证据在 `task-back/probe-4.2/`（独立 config、不经默认测试面，`pnpm -r test` 不会拾取）。
- **不再受 `configForms` 门控**：`scope === undefined` 早退删除，缺服务时仍注册、由共享包装走字段默认值成页；`src/client/index.ts` 的 effect 随之简化（去 `?? NOOP`、不传 scope），`resolveScope` 与 `inject` 白名单原样保留（插件行开关门控仍在用）。
- **零命中**：`packages/dsh-prompt-hub/src` 内 `registerPluginsSettingsCard` / `PLUGINS_SETTINGS_ITEM_SLOT` / `PLUGINS_SETTINGS_CARD_ORDER` / `PluginsSettingsTab` / `heaven.plugins` → 0 行（实测）。
- **类型面取法正确**：本包无 `dsh-client-runtime` / `dsh-client-ui-settings` 依赖，直接用 shared `ConfigSlotContext` 结构面 + 边界一次断言，未引平台依赖。

## 复跑读数（本审查实测）

- `pnpm -C packages/dsh-prompt-hub typecheck` → `RC=0`。**3.2 留下的唯一红 `register.ts(70,5) TS2769` 已消**（我在 3.2 审查里把它列为 4.2 的验收条件，达成）。
- `pnpm -C packages/dsh-prompt-hub test` → `RC=1`，`13 failed | 540 passed`，失败**全部**在 `tests/client/index.spec.ts`。

## 红的两层，承接归属（重要，交给 6.2）

1. **替身缺口（新暴露）**：`tests/stubs/ui-primitives.ts` 没有 `SettingsFormModel` 导出。共享注册器在注册期 `new SettingsFormModel(...)`，于是任何走到 `start(harness)` 的 `index.spec.ts` 用例在 `apply` 内就抛 `TypeError: SettingsFormModel is not a constructor`（13 条里 12 条直接抛、1 条被 `expect(...).not.toThrow()` 收下）。**6.2 必须给替身补该类**（照 `dsh-cost-panel/tests/stubs` 同名类搬），否则本包测试无从变绿。
2. **旧断言（票面预期）**：排掉替身障碍后残余 5 条，全是旧聚合子槽的形态断言——`toMatchObject({id:'prompt-hub', order:100, locale})` 收到 `undefined`、`filter(name === PLUGINS_SETTINGS_ITEM_SLOT)` 收到 `[]`（两处）、`items.some(...)` 收到 `false`（两处）、`toEqual([{name,id,order,locale}])` 收到 `[]`。其中一条用例名直接是「聚合子槽恰一条、配置类槽合计一条、**按包配置槽零注册**」——新形态下这句判据要整条翻面（改为「按包配置槽恰一条、旧聚合子槽零条」）。

实施者未改测试、未加兼容垫片，符合本 spec「中间任务留红、承接票消红」的口径；这两条已写进下方交接。

## 交接给 6.2（原文照录，派发时务必带上）

- 替身补 `SettingsFormModel`（`packages/dsh-prompt-hub/tests/stubs/ui-primitives.ts`），照 `dsh-cost-panel` 同款；
- 「按包配置槽零注册」那条断言整条翻面；
- 注册测试改断言槽 key = 包名、`locale` = `NS`、无 `order`；旧子槽名在本包 `tests/**` 归零；
- `locales.spec.ts` 覆盖 3.2 新增的 `settings.resetDefault` / `settings.invalidValue` 等键。

## 发现

1. FYI：`task-back/probe-4.2/` 是排查留证（独立 vitest config），不进默认测试面也不进仓库（`task-back` 本地未跟踪）；若 6.2 用不到可整目录删除，删掉不影响任何判据。
2. FYI：`export { PLUGIN_PACKAGE_NAME }` 从 `index.ts` 转出，与 `dsh-open-in-editor` 同款；若 6.2 之后无外部消费者，可在 11.2 静态收口时再判是否保留。

## SUMMARY

槽 key / 命名空间分持、无 `order`、不再受 `configForms` 门控、聚合面零残留、typecheck 由红转绿；测试红的两层都已定性并指名承接票。放行，翻勾 4.2。
