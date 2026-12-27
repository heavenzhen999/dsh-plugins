# 调研 01 · 配置页迁移收尾（只读代码调研）

- spec：`20261205-config-migration-tail`
- 工作区：`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-16ebacb5`
- 方法：只读 grep/read，未改源码、未跑测试/构建。所有行号取自本 worktree 当前 HEAD。
- 一句话结论：六包已迁到宿主 `plugins.bundle.config`（`registerBundleConfigPage`），**只剩 `dsh-ui-plus` 与 `dsh-prompt-hub` 还在旧聚合子槽**（`registerPluginsSettingsCard`），聚合层四文件因此仍在使用。

---

## 1. 聚合层四文件：导出、行数、引用面

| 文件 | 行数 | 导出 |
|---|---|---|
| `packages/dsh-plugin-shared/src/client/components/settings/settings-card-shell.tsx` | 405 | `SettingsPathOp`:25、`SettingsPathTarget`:37、`SettingsScopeSnapshotFace`:40、`SettingsScopeFace`:59、`FieldStatus`:68、`rowStatusTextOf`:77、`SettingsCardShellRenderCtx`:84、`SettingsCardShellProps`:114、`SettingsCardShell`:235 |
| `packages/dsh-plugin-shared/src/client/components/settings/settings-card-shell.module.css` | 118 | 14 个顶层类：`.shell`:15、`.shell:hover`:27、`.shellOpen`:31、`.header`:37、`.header:focus-visible`:53、`.headerText`:58、`.headerTitle`:66、`.headerDesc`:73、`.headerMeta`:81、`.headerVersion`:87、`.chevron`:95、`.chevronOpen`:101、`.body`:106、`.loading`:114 |
| `packages/dsh-plugin-shared/src/client/components/plugins-settings-tab.tsx` | 65 | `PluginsSettingsTabInjected`:32、`PluginsSettingsTabComponentProps`:41、`PluginsSettingsTab`:49 |
| `packages/dsh-plugin-shared/src/client/components/plugins-settings-tab.module.css` | 24 | 2 个顶层类：`.tabList`:10、`.tabEmpty`:19 |

行为要点：
- `SettingsCardShell` = 折叠卡头（title/desc/metaName/metaVersion）+ 卡体 + loading；**实时写入，无保存/放弃按钮**，`saved` 保持 2s（`SAVED_HOLD_MS`:147；doc 1-13 行）。
- 顶栏 meta 两个可选 props 在 `SettingsCardShellProps`:129,131（注释明说因为槽是裸槽、宿主 `PluginCard` 无版本位才由卡自己写）。
- `PluginsSettingsTab` 容器只画 `ul`（有卡）/`p`（空态），零 header；空态判据 `slots !== undefined && count === 0`（`:58`），`slots` 缺席按 fail-open 不显示空态。

引用面（源码 + 测试，排除 `lib/`）：
- 桶出口：`packages/dsh-plugin-shared/src/client/index.ts:12,15,16`（shell 三类型+组件）、`:101-109`（tab/seat：104 转出 `ensurePluginsSettingsTab`/`registerPluginsSettingsCard`，106 转出 `PluginsSettingsTab`）。
- CSS 直引用：`src/client/components/base/classes.ts:16-18`（同时 import tab 与 shell 两份 module，导出 26 个哈希类名，见该文件头 1-14 行）；`src/client/contracts/css-modules.d.ts:4-5`；测试 `tests/client/components/plugins-settings-tab.spec.tsx:25-26,210,212`、`tests/client/components/settings/settings-card-shell.spec.tsx:15-16`、`tests/client/components/settings/settings-card-shell-path.spec.tsx:31`、`tests/client/shell-css-consistency.spec.ts:107,129,149-183`。
- `SettingsCardShell` 值消费方（经 shared 桶，仅 2 包）：`packages/dsh-ui-plus/src/client/components/settings/ui-plus-settings-card.tsx:25,132,142`；`packages/dsh-prompt-hub/src/client/components/settings/prompt-hub-settings-card.tsx:28,102,112`。六张已迁卡**都不再用它**。
- `PluginsSettingsTab` 值消费方（同样仅 2 包）：`dsh-ui-plus/src/client/components/settings/register.ts:22,82`；`dsh-prompt-hub/src/client/components/settings/register.ts:24,94`（都作为 seat 的 `tab` 传入）。
- 测试替身/注释里的间接引用：`packages/dsh-figma-mcp/tests/stubs/ui-primitives.ts:7`、`packages/dsh-open-design-mcp/tests/stubs/ui-primitives.ts:11`、`packages/dsh-cost-panel/src/client/components/settings/cost-panel-settings-card.tsx:65`（对齐 `SAVED_HOLD_MS`）。

---

## 2. 旧聚合注册面 vs 新按包配置槽

### 2.1 旧面：`registerPluginsSettingsCard`
- 定义：`packages/dsh-plugin-shared/src/client/behaviors/plugins-settings-seat.ts:218`。
- 签名：`(ctx: PluginsSettingsCtxFace, opts: { id; order; localeNs; scope; card; tab }): (() => void) | undefined`（`:218-234`）。
- 实现：先 `ensurePluginsSettingsTab(ctx, { tab })`（`:237`）做宿主席位协商，再 `slots.inject(PLUGINS_SETTINGS_ITEM_SLOT, …)` 注册 `{ name, id, order, locale: localeNs, inject: () => ({ scope }) }`（`:238-248`）。
- `ensurePluginsSettingsTab`：定义 `:148`；先到者向宿主 `settings.plugins.tab` 注册聚合条目并以 `children` 声明 list 子槽（`:194-205`，children 在 `:202`）；自带共享 NS 字典 `dsh-plugin-shared-settings-tab`（`:35`）与 2 键文案表（`:47-56`）。
- 全部调用方（源码）：仅 2 处 —— `packages/dsh-ui-plus/src/client/components/settings/register.ts:75`、`packages/dsh-prompt-hub/src/client/components/settings/register.ts:88`。测试 4 处：`tests/client/behaviors/plugins-settings-seat.spec.ts:333,354,367,387`。

### 2.2 新面：共享包注入宿主 `plugins.bundle.config` 的入口
- 槽常量：`PLUGINS_BUNDLE_CONFIG_SLOT = 'plugins.bundle.config'`，`packages/dsh-plugin-shared/src/client/contracts/slot-names.ts:21`。
- 注册器：`registerBundleConfigPage(ctx, options)`，`packages/dsh-plugin-shared/src/client/behaviors/plugins-config-slot.ts:81`（文件 137 行）。
- options：`{ packageName; namespace; fields: readonly ConfigFieldSpec[]; card: ComponentType<ConfigCardProps> }`（`:62-69`）。
- 注册项：`{ name: PLUGINS_BUNDLE_CONFIG_SLOT, key: options.packageName, locale: options.namespace }`（`:99-107`）——**槽 key = npm 包名，取数命名空间 = profile 条目 id，两者不同名**（文件头 4-7 行、`:103-104`）。
- 包装：`makePageComponent`（`:123`）造 `BundleConfigPage`，把宿主注入面 `{ view, t }`（`BundleConfigPageProps`，`plugin-config-page.tsx:87-90`）交给通用页 `PluginConfigPage`，再派生成卡的自有 props `{ state, actions, t }`（`ConfigCardProps`，`plugin-config-page.tsx:80-84`）。
- 幂等：同一 ctx 同包重复注册返回同一 disposer（`registrations` WeakMap，`:72,82-88`）。
- 字段规格：`ConfigFieldSpec` 共 7 形态 `boolean|select|text|number|multiline|readonly|group`，`packages/dsh-plugin-shared/src/client/components/settings/config-field-specs.ts:70-86`；文字面只带 `labelKey/hintKey/options[].labelKey`（不存成品文案）。

---

## 3. 已迁六包 + 两个样板

`grep 'plugins.bundle.config' packages/*/src` + `registerBundleConfigPage(` 落点（六包）：

| 包 | 注册点 | 字段表 | 卡组件 | 字段数 |
|---|---|---|---|---|
| dsh-cost-panel | `src/client/components/settings/register.ts:79` | `config-fields.ts:41`（`CONFIG_FIELDS`，只登记 `refreshMs`） | `cost-panel-settings-card.tsx`（415 行） | 1 登记 / 模块内 5 条规格（实例级不进 fields） |
| dsh-figma-mcp | `src/client/components/settings/register.ts:85` | `figma-mcp-fields.ts:23` | `figma-mcp-settings-card.tsx`（324 行） | 1（`enabled`，默认关） |
| dsh-git-worktree | `src/client/components/settings/register-settings-card.ts:54` | `worktree-fields.ts:32` | `worktree-settings-card.tsx`（77 行） | 4（全布尔） |
| dsh-open-design-mcp | `src/client/components/settings/register.ts:48` | `fields.ts`（含 `enabled`:41） | `open-design-mcp-settings-card.tsx`（358 行） | 2 |
| dsh-open-in-editor | `src/client/components/settings/register.ts:54` | `open-in-editor-fields.ts` | `open-in-editor-settings-card.tsx`（138 行） | 3 |
| dsh-session-notification | `src/client/index.ts:286`（内联，非独立 register 文件） | `settings/notifications-section.tsx:56` 转出的 `CONFIG_FIELDS` | 同文件 `NotificationsSection` | 8 条 `kind`（含分组/只读等） |

未迁（旧面）两包：`dsh-ui-plus`、`dsh-prompt-hub`（见 §4）——**本次收尾对象**。

### 3.1 结构范式（六包同形）
1. 字段表：`readonly ConfigFieldSpec[]`，默认值引用包内 `CONFIG_DEFAULTS`（唯一数值真源），标签/说明只写取词键。
2. 字典：`packages/<pkg>/src/client/i18n/index.ts`，`NS = 'heavenzhen999-dsh-<pkg>'`（= profile 条目 id，实测 8 包全部同形，如 `dsh-figma-mcp/src/client/i18n/index.ts:29`、`dsh-git-worktree/src/client/i18n/index.ts:25`）。
3. 注册：`ctx.effect(() => registerBundleConfigPage(ctx, { packageName, namespace: NS, fields, card }))`；`locale: NS` 让宿主给卡合成 `t`。
4. 卡面：吃 `ConfigCardProps { state, actions, t }`；`state.value[field]` 是已保存叶值，`state.field(f).text` 是草稿，`actions.edit/reset` 只动草稿；`disabled = !state.writable || state.saving`。
5. 保存：**单一保存入口 = 宿主 `SettingsForm` 底部操作行**（`plugin-config-page.tsx:19-21`，卡内不出现第二枚保存键）；命名空间不可用时按默认值成页且不渲染保存行（`:336,354`）。
6. 重拉：共享层无「重拉」API，重拉是各包自己的运行期动作（`figma-mcp-settings-card.tsx:202,228` 的 `api.readBridgeStatus()`；cost-panel 的「立即刷新」经 `api.postRefresh`，`register.ts:54` 的 deps 注释）。

### 3.2 最完整样板：`dsh-cost-panel`
- 注册点还额外做「卡面 + `api`」拼装：`CostPanelSettingsCardSeat` 在 `register.ts:75-77` 把 `deps.getApi()` 注入卡，卡组件本体不改。
- 字段表只把**命名空间内**的 `refreshMs` 登记进 `fields`（`config-fields.ts:41-51`）；同文件另有 `REFRESH_SELECT_FIELD`（呈现用下拉，:54）、`INSTANCE_NAME_FIELD`（:66）、`LIMIT_MODE_FIELD`（:81）、`THRESHOLD_FIELDS`（:91）——实例级字段不进 `fields`，写面走 `api.updateInstance` 即时写（:14-17）。
- 卡 415 行，含动态供应商行、内联对话框、运行期动作（`add-provider-dialog.tsx`、`readout.ts` 同目录）。
- 范式价值：演示「共享表单字段（草稿+单保存）」与「实例数据即时写」两套面在同一张卡内共存。

### 3.3 最简样板：`dsh-git-worktree`
- `worktree-settings-card.tsx:35` 把 `WORKTREE_FIELDS` 过滤出带 `field` 的行，`:52-74` 逐行 map 成共享 `SettingsFieldRow`；`onEdit` 把 `'true'|'false'` 还原布尔（:67），`onReset` 直接 `actions.reset`（:70）。
- 无自有状态、无请求、无卡头；卡内只用两个文案键（「恢复默认」「取值不合法」，:46）。
- 另一个「单字段极简」是 `dsh-figma-mcp`（1 条 `enabled`，`figma-mcp-fields.ts:23-31`），但卡本身 324 行（桥探测 UI），不适合当最小样板。

---

## 4. `dsh-ui-plus` 与 `dsh-prompt-hub`（仍在旧面）

### 4.1 dsh-ui-plus
- 卡：`src/client/components/settings/ui-plus-settings-card.tsx`（144 行），走 `SettingsCardShell`（:132-142），两行固定顺序：
  - `modelBadge`：`SegmentedControl`，三值 `always|mainOnly|never`（`MODE_OPTIONS`:50-54），labelKey `settings.modelBadge.label`、descKey `settings.modelBadge.description`、选项键 `settings.modelBadge.optionAlways|optionMainOnly|optionNever`；
  - `enabled`：官方 `Switch`，仅有 labelKey `settings.enabledLabel`（无 desc，注释 :59-60 明说不新造文案）。
- **启用字段名 = `enabled`，默认值 = `true`**：`src/shared/config.ts:37-48`（`ConfigValues.enabled: boolean`、`CONFIG_DEFAULTS = { enabled: true, modelBadge: 'always' }`）。
- 默认值落点：schema `src/behaviors/config.ts:46-52`（`z.boolean().default(CONFIG_DEFAULTS.enabled).volatile()` + `modelBadge` 三值 union `.default(...).volatile()`）；卡只在 `initialDraft` 交出 `CONFIG_DEFAULTS`（卡 :137），不做兜底。
- 卡头：`metaName={pluginDisplayName(PLUGIN_NAME)}`、`metaVersion`（:134-135）。
- 字典：`src/client/i18n/index.ts`（91 行），`NS = 'heavenzhen999-dsh-ui-plus'`（:23），`KEY` 映射 :38-58（含 `badgeCopyDone`/`badgeCopyFailed` 两个非 `settings.*` 键），`zh` 自 :67、`en` 自 :82；注册于 `src/client/index.ts:278`（`registerPluginLocale(locale, NS, { zh, en })`）。
- 注册点：`src/client/components/settings/register.ts:69-83`，`id: 'ui-plus'`、`order: PLUGINS_SETTINGS_CARD_ORDER['ui-plus']`（=60）、`localeNs: NS`、`tab: PluginsSettingsTab`；`scope` 缺席返回 `undefined`。
- 入口另有一处「设置卡注册」`src/client/index.ts:352-357`（`ctx.effect` 内调 `registerUiPlusSettingsCard(ctx, { scope })`，fail-open）。

### 4.2 dsh-prompt-hub
- 卡：`src/client/components/settings/prompt-hub-settings-card.tsx`（114 行），一行 `SettingRow` + 官方 `Switch`（:66-85），字段 `promptButtonEnabled`（布尔，默认 `true`），labelKey `settings.rowPromptButton`（字典 `src/client/i18n/index.ts:86`，zh:174、en:236）；无 desc、无说明行。
- 默认值：`src/shared/config.ts:28-41`（`ConfigValues.promptButtonEnabled`，`CONFIG_DEFAULTS = { promptButtonEnabled: true }`）；schema `src/behaviors/config.ts:41-43`。
- 字典：`src/client/i18n/index.ts`（254 行），`NS = 'heavenzhen999-dsh-prompt-hub'`（:20）；注册于 `src/client/index.ts:421`。
- 注册点：`src/client/components/settings/register.ts:82-96`，`id: 'prompt-hub'`、order=100、`localeNs: NS`、`tab: PluginsSettingsTab`；座位组件 `PromptHubSettingsCardSeat`（:68-73）只透传 `{ t, scope }`。
- 卡头版本：`metaName/metaVersion`（:104-105）。

---

## 5. 卡序表、旧子槽命中、聚合测试清单

- 卡序表：`PLUGINS_SETTINGS_CARD_ORDER`，`packages/dsh-plugin-shared/src/client/behaviors/plugins-settings-seat.ts:64-73`，8 项：git-worktree 10 / open-in-editor 20 / session-notification 30 / ui-plus 60 / cost-panel 70 / figma-mcp 80 / open-design-mcp 90 / prompt-hub 100。
- 聚合注册表本体：同文件（seat 是「席位 + 卡序 + 共享 NS 文案」唯一来源，文件头 :10-16）；聚合条目 id/order：`HEAVEN_PLUGINS_TAB_ID='heaven-plugins'`:30、`HEAVEN_PLUGINS_TAB_ORDER=20`:32。
- **陈旧注释**：seat `:26` 与 `:63` 仍写「8 张卡注册于此」，但实际走 `registerPluginsSettingsCard` 的只有 ui-plus/prompt-hub 两个包（§2.1），其余六包已改走 bundle 槽——收尾时这张表与注释需一并裁撤或改写。
- 旧子槽判据 `heaven.plugins.settings.item` 当前命中（`packages/` + `docs/`，排除 `lib/`，共 50 行；其中 `packages/` 内 10 行）：
  - 源码 4 行 / 4 文件：`dsh-plugin-shared/src/client/contracts/slot-names.ts:15`（常量定义，唯一真源）、`dsh-session-notification/src/client/index.ts:10`（注释）、`dsh-session-notification/src/client/i18n/index.ts:121`（注释）、`dsh-ui-plus/src/client/components/settings/register.ts:2`（注释）。
  - 测试 5 行 / 4 文件：`dsh-plugin-shared/tests/client/contracts/slot-names.spec.ts:32-33`（2 行）、`dsh-ui-plus/tests/smoke.spec.ts:230`（注入白名单含旧槽）、`dsh-ui-plus/tests/client/components/settings/register.spec.ts:125`（断言源码**不含**旧槽字面量）、`dsh-open-design-mcp/tests/client/components/settings/register.spec.tsx:8`（注释：同提交内卸旧）。
  - 包内文档 1 行：`dsh-ui-plus/README.md:5`（仍描述旧聚合槽）。
  - 其余命中集中在 `历史计划归档`、`docs/standards/1-client-注册与槽位.md`、`docs/standards/2-client-配置页形态.md`、`docs/limits/*.md`、`docs/todo/20261126-配置聚合待迁移.md`、`docs/todo/20261203-配置页迁移差异.md`（沿革/待迁移登记，收尾时按规范处理，不属删字面量范围）。
- 聚合层相关测试（`packages/dsh-plugin-shared/tests/**`，全部 `.spec.*` 共 24 个）：
  - 直接相关：`client/behaviors/plugins-settings-seat.spec.ts`、`client/components/plugins-settings-tab.spec.tsx`、`client/behaviors/plugins-config-slot.spec.ts`、`client/settings/plugin-config-page.spec.tsx`、`client/settings/config-field-specs.spec.ts`、`client/settings/settings-card-shell.spec.tsx`、`client/settings/settings-card-shell-path.spec.tsx`、`client/settings/settings-field-row.spec.tsx`、`client/settings/settings-reset-button.spec.tsx`、`client/settings/shell-text.spec.ts`、`client/settings/status-tier.spec.ts`、`client/shell-css-consistency.spec.ts`、`client/contracts/slot-names.spec.ts`。
  - 其余（旁支）：`client/behaviors/menu-cell.spec.ts`、`client/components/select.spec.tsx`、`client/components/setting-row.spec.tsx`、`tests/divider-rules.spec.ts`、`tests/host/*.spec.ts`（5）、`tests/version.spec.ts`。

---

## 6. 收尾相关测试面（定位）

- 共享聚合层：见 §5 末（`plugins-settings-seat.spec.ts` 覆盖席位协商/子槽投放；`plugins-config-slot.spec.ts:108,195,227` 覆盖 bundle 槽 key/命名空间、包装组件、共享导出面；`plugin-config-page.spec.tsx` 13 个 describe 覆盖 view 分支、不可用回退、草稿态、深路径、语言切换）。
- ui-plus：`tests/client/components/settings/register.spec.ts:58`（**旧面**：聚合子槽）；`tests/client/components/settings/ui-plus-settings-card.spec.tsx:162,246,367,383`（卡壳契约/实时写/初始草稿/行内反馈）；`tests/smoke.spec.ts:230`（注入白名单含 `heaven.plugins.settings.item`）；`tests/client/i18n/locales.spec.ts`、`tests/behaviors/config.spec.ts`。
- prompt-hub：`tests/client/components/settings/prompt-hub-settings-card.spec.tsx:138,166,183`（单行渲染/实时写/座位接线）；`tests/client/index.spec.ts`、`tests/client/i18n/locales.spec.ts`、`tests/behaviors/config.spec.ts`。
- 版本号断言：**不存在** `tests/client/version.spec.ts`（全仓 `find` 仅有每包 `tests/version.spec.ts`）。断言字面版本号的有：`dsh-ui-plus/tests/version.spec.ts:27`（`0.5.0`）、`dsh-prompt-hub/tests/version.spec.ts:22`（`0.1.0`）、`dsh-open-in-editor/tests/version.spec.ts:27`（`0.13.0`）；`dsh-plugin-shared/tests/version.spec.ts` 不断言自身版本（只在 :62 用 `0.3.1` 做 helper 自测）。
- `dsh-figma-mcp` 的 `readBridgeStatus`：实现面 `src/client/components/settings/card-api.ts:43`（接口）/`:58`（实现）；调用 `src/client/components/settings/figma-mcp-settings-card.tsx:202,228`；测试只在卡的用例里以替身出现：`tests/client/components/settings/figma-mcp-settings-card.spec.tsx:259`，另有 `tests/client/components/settings/register.spec.ts:106` 的桩。**未核实**是否存在跨包/集成层的专门用例（`tests/behaviors/bridge-client.spec.ts` 属桥客户端另一条链，未逐行确认）。

---

## 7. 对收尾 spec 的直接影响（据上文的推断，非新事实）

- 待迁移面 = 2 张卡（ui-plus 2 行、prompt-hub 1 行）+ 聚合层四文件 + seat/tab 常量与共享 NS 字典 + 旧槽常量与 4 处测试引用 + ui-plus README 描述。
- 迁移后 `SettingsCardShell` / `SettingsCardShell.module.css` 将**零生产消费方**（仅测试与 classes.ts/shell-css-consistency 引用）；`PluginsSettingsTab` 不必然随之删除——它同时是旧聚合容器的实现。
- 卡序表（8 项）在新形态下应当消失（新注册项无 `order`，`plugins-config-slot.ts:10` 明说卡序由宿主决定）；删表前需确认无消费方（当前消费方为 ui-plus/prompt-hub 两个 register + seat 注释）。
