---
VERDICT: APPROVED
TASK: 4.1
RC: 0
EVIDENCE: task-back/logs/impl-4.1-typecheck.log, task-back/logs/impl-4.1-typecheck-src.log, task-back/logs/impl-4.1-test.log, task-back/logs/impl-4.1-shape-probe.log
---

## 审查结论

注册点迁移按票面落地，边界未溢出；包级 typecheck 的红是**测试文件引用旧符号**，属既定中间态。放行。

- **注册入口**：`registerSettingsCard(ctx: UiPlusConfigSlotContext)` → `registerBundleConfigPage(ctx as unknown as ConfigSlotContext, { packageName: PLUGIN_PACKAGE_NAME, namespace: NS, fields: UIPLUS_FIELDS, card: UiPlusSettingsCard })`；旧聚合入口、旧 Tab、卡序常量、`scope` 透传与 `scope === undefined` 早退全部删除。
- **包名与命名空间分持**：`PLUGIN_PACKAGE_NAME = '@heavenzhen999/dsh-ui-plus'`（槽 key）与 `NS = 'heavenzhen999-dsh-ui-plus'`（取数 / 字典）各自持有，无互相推导。
- **类型面取法正确**：本包无 `dsh-client-locale` / `dsh-client-ui-settings` 依赖，保留本地结构面 `UiPlusConfigSlotContext`（`slots.inject` / `slots.register` / 可选 `configForms.get`），边界一次断言，未引平台依赖、未改 shared。
- **`index.ts`**：effect 改为 `ctx.effect(() => registerSettingsCard(ctx), 'dsh-ui-plus: settings card')`（直接返回 disposer）；`inject` 白名单与 `services.configForms?.get(NS)` 原样保留；头注与第 6 步注释就地改写，无旧口径残留。
- **零命中**：`packages/dsh-ui-plus/src` 内 `registerPluginsSettingsCard` / `PLUGINS_SETTINGS_ITEM_SLOT` / `PLUGINS_SETTINGS_CARD_ORDER` / `heaven.plugins` → 0 行。
- **注册项形态（探针实测）**：`[{ name: 'plugins.bundle.config', key: '@heavenzhen999/dsh-ui-plus', locale: 'heavenzhen999-dsh-ui-plus' }]`，无 `order`；缺 `configForms` 仍注册。

## 复跑读数（本审查实测）

- `pnpm -C packages/dsh-ui-plus typecheck` → `RC=2`，**唯一**一条 `tests/client/components/settings/register.spec.ts(22,10) TS2724`：旧符号 `registerUiPlusSettingsCard` 已不存在（改名后测试未跟上，测试面归 6.1）。
- `pnpm -C packages/dsh-ui-plus exec tsc -p tsconfig.build.json --noEmit`（src-only）→ `RC=0`：**实现侧零错**，这条把「红只在测试」证死了。
- `pnpm -C packages/dsh-ui-plus test` → `RC=1`，`Test Files 2 failed | 12 passed (14)`、`Tests 24 failed | 181 passed (205)`：`smoke.spec.ts` 19 条、`register.spec.ts` 5 条；卡面与字段表测试全绿（未被改坏）。

## 对实施者三个未决项的裁决

1. **typecheck 按中间态接受**。票面边界不含测试文件，而为让 typecheck 变绿要么改测试、要么加 `{scope}` 兼容层——后者正是本次要拆掉的旧座位，绝不能留。这类「实现已绿、测试引用未跟上」的红，按本 spec 一贯口径留给承接票，**但 6.1 必须把本包 typecheck 拉回 `RC=0`**，这是 6.1 的硬验收。
2. **替身 `SettingsFormModel` 现在不补**。同为测试面，与 4.2 的处置保持一致，记给 6.1（照 `dsh-cost-panel/tests/stubs` 同名段搬）。实施者「临时补齐后跑出 9 红」的读数是有价值的预演：**6.1 的真实作业面 = 4（smoke，字典数组 / `meta.id==='ui-plus'` / 手写 scope 缺 `subscribe`）+ 5（register）= 9 条**。
3. **改名接受**。`registerUiPlusSettingsCard` → `registerSettingsCard` 虽未写进票面文字，但与 `dsh-open-in-editor` / `dsh-cost-panel` / `dsh-prompt-hub` 迁移后的入口同名，属「同形注册点同名词」的必要收敛；写在交接里，6.1 按新名写断言。

## 交接给 6.1（派发时务必带上）

- 替身补 `SettingsFormModel`（`packages/dsh-ui-plus/tests/stubs/ui-primitives.ts`），照 `dsh-cost-panel` 同款；
- `register.spec.ts` 换用新入口名 `registerSettingsCard`，断言槽 key = `@heavenzhen999/dsh-ui-plus`、`locale` = `NS`、无 `order`，删旧聚合子槽断言与「源码须含 `PLUGINS_SETTINGS_CARD_ORDER`」的扫描项；
- `smoke.spec.ts` 的注入白名单 / 字典数组期望 / 手写 scope（补 `subscribe`）同步；
- 硬验收：`pnpm -C packages/dsh-ui-plus test` 与 `typecheck` 均 `RC=0`，旧子槽名在本包 `tests/**` 0 命中。

## 发现

1. FYI：`registerSettingsCard` 与 `PLUGIN_PACKAGE_NAME` 现在两包同名同形（ui-plus / prompt-hub），包内私有、无跨包引用，不会冲突。
2. FYI：`index.ts` 仍 `export { UI_PLUS_NS }` 与新增的 `PLUGIN_PACKAGE_NAME` 是否需要对外转出，留 11.2 静态收口时判。

## SUMMARY

槽 key / 命名空间分持、无 `order`、不再受 `configForms` 门控、聚合面零残留、src-only typecheck 零错；红只在测试引用与替身缺口，两处都已指名承接票与作业面。放行，翻勾 4.1（父项 4 一并翻勾）。
