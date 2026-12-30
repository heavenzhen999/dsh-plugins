# 差距分析（kiro-validate-gap）

日期：2026-12-29
范围：feature `20261229-prompt-hub-clip-entry`；对照 `requirements.md` 与 `packages/dsh-prompt-hub`、`packages/dsh-plugin-shared`、已安装 DSH 0.2.2-rc.5 及既有 `20261113-prompt-hub` / `20261216-prompt-hub-overlay` 产物。

> 需求批准状态：`spec.json` 中 `approvals.requirements.approved` 仍为 `false`；本轮按技能规则继续做差距分析，结论可供需求修订与设计阶段使用。

## 1. 现状调查

### 1.1 领域资产与布局

- `packages/dsh-prompt-hub/src/shared/config.ts`：`CONFIG_DEFAULTS` 只有 `promptButtonEnabled: true`；`src/shared/types/config.ts` 的 `ConfigValues` / `Config` 也只有该键。
- `packages/dsh-prompt-hub/src/host/behaviors/config.ts`：单键 `Config` schema（`z.boolean().default(CONFIG_DEFAULTS.promptButtonEnabled).volatile()`）。
- `packages/dsh-prompt-hub/src/client/components/settings/`：`fields.ts` 只有一项布尔字段；`settings-card.tsx` 用共享 `createBooleanOnlySettingsCard`；`switches.ts` 的 `readButtonSwitches(scope)` 只读 `promptButtonEnabled`（`status === 'ready'` 才取 `getSnapshot().value`，失败回落默认值）。
- `packages/dsh-prompt-hub/src/client/index.ts`：`inject = ['locale', 'slots', 'configForms']`；`attachGatedSlot` 订阅 `scope` 并用 `readButtonSwitches(scope).promptButtonEnabled` 门控按钮槽与浮层槽；`registerClipAction` 在底部无条件调用；`optionalService(ctx, name)` 是既有的可选服务读取封装。
- `packages/dsh-prompt-hub/src/client/components/panels/clip-action.ts`：`createClipAction` 监听 `selectionchange` 与捕获阶段 `scroll`，在 `document.body` 挂 fixed 浮标；`positionOf(rect)` 只有「左缘对齐选区、下方优先、底部放不下翻上方」一条路径；`registerClipAction` 返回 `void`，没有 disposer 网关。
- `packages/dsh-prompt-hub/src/client/components/panels/clip-action-capture.ts`：`ClipSelectionState` 需要 `rect` / `text` / `role`；`buildClipCapture` 只用 `text` 与 `role`；`mountClipAction` 把浮标点击接到 `capture.save`。
- `packages/dsh-prompt-hub/src/client/components/settings/register.ts`：经共享 `registerBundleConfigPage` 注册 `plugins.bundle.config` 卡，字段表与卡体来自本包。
- 共享包：`packages/dsh-plugin-shared/src/client/contracts/slot-names.ts` 已有 `CONVERSATION_CHAT_TEXT_INTERACTION_SLOT = 'conversation.chat.text-interaction'`；`src/client/components/settings/config-field-specs.ts` 已有 `kind: 'select'`（`options` + `labelKey` + `defaultValue`）与 `parseDraft` 校验；`settings-field-row.tsx` 支持 boolean / select 的 native 行渲染并带常驻复位按钮。Prompt Hub 当前没有导入这两个共享项。
- 文档：`docs/limits/prompt-hub.md` 记载「设置表单由宿主从 `Config` schema 派生（只有 `promptButtonEnabled`）」与剪藏浮标/无开关现状；`docs/projects/internal-contracts/prompt-hub.md` 第 3、4 节记「单键 schema / 单行卡」与剪藏无开关；包 `README.md` 配置表只有一行；共享 `README.md` / `README.en.md` 的 `CONVERSATION_CHAT_TEXT_INTERACTION_SLOT` 使用方当前为「无」，`SettingsFieldRow` 使用方清单不含 `dsh-prompt-hub`。

### 1.2 宿主集成面（已核实）

- 当前安装 `@deepseek-ai/dsh@0.2.2-rc.5`、`@deepseek-ai/dsh-client-ui-conversation@0.2.2-rc.5`：
  - `uiConversation` 作为客户端服务暴露（`conversation/assembly.ts`），`interactions` 为公开只读属性；`interactions.register({ id, onInteraction })` 返回幂等 disposer，重复 id 抛错。
  - 槽 `conversation.chat.text-interaction` 为 keyed、session 作用域；`ChatView` 渲染时传 `trigger` / `readText()` / `dismiss()` / `clearSelection()`；key 必须等于注册的 `interaction.id`。
  - `TextInteractionTrigger` 为 `'selection' | 'contextmenu'`。聊天消息文本源（用户气泡、助手消息、推理行）带 `data-text-interaction-source`；右键在该根内会派发 `contextmenu`，即使没有选区也会派发（此时 `readText() === null`）；跨多个来源的选区 `readText()` 返回 `null`。
  - `contextmenu` 分支由宿主按指针坐标定位 surface 并处理 pointerdown 外部、Esc、blur、滚动/尺寸重排；宿主不自动聚焦，也不自动 `preventDefault` 浏览器原生菜单。
  - 桌面端用 `'dshDesktop' in globalThis` 判定（桌面 preload 注入 `window.dshDesktop`，纯浏览器网页端没有该键）；宿主客户端多处（`ui-chat/apply.ts`、`ui-settings-models`、`ui-settings-account` 等）使用同一判定。
- Prompt Hub 的 `package.json` 的 `dsh.client.inject` 已列出 `@deepseek-ai/dsh-client-ui-conversation`（客户端模块加载顺序依赖，不等同 Cordis 服务注入）；其 `devDependencies` 尚未包含该包的类型依赖，当前 `export const inject` 也没有 `uiConversation`。
- 仓库约束：客户端禁止直接手写槽名字面量（`R-CLIENT-SLOT-CONSTANTS`）；`.tsx` 不得读取 `ctx.*` / `window` 等宿主全局（`R-CLIENT-INJECTED-API`）；`ctx.get('uiConversation')` 一类字面量读取会触发降级登记要求（`R-TEST-DEGRADE-COVERAGE`），现有 `optionalService()` 封装是可选服务读取的口；配置 schema 叶子标 `.volatile()`、默认值引用 `CONFIG_DEFAULTS`、枚举用 `z.union([z.const(...), ...])`（`R-HOST-CONFIG-FILE`），`ConfigValues` 与 `Config` 键集一致（`R-CODE-SHARED-TYPES-CONFIG-FILE`）；设置卡字段必须经共享 `SettingsFieldRow` 带标签与常驻复位（`R-CONFIG-RESET-BUTTON` 等）。

### 1.3 测试与文档资产

- 现有测试钉值：`tests/client/components/settings/fields.spec.ts` 断言 `FIELDS` 长度 1、唯一 `promptButtonEnabled`、`CONFIG_DEFAULTS` 键集只有该项；`tests/host/behaviors/config.spec.ts` 断言默认键集；`tests/client/components/settings/settings-card.spec.tsx` 断言单行单开关；`tests/index.spec.ts` 的 `harness.push({ promptButtonEnabled: ... })` 与「剪藏、枚举、首屏与删除的接线」用例；`tests/client/behaviors/smoke.spec.ts` 与 `tests/client/components/settings/register-render.spec.ts` 的简化配置 scope；`tests/client/components/panels/clip-action.spec.*` 的位置/选区/挂载用例；`tests/client/i18n/locales.spec.ts` 约束 zh/en 键集一致、分区前缀集合与英文无 CJK。
- 测试环境为 jsdom，没有 `dshDesktop` 全局；桌面分支测试需显式设置与清理该全局并保证隔离。
- 门禁：新增 i18n 文案需走 `KEY` / `zh` / `en` 且分区前缀仍为既有 6 类；共享导出使用清单由 `R-PKG-SHARED-USAGE` 与实际 import 比对；包 README 有中英文结构同步要求（`R-DOCS-BILINGUAL`）；`engines.dsh` 全仓一致（`R-PKG-ENGINES-DSH`）。

## 2. 需求可行性与差距映射

| 需求 | 现状资产 | 差距标签 | 说明 |
| --- | --- | --- | --- |
| 1 配置项集合与默认值 | `src/shared/config.ts`、`src/shared/types/config.ts`、`src/host/behaviors/config.ts`、`src/client/components/settings/fields.ts`、`switches.ts`、`settings-card.tsx` | Missing | 需新增 `clipButtonEnabled`（boolean，默认 true）与 `clipAnchorDirection`（四向枚举，默认 `'down'`）；schema、值面、默认值、字段表、读取面、设置卡文案与测试须同步。`readButtonSwitches` 当前只处理布尔，需要增加枚举读取、非法值回落 `'down'` 与解析校验。 |
| 1 / 5 设置卡混合字段与复位动作 | `settings-card.tsx`、共享 `SettingsFieldRow` / `config-field-specs.ts` | Missing / Constraint | 共享包已支持 `select` 与混合字段行；但 `createBooleanOnlySettingsCard` 会过滤非 boolean 字段并把 `onEdit` 强转为 `next === 'true'`，不能直接承接 select。Prompt Hub 需改为自行遍历 `FIELDS` 调用共享 `SettingsFieldRow`（参考 `dsh-cost-panel` 的混合字段卡），或经审慎评估扩展共享卡工厂。使用共享 `SettingsFieldRow` / `booleanOnlyFieldRowLabels` 后须同步共享 README 使用方清单与内部契约消费清单，避免 `R-PKG-SHARED-USAGE` 失败。 |
| 2 剪藏入口总开关与生命周期 | `src/client/index.ts` 的 `attachGatedSlot` / `subscribeScope`；`clip-action.ts` 的 `registerClipAction` | Missing / Constraint | 剪藏当前无开关且无条件注册；`registerClipAction` 返回 `void`，不能直接作为 `attachGatedSlot` 的 `attach` 返回值。需要把剪藏挂载改为返回 disposer 或为剪藏建立独立开关 effect，并按环境分别挂载/摘除桌面交互与网页浮标；同时扩展开关读取以同时返回 `clipButtonEnabled` 与锚点方向。 |
| 3 桌面端聊天文本选区右键入口 | 宿主 `uiConversation.interactions`、`conversation.chat.text-interaction` 槽、`client/index.ts`、共享槽常量 | Missing | Prompt Hub 尚未注册文本交互消费者，也未注册 keyed surface；需新增注册模块/surface 组件，按环境与开关在 `ctx.effect` 内注册/注销贡献与槽。订阅 `scope` 变化需与配置开关一致。参考 `dsh-message-quotes` 的注册与 surface 用法。 |
| 3 桌面端剪藏数据路径 | `clip-action-capture.ts` 的 `ClipCaptureShares` / `ClipSelectionState` | Missing / Constraint | 宿主右键 surface 只有 `readText()`，没有选区矩形与消息角色；现有 `ClipSelectionState` 需要 `rect`，`mountClipAction` 由浮标点击驱动。需要为桌面右键建立可复用的剪藏触发路径（复用 `buildClipCapture` / `createClipCapture` 的建档、截断、提示、`onSaved`），构造 `role: null`、忽略 `rect`，并处理 in-flight 去重与 `dismiss()`/`clearSelection()` 收尾。 |
| 3 桌面端环境判定与能力缺失 | `client/index.ts`、全局 `dshDesktop` | Missing / Constraint | 需在组合根/注册模块判定桌面并只在桌面注册右键交互；surface 组件不直接读全局。`uiConversation` 需作为可选能力读取（现有 `optionalService()` 或审慎评估注入声明），保证缺失时 fail-open 且不触发未登记降级口；若追加类型 import，需按平台包 `import type` 规则处理 devDependency 与 manifest。 |
| 3 右键入口关闭语义 | 宿主 `useTextInteraction`（已核实） | Constraint / Unknown | 宿主负责 pointerdown 外部、Esc、blur、滚动重排；不负责自动聚焦，也不自动 `preventDefault` 浏览器原生菜单。是否需要 `request.preventDefault()`、surface 的键盘可访问性、点击后 `dismiss()`/`clearSelection()` 的顺序需设计阶段决定并经真实宿主验证。 |
| 4 网页端剪藏浮标四向定位 | `clip-action.ts` 的 `positionOf(rect)`、`BADGE_HEIGHT` / `GAP` / `EDGE`、`mountClipAction`、`client/index.ts` | Missing | 当前仅支持「下→上」两向回退，且为固定左对齐。需新增四向定位（上/下/左/右）及水平/垂直落点、视口回退/夹取规则；配置方向需传入挂载与渲染，配置保存后的新浮标按新方向定位；`clip-action.spec.*` 的位置与重算用例需扩展。 |
| 4 网页端不提供右键入口 | 客户端装配、宿主文本交互根 | Missing / Constraint | 宿主 `ui-chat` 在网页端也会派发 `contextmenu`；只要网页端不注册（或 handler 对环境/开关判定后不 `open()`）即可不出现入口。需用环境判定与测试区分两端，避免同一环境出现双入口。 |
| 5 环境专用配置项边界 | `client/index.ts`、配置 schema、设置卡 | Missing | 三项配置在两端设置卡都渲染；行为读取按环境选择：桌面只执行 `promptButtonEnabled` 与 `clipButtonEnabled`，网页三项都生效；不得为桌面右键另加字段。需要确保配置读取/保存不因环境过滤字段，且默认值与回落一致。 |
| 6 既有行为不回归与文案文档同步 | 既有测试、`packages/dsh-prompt-hub/README.md` / `README.en.md`、`docs/limits/prompt-hub.md`、`docs/projects/internal-contracts/prompt-hub.md`、共享 `README*.md` | Missing / Constraint | 配置/设置卡/装配/剪藏/i18n 测试均有硬断言需同步更新；新增 `settings`/`clip` 文案键需双语文案并保持键集一致；limits 需新增宿主文本交互/右键入口依赖面与失效后果，删除「剪藏无开关 / 单字段」旧口径；内部契约与中英文 README 配置表、共享使用方清单需同批更新。 |

### 2.1 关键约束与风险信号

- **桌面与网页双路径必须互斥**：现有 `registerClipAction` 无条件挂载自绘浮标；若不按环境拆分，桌面端会同时出现宿主右键 surface 与自绘浮标，网页端若错误注册交互也会双入口。环境判定须落在组合根/注册模块，并同时门控两套挂载。
- **桌面端剪藏缺少 `rect` / `role`**：需求允许角色不可判定时只记采集时间；实现需避免为伪造 `ClipSelectionState` 而绕过校验，应抽出可复用建档入口，保证 `text` / `title` / 截断 / 提示行为与网页端一致。
- **rc.2 兼容性未核实**：当前已核实 0.2.2-rc.5 具备 `uiConversation.interactions` 与 `conversation.chat.text-interaction`；包 `engines.dsh` 下界为 `>=0.2.2-rc.2 <0.3.0`（全仓一致，不能单包抬高）。若 rc.2 无该 API，需在设计中明确 fail-open 仍满足需求 3.8，或按规则处理全仓版本约束。
- **设置卡是混合字段首次需求**：共享 `SettingsFieldRow` 与 select 规格已具备，但 Prompt Hub 是首个在此卡里同时使用 boolean + select 的消费方；不改共享组件源码是更小改动，但必须同步共享 README 使用方清单、内部契约清单与 `R-PKG-SHARED-USAGE` 校验。
- **测试面广**：jsdom 无 `dshDesktop`；配置测试、设置卡测试、装配测试、剪藏定位测试、i18n 测试与新增桌面交互测试需要一起改造，验证成本集中在本包而不是跨包。
- **无阻塞的需求内部矛盾**：需求 1–6 的边界基本自洽；UI 设计门已判 `required: false`（只增删既有设置卡条目与交互行为），无稿面依赖。

## 3. 实施方式选项

### 方案 A：扩展现有模块（最小改动）
- 扩展 `shared/config.ts` / `types/config.ts` / `host/behaviors/config.ts` / `fields.ts` / `switches.ts`；把 `settings-card.tsx` 改为基于共享 `SettingsFieldRow` 的混合字段卡；在 `clip-action.ts` 扩展 `positionOf(rect, direction)`；在 `client/index.ts` 用 `attachGatedSlot` 门控剪藏入口，并把桌面右键交互的注册与一个最小 surface 组件就近放在 `panels/` 下。
- 优点：文件新增最少、沿用既有 `clip-action-capture` / `attachGatedSlot` / 共享设置行；对既有结构侵入较小。
- 缺点：`clip-action.ts` 同时承担网页自绘浮标、桌面环境分支与四向定位，职责变重；`client/index.ts` 同时处理按钮、浮标、桌面交互三种生命周期，容易膨胀。
- 兼容性：需保持 `createClipAction` / `positionOf` 的既有调用方与测试（新增可选方向参数、`registerClipAction` 的 disposer 返回形态）不破坏既有行为。

### 方案 B：新建组件/模块
- 新建独立的剪藏入口注册模块（按环境选择 Web 浮标或桌面文本交互）、独立的桌面 surface 组件、独立的四向定位纯函数/模块与混合字段设置卡；`client/index.ts` 只做装配。
- 优点：桌面右键与网页浮标边界清晰、各自可单测；`client/index.ts` 保持薄；混合字段卡与共享行解耦。
- 缺点：新增文件与胶水层较多，需要对既有 `clip-action.ts` / `clip-action-capture.ts` 做接口抽取（否则出现重复建档逻辑）；对小型场景可能引入多余抽象。

### 方案 C：混合方式（推荐进入 design 评估）
- 保留并小幅扩展 `clip-action.ts`（增加方向参数与 `positionOf` 四向/回退），保留 `clip-action-capture.ts` 的建档逻辑；新增一个桌面端剪藏交互注册模块与 keyed surface 组件（复用共享 `CONVERSATION_CHAT_TEXT_INTERACTION_SLOT` 与 `uiConversation.interactions`），从既有 capture 中抽出可复用的 `text + role` 建档入口；`settings-card.tsx` 改为直接遍历 `FIELDS` 调用共享 `SettingsFieldRow`，不修改共享源码；配置读取面扩展为返回 `{ promptButtonEnabled, clipButtonEnabled, clipAnchorDirection }`。
- 优点：在「桌面宿主入口」与「网页自绘浮标」之间建立清晰的责任缝；新增 surface 注册模块可独立测试，配置与定位扩展保持在现有模块内；既避免共享架构改动，又避免把三种生命周期全塞进 `client/index.ts`。
- 缺点：需要小心定义 `clip-action-capture` 的复用接口与 `client/index.ts` 的环境/开关编排，确保两路径共享 in-flight 与提示且不重复挂载。
- 兼容性：现有按钮/浮层/剪藏测试可大部分保留，只需扩展夹具与新增桌面用例；共享 README 使用方清单与文档需同批更新。

## 4. 工作量与风险

- 工作量：**M（3–7 天当量）** — 配置 schema/类型/设置卡混合字段、两端剪藏生命周期与环境判定、桌面文本交互注册与 surface、网页四向定位、测试夹具与文档/共享清单同步均在单包内，但集成面较多。
- 风险：**中** — 宿主 rc.2 是否具备 `uiConversation.interactions` / `conversation.chat.text-interaction` 尚未在 rc.2 实测；桌面右键 surface 的 `preventDefault`、焦点/关闭时序需真实宿主验证；双路径门控与 jsdom 环境隔离有测试设计成本；其余为成熟模式内的常规改造。

## 5. 面向设计阶段的建议与 Research Needed

1. **rc.2 兼容性**：确认 `engines.dsh` 下界 `0.2.2-rc.2` 是否同样暴露 `uiConversation.interactions` 与 `conversation.chat.text-interaction`；若不暴露，设计必须明确 fail-open 语义（需求 3.8 仍成立）或按全仓规则处理版本约束，不能只改本包 `engines.dsh`。
2. **桌面右键交互细节**：决定是否在 `onInteraction` 中调用 `request.preventDefault()`、surface 点击后的 `dismiss()` / `clearSelection()` 顺序、焦点与键盘可达性；将跨多消息选区 `readText() === null`、空选区派发与 Esc/外部关闭纳入设计验证。
3. **剪藏建档复用**：明确桌面右键如何复用 `buildClipCapture` / `createClipCapture` 而不伪造 `rect` 或重复建档代码；确定 `ClipSelectionState` 的兼容扩展方式与 `role: null` 时的来源标记结果。
4. **环境判定与服务读取**：确定 `'dshDesktop' in globalThis` 的落点（组合根或注册模块）与 `uiConversation` 的可选读取方式，确保满足 fail-open、不新增降级登记口、surface 组件不读全局；确认是否需要为 `@deepseek-ai/dsh-client-ui-conversation` 增加类型 devDependency 或采用本地窄类型。
5. **设置卡与共享面**：确定 `SettingsCard` 直接用共享 `SettingsFieldRow` 承接 boolean + select 的具体实现与 labels/复位语义；确认不改共享源码的前提下需要更新的共享 README 使用方清单与 `docs/projects/internal-contracts/plugin-shared.md` 消费清单。
6. **网页四向定位规则**：明确上/下/左/右的水平/垂直对齐、固定间隙与视口回退/夹取算法，以及配置变更后已显示浮标的更新时机；保留现有 `clip-action` 选区排除与测试回归。
7. **文档与测试**：设计阶段列出需要更新的测试文件、共享使用方登记、双语文案键、`docs/limits/prompt-hub.md` 新依赖面条目与内部契约旧口径替换清单；保持 `ui_design.required = false` 的判定依据并在验证阶段复核无新增屏级结构。

（kiro-validate-gap 结论：差距分析完成；未发现阻塞设计的内部矛盾，设计阶段优先评估方案 C。）

---

## 6. 设计 Discovery 与综合记录（kiro-spec-design）

### 6.1 调研范围与所采用模式

- **类型**：扩展（既有 `dsh-prompt-hub` 插件 + 宿主公开客户端能力接入），按 `.kiro/settings/rules/design-discovery-light.md` 做轻量 discovery，不做 WebSearch（未引入新外部库）。
- **咨询的本地指引**：`.kiro/settings/rules/design-principles.md`、`design-discovery-light.md`、`design-synthesis.md`、`design-review-gate.md`；模板 `.kiro/settings/templates/specs/design.md` 与 `research.md`；仓库约束 `docs/standards/` 与 `.repo-lint.yaml` 检查项（通过既有规格门禁要求在工作区既有报告中核对，不重读条款全文）。
- **宿主参考**：已安装 DSH 0.2.2-rc.5 的 `dsh-client-ui-conversation`（`uiConversation.interactions` 与 `conversation.chat.text-interaction` keyed 槽）、`dsh-client-ui-chat` 的文本交互手势派发与 `dsh-message-quotes` 注册范式；`dsh-client-ui-sidebar-browser` / `dsh-client-ui-chat` 等对 `dshDesktop` 的既有判定用法。
- **仓库参考**：`dsh-cost-panel` 的混合字段设置卡（直接使用共享 `SettingsFieldRow`）、`dsh-prompt-hub` 既有 `register.ts` / `shares.ts` / `clip-action*`、共享 `config-field-specs.ts` 与 `slot-names.ts`。

### 6.2 关键发现

1. **宿主能力足以承载桌面右键入口**：`uiConversation.interactions.register` 返回 disposer；`conversation.chat.text-interaction` 为 keyed 槽，组件收到 `trigger` / `readText()` / `dismiss()` / `clearSelection()`；桌面判定 `'dshDesktop' in globalThis` 与宿主客户端自身一致。宿主定位 surface 并管理外部点击/Esc/blur/滚动重排，但不管理焦点，也不自动阻止浏览器原生右键菜单；这些边界在设计决策中显式处理。
2. **设置卡已具备混合字段基础设施**：共享 `ConfigFieldSpec` 支持 `select`，`SettingsFieldRow` 支持 boolean/select/复位；Prompt Hub 当前只用 `createBooleanOnlySettingsCard`，需改为自己遍历字段表调用共享行，不改共享组件源码，但必须同步共享 README 使用方清单与内部契约登记。
3. **剪藏建档引擎可复用但入参需泛化**：`buildClipCapture` / `createClipCapture` 的实际输入只需 `text` 与 `role`；`rect` 仅属于网页剪藏浮标。把建档入参收窄为 `ClipTextSelection { text; role }`，桌面右键传入 `role: null` 即可复用截断、标题、来源采集时间、成功/失败提示与 `onSaved` 刷新，不复制建档代码。
4. **生命周期现状阻碍开关门控**：`client/index.ts` 无条件调用 `registerClipAction`；`attachGatedSlot` 可复用但剪藏挂载需要返回 disposer 并处理方向变化重算。网页路径由组合根直接调用 `mountClipAction` 并持有其 `action.recompute()`，不把桌面交互与网页浮标两种生命周期塞进同一组件。

### 6.3 设计决策

#### 决策：桌面与网页双路径采用「混合」实现
- **背景**：要求桌面端仅右键入口、网页端仅四向浮标，且两端共享建档与配置；同时避免把宿主交互塞进自绘浮标组件。
- **考虑过的备选**：A 扩展现有模块（两类生命周期挤进 `clip-action.ts`/`client/index.ts`）；B 全部新建（过度抽象、仍需复用建档）；C 混合（保留 `clip-action-capture.ts` 建档与 `clip-action.ts` 定位，新建桌面 `clip-interaction.ts` + `prompt-hub-clip-action.tsx`，设置卡用共享行）。
- **选定的做法**：方案 C。`clip-interaction.ts` 负责 `uiConversation.interactions` 注册与 keyed surface 注册；`prompt-hub-clip-action.tsx` 只吃宿主 props 与注入的 `onClip`；`client/index.ts` 用环境判定与 `attachGatedSlot` 分别门控桌面/网页入口；设置卡直接遍历 `FIELDS` 调用 `SettingsFieldRow`。
- **理由**：桌面宿主入口与网页自绘浮标的责任缝清晰，各自可独立测试；共享建档、提示与配置读取复用既有模块；不修改共享源码。
- **取舍**：需要小幅重构 `client/index.ts` 的剪藏挂载与 `clip-action-capture.ts` 的入参类型；桌面/网页测试需要分别装夹具。
- **后续事项**：实现期验证 `uiConversation` 缺失时 fail-open、桌面/网页互斥与 `clipButtonEnabled` 实时挂摘。

#### 决策：环境判定与宿主服务读取
- **背景**：需求 3.8 要求宿主能力缺失时 fail-open；仓库禁止 `.tsx` 读全局，`ctx.get` 字面量读取有降级登记要求。
- **选定的做法**：新增 `client/behaviors/environment.ts` 导出 `isDesktopRuntime(host = globalThis)` 返回 `'dshDesktop' in host`，只由组合根/注册模块调用；`uiConversation` 通过组合根现有 `optionalService()` 动态读取，缺失时跳过桌面交互注册并返回 noop disposer；不在 surface 组件里读全局或 `ctx`。不新增 `@deepseek-ai/dsh-client-ui-conversation` devDependency，使用本模块声明的窄结构类型（与现有 `PromptHubSlotRegistry` 风格一致），`dsh.client.inject` 已包含该客户端模块。
- **理由**：满足 fail-open 与门禁约束，避免依赖安装与 lockfile 变更。
- **取舍**：宿主类型以窄契约自持，宿主 API 变更需按 Revalidation Triggers 复评。
- **后续事项**：确认 `optionalService` 读取不触发新的降级登记口；核对 `slots` 窄接口与 keyed 槽注册兼容。

#### 决策：桌面右键入口的语义与交互
- **背景**：需求 3 要求右键选中聊天文本显示入口、无选区/跨来源不显示、Esc/外部关闭、角色不可判定只记采集时间。
- **选定的做法**：只注册 `contextmenu` 触发消费者（id/key 固定 `prompt-hub-clip`）；`onInteraction` 仅当 `trigger === 'contextmenu'` 且 `readText() !== null` 时调用 `request.preventDefault()` 与 `request.open()`；surface 渲染一个「存为提示词」菜单项式按钮，`onPointerDown` 阻止选区丢失，点击时以当前 `readText()` 调 `createClipCapture.save({ text, role: null })`；成功（`ok === true`）才调用宿主 `clearSelection()` 与 `dismiss()`，失败保留入口与选区并由既有剪藏提示呈现错误；宿主未提供 `uiConversation.interactions` 时不注册任何内容、不抛错。
- **理由**：不伪造选区矩形与角色；复用既有剪藏建档与错误提示；成功收尾、失败可重试的口径与网页浮标一致。
- **取舍**：桌面端不显示来源角色（只写采集时间），满足需求 3.4 的降级口径；surface 不做焦点陷阱（需求未要求）。
- **后续事项**：真实宿主验证右键菜单是否被原生菜单竞争、Esc/外部点击/滚动重排、点击后选区清理时序。

#### 决策：网页四向锚点定位与配置热更新
- **背景**：需求 4 要求上/下/左/右默认下、视口不足自动改放、保存方向后新浮标生效。
- **选定的做法**：`ClipAnchorDirection = 'up' | 'down' | 'left' | 'right'` 与 `CLIP_ANCHOR_DIRECTIONS` 放在共享值面，`CONFIG_DEFAULTS.clipAnchorDirection = 'down'`；`positionOf(rect, direction = 'down', viewport?, badgeSize?)` 计算四向落点（下/上按选区水平左对齐，左/右与选区上缘对齐），首选方向放不下时先试对侧方向，仍放不下再夹回视口；渲染时使用元素实测宽高，量不到时用本地回退常量；`ClipActionShares` 增加 `getDirection?: () => ClipAnchorDirection` 由渲染时读取，组合根在 `scope` 变化时调用已挂载 `action.recompute()`，使已显示浮标也按新方向重排。
- **理由**：规则纯函数化便于单测与回退验证；方向可热更新且不重建监听。
- **取舍**：左/右定位需要浮标宽度，实现增加一个尺寸参数与回退常量；阈值为视口内可容纳的完整矩形。
- **后续事项**：用不同视口/选区/方向用例验证四向与回退；确认现有选区排除与剪藏手势不回归。

#### 决策：设置卡混合字段实现保持共享源码不动
- **背景**：需求 1 需要三项配置与常驻复位，共享已有 `SettingsFieldRow` 与 select 规格，但 `createBooleanOnlySettingsCard` 只处理 boolean。
- **选定的做法**：`FIELDS` 声明为 3 项（两项 boolean + 一项 select），Prompt Hub 的 `settings-card.tsx` 自己遍历字段调用共享 `SettingsFieldRow` 与 `booleanOnlyFieldRowLabels`，按 `spec.kind` 把 boolean/select 的 `onEdit` 转成 `actions.edit(field, value)`；不修改共享源码，但更新共享 README 的 `SettingsFieldRow` / `booleanOnlyFieldRowLabels` 使用方表与 `docs/projects/internal-contracts/plugin-shared.md`，并从 `createBooleanOnlySettingsCard` 使用方表移除 Prompt Hub；导入 `CONVERSATION_CHAT_TEXT_INTERACTION_SLOT` 后同步槽常量使用方表。
- **理由**：最小改动，复用既有共享行（标签/说明/复位/非法值统一）；共享包无新导出与锁步。
- **取舍**：Prompt Hub 自有卡体代码增加，需覆盖混合字段行渲染/复位/保存测试；共享使用方清单维护成本增加。
- **后续事项**：核对 `R-PKG-SHARED-USAGE`、`R-CONFIG-*` 与 README 双语门禁。

#### 决策：不新增依赖与数据迁移
- **背景**：本特性只扩展配置面与客户端入口，不涉及存储/协议。
- **选定的做法**：不新增 npm 依赖，不改 `package.json` 依赖、`cordis.patch.yml`、词库 JSON/路由/错误码；配置持久化沿用宿主 `settings` 命名空间，旧配置缺 `clipButtonEnabled` / `clipAnchorDirection` 时由默认值回落。
- **理由**：无迁移风险，包兼容范围保持不变。
- **取舍**：宿主 0.2.2-rc.2 是否具备同一文本交互 API 仍为风险项；按需求 3.8 fail-open 处理缺失能力。
- **后续事项**：设计验证记录 rc.5 行为；发布前若需声明 rc.2 兼容边界，按规则评估，不单独抬高本包 `engines.dsh`。

### 6.4 风险与缓解

- **rc.2 宿主 API 未实测** — 本机仅验证 rc.5；缓解：实现保持可选读取与 fail-open，设计验证清单以 rc.5 真机为准，若发布要求 rc.2 则先补实测。
- **右键 surface 与原生菜单/选区时序** — 宿主不自动 `preventDefault`、不管理焦点；缓解：仅在 `contextmenu` 且有选中文本时阻止默认并打开，点击前阻止选区丢失，真机验证 Esc/外部关闭与滚动跟随。
- **共享使用方清单漏登** — 导入共享槽常量/字段行后 `R-PKG-SHARED-USAGE` 会检出；缓解：同批更新共享两份 README 与内部契约消费清单，运行 `pnpm check:all` 前先自查。
- **jsdom 无布局/无 `dshDesktop`** — 定位与桌面分支测试需可注入尺寸与显式设置全局；缓解：`positionOf` 接受 viewport/badgeSize，测试统一清理全局，桌面交互使用 fake `uiConversation`/`slots`。

### 6.5 参考资料

- [上下文菜单服务与文本交互 API](../../../packages/dsh-prompt-hub/src/client/behaviors/shares.ts) — 既有装配面与会话绑定模式（内部路径）。
- [提示词库内部契约](../../../docs/projects/internal-contracts/prompt-hub.md) — 当前配置/剪藏事实来源，待同步。
- [共享组件文档](../../../packages/dsh-plugin-shared/README.md) — `SettingsFieldRow` 与槽常量使用方清单来源。
- `.kiro/settings/rules/design-principles.md`、`design-discovery-light.md`、`design-synthesis.md`、`design-review-gate.md` — 本次设计遵循的本地规则。
