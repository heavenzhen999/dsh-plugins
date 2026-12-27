---
STATUS: DONE
TASK: 4.1
RC: typecheck 2（仅 1 条，tests/** → 6.1；src-only 0）/ test 1（24 红：19 条 stub 缺口 + 5 条旧注册面，均 6.1 承接）
EVIDENCE: task-back/logs/impl-4.1-typecheck.log, task-back/logs/impl-4.1-typecheck-src.log, task-back/logs/impl-4.1-test.log, task-back/logs/impl-4.1-shape-probe.log
---

## 变更摘要

- `packages/dsh-ui-plus/src/client/components/settings/register.ts`：注册点改调 shared `registerBundleConfigPage(ctx, { packageName: PLUGIN_PACKAGE_NAME, namespace: NS, fields: UIPLUS_FIELDS, card: UiPlusSettingsCard })`。`PLUGIN_PACKAGE_NAME = '@heavenzhen999/dsh-ui-plus'` 由本模块持有并导出（= 槽 key）；与 `NS`（`heavenzhen999-dsh-ui-plus`）分持，不合并、不互相推导。删旧聚合入口 / 旧 Tab / 卡序常量 / `SettingsScopeLike` / `RegisterUiPlusSettingsCardOptions` / `scope` 透传；删 `scope === undefined` 早退——缺 `configForms` 时由注册器走「字段默认值成页」的回退分支。导出函数改名为 `registerSettingsCard`（与成本面板 / 打开编辑器 / figma-mcp / prompt-hub 迁移后的注册点同名）。
- 服务面沿用本包既有做法：本地结构面 `UiPlusConfigSlotContext`（`slots.inject` / `slots.register` / 可选 `configForms.get`），调用处做一次 `ctx as unknown as ConfigSlotContext`；不新增平台依赖、不改 `packages/dsh-plugin-shared/**`。
- `packages/dsh-ui-plus/src/client/index.ts`：设置卡 effect 改为 `ctx.effect(() => registerSettingsCard(ctx), 'dsh-ui-plus: settings card')`（入口恒返回 disposer，body 直接返回，不再用 `dispose?.()` 兜 `undefined`）。`inject` 白名单（`slots` / `locale` / `configForms`）不动；`services.configForms?.get(NS)` 保留（样式初始值 + 徽章门控仍在用）。头注与第 6 步注释改写为按包槽口径：删「先到者协商 / Tab 自持标题 / 无 scope 即不注册」，并把 `configForms` 缺失语义同步为「仍注册、页面按默认值成页」。
- 未加兼容垫片、未改测试、未碰卡与字段表、未 `git add` / `git commit`。

## 证据明细

### 1) 零命中复核（验收 3）

`grep -rn "registerPluginsSettingsCard\|PLUGINS_SETTINGS_ITEM_SLOT\|PLUGINS_SETTINGS_CARD_ORDER\|PluginsSettingsTab\|heaven\.plugins" packages/dsh-ui-plus/src` → **0 行（RC=1）**。
附带回查 `PLUGINS_SETTINGS_TAB|ensurePluginsSettingsTab|SETTINGS_PLUGINS_TAB_SLOT|RegisterUiPlusSettingsCardOptions|registerUiPlusSettingsCard` 同样 0 行（RC=1）。
`packages/dsh-ui-plus/src` 内「聚合 / Tab」只剩新口径的三处注释（「不传 Tab 归属」「不再参与聚合 Tab 的席位协商」），无旧主张。

### 2) 注册项形态（验收 4）

临时探针 `tests/__probe-t41.spec.ts`（跑毕即删，`git status` 无残留；日志 `logs/impl-4.1-shape-probe.log`），**刻意不提供 `configForms`**：

```
PROBE_INJECTED=["plugins.bundle.config"]
PROBE_REGISTERED=[{"name":"plugins.bundle.config","key":"@heavenzhen999/dsh-ui-plus","locale":"heavenzhen999-dsh-ui-plus"}]
PROBE_PACKAGE_NAME=@heavenzhen999/dsh-ui-plus NS=heavenzhen999-dsh-ui-plus
```

→ 恰一条、`name` = `plugins.bundle.config`、`key` = 包名、`locale` = `NS`、**无 `order`**（`Object.hasOwn(meta, 'order') === false` 通过）；缺 `configForms` 仍注册且返回 disposer。探针 1/1 通过（RC=0）。

### 3) typecheck（验收 1）

- 全量 `pnpm -C packages/dsh-ui-plus typecheck` → **RC=2**，唯一 1 条：
  `tests/client/components/settings/register.spec.ts(22,10): error TS2724: '"../../../src/client/components/settings/register.ts"' has no exported member named 'registerUiPlusSettingsCard'. Did you mean 'registerSettingsCard'?`
  该测试仍按旧符号 + 旧 `{ scope }` 二参调用，属 6.1（`Depends: 4.1`）承接面。要让全量 RC=0 只有两条路：改测试（禁）或留旧名并收下 `{ scope }` 的兼容垫片（票面禁），故本票按边界优先、不越界。
- **src-only 实证**：`npx tsc -p packages/dsh-ui-plus/tsconfig.build.json --outDir /tmp/t41-ui-plus-types`（`include` 仅 `src/**`）→ **RC=0**，无诊断输出。
  （同款处理先例：`.kiro/specs/20261203-config-migration-mid/task-back/impl-T41.md`「src-only typecheck RC=0」。）

### 4) test（验收 2）

`pnpm -C packages/dsh-ui-plus test` → **RC=1**，`Test Files 2 failed | 12 passed (14)`，`Tests 24 failed | 181 passed (205)`。
**卡面 `ui-plus-settings-card.spec.tsx` 与字段表 `ui-plus-fields.spec.ts` 全绿**（12 个通过文件含二者），未改坏卡与字段表。

失败清单按根因两组：

**A. 19 条在 `tests/smoke.spec.ts`，同一根因 `TypeError: SettingsFormModel is not a constructor`**（其中 2 条包在 `expect(...).not.toThrow()` 里，报 `expected [Function] to not throw an error but 'TypeError: ... is not a constructor'`）。
根因：新注册路径在注册期 `new SettingsFormModel(...)`（shared `plugins-config-slot.ts:93`），而 `tests/stubs/ui-primitives.ts` 的替身面只有 `Menu` / `Switch` / `SegmentedControl` / `Button` / 图标 / `writeClipboard`，**没有 `SettingsFormModel`**。这是测试替面缺口，不是实现缺陷——已迁包（cost-panel / figma-mcp / open-in-editor / git-worktree / open-design-mcp / shared）的同名 stub 都带该类。

1. `client entry > registers the dictionary, arms the sheet and registers the card`
2. `client entry > 开关关闭时入口不挂激活类名（候选 A 按初始值决定）`
3. `入口徽章槽门控 > 默认值下模型徽章进会话头槽，注册项带负序号与语言座位`
4. `入口徽章槽门控 > 模型徽章设为「不显示」时零注册（需求 3.4）`
5. `入口徽章槽门控 > 模型徽章「不显示」时连会话头槽都不占（需求 3.4）`
6. `入口徽章槽门控 > 总闸关闭时模型徽章不挂，即使显示方式为「显示」（需求 3.6）`
7. `入口徽章槽门控 > 总闸翻回开启后按原值重挂（取值不清零，需求 3.6）`
8. `入口徽章槽门控 > 徽章键都没写入时按默认值挂上（仅显式 false 才关）`
9. `入口徽章槽门控 > 快照未就绪时按默认值挂上（三态口径：非 ready 一律全开）`
10. `徽章槽门控去抖 > 同值广播不摘不挂，翻转才摘、再翻转才重挂`
11. `徽章槽门控去抖 > effect 卸载时订阅与槽注册一起回收（卸载后广播不再重挂）`
12. `入口模型徽章门控与目录注入（4.1）> 三种显示方式在槽内的注册结果：显示与仅主会话都挂，不显示零注册`
13. `入口模型徽章门控与目录注入（4.1）> 总闸关闭不挂，翻回后按原值（仅主会话）重挂而非落回默认「显示」`
14. `入口模型徽章门控与目录注入（4.1）> 目录服务缺席时不抛错：模型徽章不挂，样式修正与设置卡照常`
15. `入口模型徽章门控与目录注入（4.1）> 目录句柄查询抛错时按空目录降级：徽章仍渲染标识，不向用户抛错`
16. `入口模型徽章门控与目录注入（4.1）> 入口把目录读取器与目录变化订阅器接到徽章上：按会话取值，目录晚到即自愈`
17. `入口模型徽章门控与目录注入（4.1）> 入口替徽章挂上的目录 store 订阅随作用域卸载一起回收`
18. `入口模型徽章门控与目录注入（4.1）> 显示方式改为「仅主会话」后不重挂也即时生效`
19. `入口接线（槽 props → 徽章组件）> model-badge 注册项把 useSessions 透传给组件，投影能渲染出模型名`

（每条堆栈相同：`registerBundleConfigPage plugins-config-slot.ts:93` → `registerSettingsCard register.ts` → `apply index.ts` → `Object.effect smoke.spec.ts:130`。完整逐字名称与堆栈见 `logs/impl-4.1-test.log`。）

**B. 5 条在 `tests/client/components/settings/register.spec.ts`（票面预告的旧聚合槽断言）**：

1. `先到者：声明聚合 Tab 条目 + 把卡注册进自有子槽，meta 逐项取共享常量` → `TypeError: registerUiPlusSettingsCard is not a function`
2. `后来者：子槽已声明 → 不注册 Tab 条目、只注册本包卡` → 同上
3. `宿主条目 locale = 共享 NS、label thunk 取共享文案（修正 1）` → 同上
4. `槽名与 order 一律经共享常量导入（源码不含等值字面量，注释除外）` → `AssertionError: expected '<源码>' to contain 'PLUGINS_SETTINGS_CARD_ORDER'`
5. `并存校验：聚合子槽恰一条、按包配置槽零注册` → `TypeError: registerUiPlusSettingsCard is not a function`

### 5) 探针：补齐 stub 后的剩余红（6.1 的真实作业面）

临时把 cost-panel stub 的 `SettingsFormModel` 段追加进本包 stub（跑毕按 md5 `0ec5749d7414a0d9486c3fa54f7f3c56` 原样还原，`git status` 中该文件无本票新增改动）→ **9 红 / 196 绿**：

- smoke 4 条，均为旧形态断言：
  - `dictionaries` 期望 `[NS, PLUGINS_SETTINGS_TAB_NS]`、实收 `[NS]`（聚合 Tab 文案代注册随席位一起消失）；
  - 两处 `registered.some(entry => entry.meta.id === 'ui-plus')` 期望 true（新注册项按 `key` 占位、无 `id`）；
  - `快照未就绪时按默认值挂上`：手工 not-ready scope 只有 `getSnapshot`，注册期模型需要 `subscribe` / `mutate` → `TypeError: scope.subscribe is not a function`（测试替面缺口）。
- `register.spec.ts` 5 条同 B 组。

→ 6.1 作业面建议：①`tests/stubs/ui-primitives.ts` 补 `SettingsFormModel`（照 cost-panel / figma-mcp 同名段抄）；②旧注册面 5 条改写（新符号 `registerSettingsCard` / `PLUGIN_PACKAGE_NAME`，断言 `{ name: 'plugins.bundle.config', key: 包名, locale: NS }` 且无 `order`）；③smoke 的字典数组、两处 `meta.id`、not-ready scope 替身。

### 6) 改动文件面与门禁

- `packages/dsh-ui-plus/src/client/components/settings/register.ts`（重写）
- `packages/dsh-ui-plus/src/client/index.ts`（import、头注、configForms 缺失语义、第 6 步 effect）
- 新增日志（`task-back/logs/`）：`impl-4.1-typecheck.log`、`impl-4.1-typecheck-src.log`、`impl-4.1-test.log`、`impl-4.1-shape-probe.log`
- `oxlint --config .oxlintrc.json --deny-warnings` 两文件 → RC=0；`oxfmt --check` 两文件 → RC=0（register.ts 的 import 换行已由格式化收敛为单行）。

## 未决疑点（交 lead）

1. **验收 1（typecheck RC=0）在本票边界内不可达**：唯一错误来自 6.1 拥有的测试文件，两条破法（改测试 / 加兼容垫片）均被票面禁止。已用 src-only RC=0 证明实现侧零错，请确认接受该中间态读数。
2. **19 条 smoke 红不是旧槽断言**，而是 stub 缺 `SettingsFormModel`；票面只预告「旧槽断言会红」，多出的这组需 6.1（或另派一格）补桩，否则 6.1 的「RC=0」先要跨过它。
3. **导出符号改名**：`registerUiPlusSettingsCard` → `registerSettingsCard`（与其它已迁包同名）。票面未点名改名，若 6.1 按旧名写断言需提前对齐。
