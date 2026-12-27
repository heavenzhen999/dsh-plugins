# research-01 · 三包配置页现状与 M1 目标形态（代码勘察）

只读勘察，基线 = worktree `auto-ac14e97b`（HEAD 未改动）。路径均相对仓库根。

## 1 三包现有配置页

用户给的行数核实无误：figma-mcp 302、open-in-editor 199、git-worktree 151（均为卡组件文件）。

| 包 | 卡组件 | 行 | 卡 props 面 | 注册/取数辅助 |
|---|---|---|---|---|
| dsh-figma-mcp | `packages/dsh-figma-mcp/src/client/components/settings/figma-mcp-settings-card.tsx` | 302 | `{ t?, scope?, api? }`（58-60） | `settings/register.ts` 65 行；`settings/card-api.ts` 85 行 |
| dsh-open-in-editor | `packages/dsh-open-in-editor/src/client/components/settings/open-in-editor-settings-card.tsx` | 199 | `{ openInEditorSettings?, t? }`（53-57） | 无独立注册文件，注册内联在 `src/client/index.ts` |
| dsh-git-worktree | `packages/dsh-git-worktree/src/client/components/settings/worktree-settings-card.tsx` | 151 | `{ t?, scope? }`（50-55） | `settings/register-settings-card.ts` 94 行；`settings/switches.ts` 57 行（读面） |

配置项清单（卡内均为**实时写**：拨动即 `scope.set`，无草稿、无保存键）：

| 包 | 键 | 形态 | 默认 | schema（唯一校验面） | 默认值唯一落点 | 归一化/读面 |
|---|---|---|---|---|---|---|
| figma-mcp | `enabled` | boolean | `false` | `src/behaviors/config.ts:36-38` | `src/shared/config.ts:54-56` | 无独立归一化；卡直读 `value.enabled`，缺值时壳回落 `initialDraft=CONFIG_DEFAULTS` |
| open-in-editor | `showMenuItems` / `showWorkspaceMenu` / `showWorkspaceEditorRows` | 3×boolean | 全 `true` | `src/behaviors/config.ts:35-39` | `src/shared/config.ts:56-60` | 行为侧读面 `client/menu/register.ts:59`（`readShowMenuItems`）、`:81`（`readWorkspaceMenuConfig`） |
| git-worktree | `showSessionBadge` / `showForkEntries` / `showArmingPanel` / `showWorkspaceMenuRow` | 4×boolean | 全 `true` | `src/behaviors/config.ts:48-51` | `src/shared/worktree-switches.ts:20-37`（键序即渲染序） | client 读面投影 `src/client/components/settings/switches.ts:28-35`（`!== false` 三态），`readWorktreeSwitches:42`、`switchesOf:55`；另有 `dirName`（`behaviors/config.ts:61`，非 volatile，不进设置卡） |

## 2 注册与渲染链现状

三包一律走 **旧聚合入口**：`registerPluginsSettingsCard`（shared 席位模块）+ 自有 list 子槽 `heaven.plugins.settings.item`。

| 包 | 注册调用点 | 注册项实参 | 入口接线 |
|---|---|---|---|
| figma-mcp | `src/client/components/settings/register.ts:57-64` | `id=PLUGIN_SHORT`、`order=80`、`localeNs=NS`、`scope`、`card=CardSeat`、`tab=PluginsSettingsTab` | `src/client/index.ts:74-76`（`configForms.get(NS)` → `ctx.effect(registerSettingsCard)`）；缺 scope 早退 `register.ts:51` |
| open-in-editor | `src/client/index.ts:249-256` | `id='open-in-editor'`、`order=20`、`localeNs=NS`、`scope`、`card`（座位键名映射 245-248：`{scope}` → `openInEditorSettings`）、`tab` | 同上文件；`scope` 早退在 `:204` |
| git-worktree | `src/client/components/settings/register-settings-card.ts:86-93` | `id='git-worktree'`、`order=PLUGINS_SETTINGS_CARD_ORDER['git-worktree']=10`、`localeNs=NS`、`scope`、`card`、`tab` | `src/client/index.ts:224-227`；缺 scope 早退 `register-settings-card.ts:80` |

共享包聚合面（本批**不得删**，末批才拆）：

| 文件 | 行 | 职责 |
|---|---|---|
| `packages/dsh-plugin-shared/src/client/behaviors/plugins-settings-seat.ts` | 250 | `PLUGINS_SETTINGS_CARD_ORDER`(64，8 卡:git-worktree 10 / open-in-editor 20 / session-notification 30 / ui-plus 60 / cost-panel 70 / figma-mcp 80 / open-design-mcp 90 / prompt-hub 100)；`ensurePluginsSettingsTab:148`（Tab 条目注册 163-202，并在 `children` 声明 item 子槽 202）；`registerPluginsSettingsCard:218`（`slots.inject(PLUGINS_SETTINGS_ITEM_SLOT)` 238-244） |
| `packages/dsh-plugin-shared/src/client/components/plugins-settings-tab.tsx` | 65 | 聚合 Tab 内容组件（`PluginsSettingsTab:49`）：只经 `renderSlot` 取子槽，空态判据 53-58 |
| `packages/dsh-plugin-shared/src/client/contracts/slot-names.ts` | 45 | 12 条槽名常量：`PLUGINS_SETTINGS_ITEM_SLOT`(15)、`SETTINGS_PLUGINS_TAB_SLOT`(18)、`PLUGINS_BUNDLE_CONFIG_SLOT`(21) |

## 3 M1 目标形态（照抄样板）

**注入面实测为 `view` / `t`，不是 `view` / `form`**（需求文里「form」指宿主表单模型，非注入键名）：`packages/dsh-plugin-shared/src/client/components/settings/plugin-config-page.tsx:87-90`（`BundleConfigPageProps { view?: 'summary' | 'page'; t? }`）；卡侧自有面 `ConfigCardProps`（`:80-84`）= `{ state, actions, t }`；`ConfigCardState`(:50-69) 含 `status/value/writable/dirty/saving/failed/invalid/field(field)`；`ConfigCardActions`(:72-77) = `edit/reset/save/test?`（`test` 由包自行提供，注册器不接线）；`ConfigPageModel`(:117-120) = `{store, actions}`；`PluginConfigPage:284-289` 判 summary/page；整页把宿主 `SettingsForm`(:320-330，`labels/onSave/onDiscard` + 卡为 children) 挂在卡外。

**注册器**：`packages/dsh-plugin-shared/src/client/behaviors/plugins-config-slot.ts` 137 行。`BundleConfigPageOptions`:62-69 = `{packageName, namespace, fields, card}`；主流程 `registerBundleConfigPage:81-115`（同 ctx 同包去重 87-88 / WeakMap:72；`configForms.get(namespace)`:90；`projectConfigScope`:92；`new SettingsFormModel(...)`:93；`configPageModelOf`:96；`slots.inject(PLUGINS_BUNDLE_CONFIG_SLOT)`:98，注册项 `{name, key: packageName, locale: namespace}`:99-107）；包装组件 `makePageComponent:123-136`。

**字段体系**：`settings/config-field-specs.ts` 272 行。7 种形态 `ConfigFieldKind:39`（boolean / select / text / number / multiline / readonly / group）；`ConfigFieldBase:42-67` 带 `labelKey/hintKey/path/disabledReasonKey/secret`；各形态默认值在 `:70-86`；`parseDraft:142`（越界/非法返回 undefined ≈ 不可接受）、`hostFieldSpecsOf:198`、`defaultValuesOf:265`；渲染行 `settings/settings-field-row.tsx:62`（含同级「恢复默认」文字按钮，`props` 62-90 传 `spec/value/text/invalid/disabled/labels/t`）。

**按包槽样板（三处已迁）**：`packages/dsh-cost-panel/src/client/components/settings/register.ts:79-84`（`PLUGIN_PACKAGE_NAME:50`，座位补 `api` 76，`CONFIG_FIELDS` 在 `settings/config-fields.ts`）；`packages/dsh-open-design-mcp/src/client/components/settings/register.ts:45-53`（座位补 `commit` 47，字段表 `settings/fields.ts:25-48`）；`packages/dsh-session-notification/src/client/index.ts:283-293`（`fields=CONFIG_FIELDS`，卡即 `NotificationsSection`，无座位包装）。

`plugins.row.config`：本仓 **src 零消费**、`slot-names.ts` 无此常量（仅 `packages/dsh-prompt-hub/tests/client/index.spec.ts:763,780` 以字符串出现）。本 spec 只落 `plugins.bundle.config`。

## 4 测试面与版本点位

断言旧注册方式/旧槽名的测试：

| 层 | 文件:行 | 断言内容 |
|---|---|---|
| figma-mcp | `tests/client/components/settings/register.spec.ts:48-70` | `id=figma-mcp/order=80/locale=NS`、注册项 `name='heaven.plugins.settings.item'`(:56)、缺 scope 不注册(:59)、「聚合子槽恰一条、按包槽零注册」(:65)；`tests/client/components/settings/figma-mcp-settings-card.spec.tsx` 全篇按 `SettingsCardShell` 面（props 改后需重写驱动方式） |
| open-in-editor | `tests/client/client-index.spec.ts:318-390` | 旧常量钉值(:324)、item 子槽注册(:327)、Tab 席位(:351)、后来者分支(:375-378)；`tests/client/components/menu/service.spec.ts` 4 处 |
| git-worktree | `tests/client/components/settings/settings-register.spec.tsx:160-250` | 先到者/后来者、Seat 渲染、fail-open、并存校验(:230)；`tests/client/client-index.spec.ts` 2 处 |
| shared | `tests/client/behaviors/plugins-settings-seat.spec.ts`（29 处）、`components/plugins-settings-tab.spec.tsx`（4）、`contracts/slot-names.spec.ts`（4）、`behaviors/plugins-config-slot.spec.ts` | 席位与槽名钉值（末批才随删除而动，本批不动） |
| 仓库门禁 | `scripts/check-repo.mjs:68-71`（`SLOT_LITERALS` 含 `'heaven.plugins.settings.item'`）、`:3012-3021`（`checkSlotLiterals`，`R-1-CL-SLOT-1`：`*/slot-contract.ts` 豁免，其余文件出现字面量即红） | 迁移后三包不得再写旧字面量 |

版本 lockstep 实测点位（三包同构，行号为当前值）：

| 包 | 当前版本 | `package.json` | `src/version.ts` | `tests/version.spec.ts` | `README.md` | `docs/limits/<pkg>.md` | 额外展示断言 |
|---|---|---|---|---|---|---|---|
| figma-mcp | 0.4.3 | :3 | :20 | :27 | :3 | `docs/limits/figma-mcp.md:3` | 无 |
| open-in-editor | 0.12.0 | :3 | :13 | :27 | :3 | `docs/limits/open-in-editor.md:3` | `tests/client/components/settings/settings-card.spec.tsx:298,300`（渲染 `v0.12.0`） |
| git-worktree | 0.14.2 | :3 | :13 | :27 | :3 | `docs/limits/git-worktree.md:3` | 无（`client-index.spec.ts:1421`、`i18n/locales.spec.ts:411` 的 `v0.12.0` 只是沿革标题，不动） |

## 5 差距判断

共享壳已提供全部所需能力（按包槽注册器、7 种字段形态、逐字段草稿态、同级「恢复默认」、不可用态回退默认值、同包幂等），缺的都在三包侧：

1. **字段表缺失**：三包都没有 `ConfigFieldSpec[]`。需按样板新增 `settings/*-fields.ts`（figma `enabled:boolean=false`；oie 3 键 `boolean=true`；gwt 4 键 `boolean=true`），文字面只放取词键。
2. **卡 props 换面（本批最大工作量）**：三卡现在都经 `SettingsCardShell` 的 `{value, commit, statusOf, disabled}` **实时写**；目标面是 `ConfigCardProps` 的草稿 + 单个保存（`state.field().text` 渲染草稿、`actions.edit/reset`、保存行由宿主 `SettingsForm` 出）。三卡需整卡改写，并删掉卡内 `scope.set/unset/mutate`。
3. **figma-mcp 包特有形态**：无草稿无保存、单开关 + 使用前置指引 + 「测试连接」+ 只读状态行。迁移后（a）`enabled` 走草稿/保存；（b）`test`/状态仍走包内 `card-api.ts`，经座位注入（同 cost-panel 的 `api` 先例，`register.ts:75-77`）；（c）共享包**没有**「参数 → 验证 → 状态」三段的通用组件（open-design 的 `probe-result.tsx` 是包内私有），figma 需自持状态段。条款 `R-2-CL-CFG-19` 的三段形态在 figma 上要显式落位。
4. **注册项三字段要删**：`id/order/tab` 一律下线（`R-2-CL-CFG-5` 卡序由宿主决定）；figma 的 `src/client/contracts/slot-contract.ts` 三个导出（`SETTINGS_CARD_ID/ORDER/SLOT`）随之作废 → 该文件是 `check-repo.mjs` 唯一豁免点，删掉后旧字面量才可能在包内彻底归零。
5. **fail-open 口径需裁决**：三包现在「无 `configForms` → 不注册」（figma `register.ts:51`、oie `index.ts:204`、gwt `register-settings-card.ts:80`），而 `registerBundleConfigPage` 无 `configForms` 时**仍注册**默认值页。M1 先例（cost-panel / session-notification）是保留包内守卫，本 spec 应显式沿用同一侧，避免同仓两套语义。
6. **联动禁用面**：oie 第三行 `showWorkspaceEditorRows` 受 `showWorkspaceMenu` 节制，现在取自壳的 `value`；改面后取 `state.value.showWorkspaceMenu` 即等价，禁用原因可用 `disabledReasonKey`（需本包字典补键）。
7. **聚合面保留**：`plugins-settings-seat.ts` / `plugins-settings-tab.tsx` 及 `slot-names.ts` 的 item/tab 常量本批不动（ui-plus / prompt-hub 还要用）；三包迁完后 item 子槽的注册者只剩这两包。
8. **测试重写面**：三包 register spec 的「旧槽恰一条 / 按包槽零注册」要反转成「按包槽一条、key=包名、locale=NS」；三张卡 spec 的驱动方式要从传 `scope` 桩改成传 `state/actions` 桩；oie `settings-card.spec.tsx:298,300` 的版本展示断言若卡头改由壳体 `metaVersion` 渲染，落点随之变化。
9. **需求文档措辞校正**：`requirements.md:11` 写「注入面改为 `view` / `form`」，实测共享壳的注入面是 `view` / `t` + 注册期 `SettingsFormModel`；design 阶段应统一为代码事实。
