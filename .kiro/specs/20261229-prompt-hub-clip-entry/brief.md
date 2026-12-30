# Brief: 20261229-prompt-hub-clip-entry

## Problem

`dsh-prompt-hub` 的选中文本剪藏入口目前没有独立开关，并且只在网页端以自绘浮标出现。DSH 桌面端用户期望从聊天文本的右键菜单进入剪藏，网页端用户则需要能调整浮标相对选区的位置（锚点方向）。同时，用户要求这些配置项在桌面端和网页端的设置卡里都存在，但各配置项只在自己对应的环境起作用。

## Current State

- `packages/dsh-prompt-hub/src/shared/config.ts` 与 `src/shared/types/config.ts` 只有 `promptButtonEnabled` 一项配置；`src/host/behaviors/config.ts` 的单键 schema 与 `src/client/components/settings/fields.ts`、`settings-card.tsx` 均按单布尔字段写死，设置卡使用共享 `createBooleanOnlySettingsCard`。
- 剪藏入口在 `src/client/components/panels/clip-action.ts`：监听 `selectionchange` 与捕获阶段 `scroll`，在 `document.body` 上挂 `position: fixed` 的「存为提示词」按钮；`positionOf(rect)` 固定左缘对齐选区、下方留间隙，底部放不下时翻到选区上方。`src/client/index.ts` 通过 `registerClipAction` 无条件注册，没有配置开关。
- 剪藏建档、提示与词库刷新在 `clip-action-capture.ts`、`clip-action-toast.tsx` 等文件中，正文截断、来源角色判定与错误提示已有行为需要保持。
- 宿主 DSH 0.2.2-rc.5 提供 `ctx.uiConversation.interactions.register({ id, onInteraction })`，`TextInteractionTrigger` 为 `'selection' | 'contextmenu'`；`conversation.chat.text-interaction` 是 keyed 槽，surface 组件收到 `trigger` / `readText()` / `dismiss()` / `clearSelection()`。右击聊天消息文本时会派发 `contextmenu`；宿主按指针位置放置 surface 并管理外部点击、Esc、blur、滚动重排，但不自动聚焦，也不自动 `preventDefault` 浏览器菜单。surface 契约不提供选区矩形或指针坐标。
- 桌面端可由客户端全局 `'dshDesktop' in globalThis` 判定（桌面 preload 注入），纯浏览器网页端没有该键。仓库既有 `dsh-message-quotes` 插件可作注册与 keyed surface 的参照。
- 共享包已有 `CONVERSATION_CHAT_TEXT_INTERACTION_SLOT` 常量，以及支持 `kind: 'select'` 的 `ConfigFieldSpec` / `SettingsFieldRow`；但 `dsh-prompt-hub` 尚未导入该槽常量或混合字段卡用法，共享 README 使用方清单需同步。
- 既有 `20261113-prompt-hub` 与 `20261216-prompt-hub-overlay` 均已实现完成；浮层、面板、删除确认、剪藏选区排除与提示行为必须保持。

## Desired Outcome

配置项统一为三项，全部在所有环境的设置卡中出现；每项都有标签、说明与常驻「恢复默认」：

| 字段 | 类型 | 默认 | 生效范围 |
| --- | --- | --- | --- |
| `promptButtonEnabled` | boolean | `true` | 桌面端与网页端；保持现有「提示词」按钮与浮层行为 |
| `clipButtonEnabled` | boolean | `true` | 桌面端与网页端；桌面端门控聊天文本选区右键剪藏入口，网页端门控剪藏浮标 |
| `clipAnchorDirection` | `'up' \| 'down' \| 'left' \| 'right'` | `'down'` | 仅网页端生效；桌面端保留配置值但不参与行为 |

行为要求：

- `clipButtonEnabled` 关闭时，两端都不出现剪藏入口（桌面端不注册右键剪藏项，网页端不显示浮标）；重新打开后恢复，不要求刷新页面。
- 桌面端：选中聊天消息文本并右键时，出现「存为提示词」入口（经宿主 `contextmenu` 文本交互触发，由宿主定位与关闭）；桌面端不再显示剪藏浮标，也不响应网页端式的 selection 浮标。只有在 `contextmenu` 且 `readText()` 非空时打开入口。
- 网页端：保留选中文本后的剪藏浮标；`clipAnchorDirection` 控制浮标相对选区的四向锚点位置，默认下方；目标方向在视口内容纳不下时按可用空间翻到对侧/可用方向。方向切换后新打开的浮标即按新方向定位。网页端不提供选区右键剪藏入口。
- 桌面端和网页端的剪藏建档、截断、来源角色、提示、刷新词库等既有行为不变；桌面端无法取得来源角色时按既有「判不出不伪造」口径处理。

## Approach

采用「桌面走宿主文本交互右键槽、网页保留自绘浮标并扩展四向定位」的双路径实现，剪藏建档与反馈逻辑共用：

- 在组合根或注册模块统一用 `'dshDesktop' in globalThis` 判定运行环境（不在 `.tsx` 组件里直接读宿主全局）；同时用一个配置读取面读取三项配置，订阅 `scope` 变化驱动生命周期。
- 桌面端：当 `clipButtonEnabled` 开启且 `uiConversation` 可用时，向 `ctx.uiConversation.interactions.register` 注册剪藏文本交互（id 固定且唯一），只接受 `trigger === 'contextmenu'` 且 `readText() !== null` 的请求并 `request.open()`；在 `conversation.chat.text-interaction` keyed 槽注册同 id surface 组件，渲染本地化的「存为提示词」操作项；点击后复用现有剪藏建档与提示链路。按环境与开关在 `ctx.effect` 内挂载/摘除贡献与 surface 注册；宿主服务缺失时 fail-open（不注册、不抛错、不退回桌面浮标）。桌面端不启动自绘选区监听与浮标。
- 网页端：保留 `clip-action.ts` 的选区监听与 portal 浮标，把 `positionOf` 扩展为按 `clipAnchorDirection` 计算四向落点并处理视口回退；用 `clipButtonEnabled` 门控剪藏入口挂载/摘除，方向读取当前配置并在变更后对新浮标生效。
- 配置与设置卡：扩展 `ConfigValues`、`CONFIG_DEFAULTS` 与 host schema（布尔与四向枚举，叶子 `volatile`，默认值引用 `CONFIG_DEFAULTS`）；字段表改为 boolean + select 混排，Prompt Hub 自己的设置卡直接使用共享 `SettingsFieldRow`（或等价共享行）承接混合字段，不改共享组件源码；全部新增文案进入本包 `KEY` / `zh` / `en`。
- 共享使用方与文档：导入 `CONVERSATION_CHAT_TEXT_INTERACTION_SLOT`（或按实现需要的新共享导出）时同步共享 README 使用方清单与内部契约消费清单；更新本包中英文 README、`docs/limits/prompt-hub.md` 与 `docs/projects/internal-contracts/prompt-hub.md` 中「只有一项开关 / 剪藏无开关」的旧表述。

## Scope

- **In**：三项配置的 schema/值面/默认值/校验读取；设置卡支持布尔与四向 select 混排及常驻「恢复默认」；`clipButtonEnabled` 两端门控与生命周期；桌面端 `contextmenu` 文本交互注册、keyed surface 渲染与剪藏接入；网页端四向锚点定位与视口回退；剪藏相关 i18n 文案；相关组件/行为/配置测试；共享使用方清单、包 README、limits 与内部契约文档同步。
- **Out**：不改 `promptButtonEnabled` 的现有语义与按钮/浮层槽位；不改词库 CRUD 路由、存储格式、协议错误码；不改 AI 润色（已移除）或新增提示词功能；不迁移 `20261113-prompt-hub` / `20261216-prompt-hub-overlay` 的标准规格产物；不改宿主 DSH 代码；不引入 `ctx.contextMenus` 的聊天文本目标（宿主无该目标）；桌面端不保留浮标、网页端不引入右键入口；不改共享组件源码（除非实现证明必须，届时按规则处理）。

## Boundary Candidates

- 配置契约与字段面：`ConfigValues`、host schema、switches 读取、字段表、设置卡、i18n 文案。
- 剪藏入口生命周期门控：按 `clipButtonEnabled` 与环境挂载/摘除桌面贡献与网页自绘入口。
- 桌面端剪藏交互：`uiConversation.interactions` 注册与 `conversation.chat.text-interaction` surface。
- 网页端剪藏浮标：四向 `positionOf` 与配置变化后的重定位语义。
- 共享使用面与文档：槽常量/共享行组件的消费登记、README、limits、内部契约。

## Out of Boundary

- 不把网页端剪藏迁移到宿主 `conversation.chat.text-interaction` 槽（会受宿主固定定位限制，无法满足四向锚点方向）。
- 不做桌面端右键入口之外的菜单定制（不接管宿主原生/右键菜单渲染、不新增宿主菜单目标）。
- 不修改 `docs/standards/**` 条款、门禁脚本或宿主包；不调整 DSH 版本下界。
- 不改变剪藏浮标之外的其它浮层（词库面板、删除确认弹窗）的定位或交互。

## Upstream / Downstream

- **Upstream**：DSH 0.2.2-rc.5 客户端 `uiConversation.interactions` 与 `conversation.chat.text-interaction` keyed 槽、`TextInteractionTrigger` 契约、桌面 preload `dshDesktop` 标记；`@heavenzhen999/dsh-plugin-shared` 的槽常量、`ConfigFieldSpec` 与 `SettingsFieldRow`；`dsh-prompt-hub` 现有配置面、剪藏建档与取数面。
- **Downstream**：后续需要混合字段设置卡或文本右键交互的插件可参考本包两张注册方式； `docs/limits/prompt-hub.md` 与内部契约文档将记录本包三配置项与环境差异。

## Existing Spec Touchpoints

- **Extends**：无。本需求是新边界，按新 spec 目录建立，不改写既有规格产物。
- **Adjacent**：`20261113-prompt-hub`（需求 5 剪藏行为、需求 7 单开关设置卡）与 `20261216-prompt-hub-overlay`（浮层槽、删除确认、剪藏排除选择器）的既有不变量必须保留；本 spec 不重开它们，但在 requirements 阶段需重述受影响的剪藏与配置行为作为回归约束。`docs/limits/prompt-hub.md` 与 `docs/projects/internal-contracts/prompt-hub.md` 的当前「单字段 / 剪藏无开关」事实需随实现就地更新。

## Constraints

- 项目启用 UI 设计门：在 requirements 阶段按 `.kiro/settings/rules/ui-design-gate.md` 判定 `ui_design.required`，不得预设 false；新增设置字段/卡面与剪藏入口 surface 是否构成屏级结构变化由该阶段裁决，若判 true 需先走 UI 契约与出稿流程。
- 槽名字面量：`src/client/**` 与测试中禁止手写 `conversation.chat.text-interaction`，必须使用共享 `CONVERSATION_CHAT_TEXT_INTERACTION_SLOT` 常量；不改共享源码时也要同步共享 README 使用方清单与 `docs/projects/internal-contracts/plugin-shared.md`。
- 客户端装配约束：`inject` 只能是纯字符串数组字面量；读 `uiConversation` 需按可选服务或声明注入处理，缺失时 fail-open 且不新增未登记的降级口；环境判定与宿主服务读取放在组合根/注册模块，surface 组件只吃 props。
- 配置 schema 约束：leaf 字段标 `.volatile()`，`.default(...)` 必须引用 `CONFIG_DEFAULTS.<field>`；四向枚举用 `z.union([z.const(...), ...])`，默认值在枚举内；`ConfigValues` 与 `Config` 键集一致；所有字段都要标签、说明与常驻「恢复默认」，不使用「已覆盖」徽章。
- 兼容性：包 `engines.dsh` 为全仓一致范围 `>=0.2.2-rc.2 <0.3.0`；当前已核实 0.2.2-rc.5 具备上述能力，但 rc.2 是否已有同一 API 未在本机核实，实施不得擅自抬高单包下界；若 API 只在更高版本存在，需在 design 阶段显式处理兼容口径。
- 测试：jsdom 默认没有 `dshDesktop`，桌面用例需显式定义/清理该全局并保持用例隔离；配置测试、设置卡测试、`tests/index.spec.ts` 的开关门控与剪藏注册断言需同步更新；单包测试恒跑全包，验收命令输出 ≤40 行并带退出码。
- 版本与文档：本包 README 中英文、limits 与内部契约文档同批更新；非部署不推远端；PR 一律 merge commit。
