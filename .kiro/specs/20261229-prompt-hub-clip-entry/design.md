# 设计文档

## Overview

**Purpose**：为 `dsh-prompt-hub` 的选中文本剪藏入口补齐三项可配置能力：独立剪藏入口开关、桌面端聊天文本选区右键入口、网页端剪藏浮标四向锚点定位；三项配置在所有环境的设置卡中都可见，行为按当前运行环境分流。

**Users**：在 DSH 桌面端与网页端使用提示词库的用户；前者需要右键直接剪藏，后者需要按阅读位置调整浮标方向，二者都需要独立控制剪藏入口而不影响「提示词」按钮。

**Impact**：配置面由单布尔扩为两项布尔加一项四向枚举；剪藏入口从「网页端无条件自绘浮标」变为「桌面端宿主文本交互右键 surface / 网页端自绘浮标」两条按环境互斥的路径；设置卡从共享布尔单行卡改为本地混合字段卡。

### Goals
- 三项配置在桌面端与网页端的设置卡中一致呈现，带标签、说明、默认值与常驻「恢复默认」。
- 桌面端选中聊天文本右键出现剪藏入口，网页端选中聊天文本出现可四向定位的剪藏浮标；两端共享受限一致的建档、截断、提示与刷新行为。
- 剪藏入口总开关独立于「提示词」按钮开关，实时挂摘且不要求刷新。
- 不修改宿主 DSH、不修改共享包源码、不引入新依赖或数据迁移。

### Non-Goals
- 不改词库 JSON 存储、CRUD 路由、协议错误码与数据迁移。
- 不改「提示词」按钮、词库浮层、搜索/标签/插入/覆盖/删除确认的既有语义。
- 不新增桌面端剪藏浮标、网页端右键剪藏入口或桌面端独立配置开关。
- 不做配色、字号、间距等视觉重设计；不修改 `.kiro/settings/**` 或门禁条款。

## Boundary Commitments

### This Spec Owns
- `ConfigValues` / `Config` 三项配置键、类型、默认值与 host schema。
- 配置读取面、环境判定、设置卡字段表与混合字段渲染。
- 剪藏入口总开关对桌面右键入口与网页剪藏浮标的生命周期门控。
- 桌面端 `uiConversation.interactions` 注册、`conversation.chat.text-interaction` keyed surface 及其剪藏动作。
- 网页端剪藏浮标四向定位算法、视口回退与方向热更新。
- 本特性相关 i18n 文案、测试、limits、内部契约、包 README 与共享使用方清单同步。

### Out of Boundary
- 宿主 DSH 的文本交互实现、槽声明、`dshDesktop` preload、原生菜单或焦点管理。
- `@heavenzhen999/dsh-plugin-shared` 的组件源码、导出面与版本；只更新使用方登记文档。
- 词库业务面（条目 CRUD、存储、路由、协议、错误码）与提示词按钮/浮层行为。
- 其它插件的菜单注册；不使用宿主 `ctx.contextMenus` 的聊天文本目标（宿主无该目标）。
- 桌面端来源角色推断（宿主 surface 不提供角色，按 `role: null` 降级）。

### Allowed Dependencies
- 已安装兼容范围 DSH `0.2.2-rc.2 <0.3.0`（当前验证版本 0.2.2-rc.5）的客户端能力：`uiConversation.interactions`、`conversation.chat.text-interaction` keyed 槽、`TextInteractionTrigger` 语义、`dshDesktop` 全局标记。
- 共享包既有运行时导出：`CONVERSATION_CHAT_TEXT_INTERACTION_SLOT`、`SettingsFieldRow`、`booleanOnlyFieldRowLabels`、`SettingsFieldRowLabels`（仅类型）、`ConfigFieldSpec`、`registerBundleConfigPage`、`SettingsScopeFace`。
- 本包既有模块：`createPromptHubApi`、`createClipCapture` / `buildClipCapture`、`createClipAction` / `mountClipAction`、`PromptHubSlotContext`、`createClipNoticeRenderer`、`attachGatedSlot` 与 `optionalService`。
- 依赖方向：`src/client/components/**` 只依赖 `src/client/behaviors/**` 与 `src/shared/**`；`src/client/**` 不引用 `src/host/**`（含 `host/behaviors/config.ts`）；组件不直接读取 `ctx`、`window` 或 `globalThis`。

### Revalidation Triggers
- 宿主 `uiConversation.interactions.register` 的入参/回调形状、触发值集合或 `conversation.chat.text-interaction` 槽名/keyed 约定变化。
- 宿主 `dshDesktop` 标记消失、改名或网页端开始注入；宿主对 `contextmenu` 的 `readText()` 语义或跨来源选区判定变化。
- 共享 `CONVERSATION_CHAT_TEXT_INTERACTION_SLOT`、`SettingsFieldRow` / `ConfigFieldSpec` 契约或使用方登记规则变化。
- 本包配置键、默认值、枚举取值或剪藏建档/提示语义变化。
- 宿主 `TextInteractionSurface` 增加或改变关闭、焦点、坐标能力。

## Architecture

### Existing Architecture Analysis

`dsh-prompt-hub` 采用六面布局中的 `client` / `host` / `shared` 三面：`src/shared/config.ts` 与 `src/shared/types/config.ts` 声明值面与类型，`src/host/behaviors/config.ts` 声明 host schema，`src/client/index.ts` 是客户端组合根，`src/client/components/settings/` 承接按包配置卡，`src/client/components/panels/` 承接按钮、浮层、表单与剪藏。

- 现有配置只有 `promptButtonEnabled`；`attachGatedSlot` 以「订阅 scope → 布尔值变化 → 挂/摘」的模式门控按钮与浮层两个槽。
- 现有剪藏在 `clip-action.ts` 中以自绘 fixed 浮标 + `selectionchange` 监听实现，`clip-action-capture.ts` 负责建档与提示；`client/index.ts` 无条件调用 `registerClipAction`，未接入配置 scope。
- 设置卡当前使用 `createBooleanOnlySettingsCard`，而共享 `SettingsFieldRow` 与 `ConfigFieldSpec` 已支持 `select` 与混合字段行。
- 宿主客户端已提供文本交互注册面与 keyed surface 槽，桌面端以 `'dshDesktop' in globalThis` 标记；宿主不负责焦点与自动 `preventDefault`，需要插件按需处理。

需要保持的既有边界：`src/client/**` 不引用 host schema；`src/client/components/**` 不读 `ctx`/`window`；槽名来自共享常量；`clip-action-capture` 的建档/截断/提示行为不变。

### Architecture Pattern & Boundary Map

**Architecture Integration**：
- 选定模式：**按环境分流的组合根 + 单职责模块**（混合方案 C）。组合根只负责环境判定、配置订阅与生命周期挂摘；桌面宿主交互、网页定位与设置卡各自独立文件。
- 领域/功能边界：配置面（shared/host）→ 读取面（switches）→ 组合根门控 → 剪藏入口（desktop `clip-interaction` + surface / web `clip-action` + position）→ 共享建档（`clip-action-capture` / `PromptHubApi`）。
- 保留的既有模式：`attachGatedSlot` 的 scope 订阅挂摘、注册助手只做注册不产生顶层副作用、宿主表面的窄结构类型自持、i18n 字典集中与组件只吃 props。
- 新组件理由：桌面文本交互与网页自绘浮标是两种不同的宿主生命周期与错误面，拆到 `clip-interaction.ts` 与 `prompt-hub-clip-action.tsx` 可独立测试且避免 `client/index.ts` 膨胀；`environment.ts` 隔离全局判定便于 flaky 测试与门禁合规。
- Steering 符合度：沿用项目既有目录、类型声明、共享组件与门禁口径；不改共享源码、不引入新运行期依赖。

```mermaid
graph TB
  Apply[Client apply] --> ConfigReader[Config reader]
  Apply --> SettingsCard[Settings card]
  Apply --> EnvProbe[Environment probe]
  EnvProbe -->|desktop| ClipInteraction[Desktop clip interaction]
  EnvProbe -->|web| WebClip[Web clip entry]
  ClipInteraction --> HostInteractions[Host text interactions]
  ClipInteraction --> HostSlot[Host keyed surface slot]
  HostSlot --> ClipSurface[Clip action surface]
  ClipSurface --> ClipCapture[Clip capture engine]
  WebClip --> ClipPosition[Clip position function]
  WebClip --> ClipCapture
  ClipCapture --> PromptApi[Prompt API]
  ClipCapture --> ClipToast[Clip toast]
  ConfigReader --> Apply
  ConfigReader --> SettingsCard
```

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
| --- | --- | --- | --- |
| 前端 / UI | React 18 + TypeScript ~5.7 | 设置卡字段行、桌面剪藏 surface、网页浮标 | 沿用仓库既有 React 与共享组件，不新增库 |
| 客户端运行时 | Cordis `ctx.effect` / `ctx.slots` / `ctx.configForms` 与本包 `SettingsScopeFace` | 生命周期挂摘、槽注册、配置订阅 | 复用现有 `attachGatedSlot` / `optionalService` |
| 宿主契约 | DSH 0.2.2-rc.5 客户端文本交互与 keyed 槽 | 桌面端右键入口与 surface 承载 | 以本包窄结构类型声明，仅 `import type` 若需要；不新增 devDependency |
| 数据 / 存储 | 无变化（宿主 settings 命名空间 + 词库 JSON） | 三项配置持久化沿用宿主；剪藏条目走既有路由 | 无迁移、无新格式 |
| 消息 / 事件 | 无新增 | — | 仅复用既有剪藏提示与 scope 订阅 |

## File Structure Plan

### Directory Structure

```text
packages/dsh-prompt-hub/src/
├── shared/
│   ├── config.ts                         # 三项默认值导出
│   ├── clip-anchor.ts                    # 新增：方向常量与守卫
│   └── types/
│       ├── config.ts                     # ConfigValues / Config 扩为三项
│       └── clip-anchor.ts                # 新增：方向联合类型
├── host/behaviors/
│   └── config.ts                         # schema 增两项（枚举默认引 CONFIG_DEFAULTS）
├── client/
│   ├── index.ts                          # 组合根：三项读取、环境分流、剪藏门控
│   ├── i18n/index.ts                     # 新增配置项文案键与中英文
│   ├── behaviors/
│   │   └── environment.ts                # 新增：isDesktopRuntime 判定
│   └── components/
│       ├── settings/
│       │   ├── switches.ts               # 既有配置读取面迁移为三项 + 非法值回落
│       │   ├── fields.ts                 # 三字段规格（两布尔 + 一 select）
│       │   └── settings-card.tsx         # 改用共享 SettingsFieldRow 的混合字段卡
│       └── panels/
│           ├── register.ts               # 槽注册窄接口扩展 keyed text-interaction 重载
│           ├── clip-action.ts            # positionOf 四向 + getDirection + 方向读取
│           ├── clip-action-capture.ts    # ClipTextSelection 收窄建档入参
│           ├── clip-interaction.ts       # 新增：桌面宿主文本交互注册与 host 类型
│           ├── prompt-hub-clip-action.tsx    # 新增：桌面剪藏 surface 组件
│           └── prompt-hub-clip-action.module.css # 新增：surface 操作项样式
```

### Modified Files

- `packages/dsh-prompt-hub/src/shared/types/config.ts` — `ConfigValues` / `Config` 三项扩展，引用方向联合。
- `packages/dsh-prompt-hub/src/shared/types/clip-anchor.ts` — 新增 `ClipAnchorDirection` 联合同一出处。
- `packages/dsh-prompt-hub/src/shared/config.ts` — `CONFIG_DEFAULTS` 三项默认值。
- `packages/dsh-prompt-hub/src/shared/clip-anchor.ts` — 新增 `CLIP_ANCHOR_DIRECTIONS` 常量与 `isClipAnchorDirection` 守卫；常量/类型拆分为独立文件以满足共享配置面门禁。
- `packages/dsh-prompt-hub/src/host/behaviors/config.ts` — 新增 `clipButtonEnabled` 布尔与 `clipAnchorDirection` 四向枚举 schema（叶子 volatile、默认引 `CONFIG_DEFAULTS`）。
- `packages/dsh-prompt-hub/src/client/components/settings/switches.ts` — 在既有路径提供 `readPromptHubConfig(scope)`，读取三项并校验枚举、失败回落默认；旧 `readButtonSwitches` 暂保留委托，至组合根任务移除。
- `packages/dsh-prompt-hub/src/client/components/settings/fields.ts` — 字段表扩为三项（含 select 选项与文案键）。
- `packages/dsh-prompt-hub/src/client/components/settings/settings-card.tsx` — 改为本地卡体遍历字段调用共享 `SettingsFieldRow` + `booleanOnlyFieldRowLabels`，按字段形态转换 `actions.edit`。
- `packages/dsh-prompt-hub/src/client/i18n/index.ts` — 新增剪藏开关、锚点方向及四个方向选项的 zh/en 文案键。
- `packages/dsh-prompt-hub/src/client/components/panels/register.ts` — `PromptHubSlotRegistry` 增加 `conversation.chat.text-interaction` keyed 槽注册重载与相关类型。
- `packages/dsh-prompt-hub/src/client/components/panels/clip-action.ts` — `ClipActionShares.getDirection`、`positionOf` 四向/回退/夹取；删除不再使用的 `registerClipAction` 生命周期包装并由组合根接管。
- `packages/dsh-prompt-hub/src/client/components/panels/clip-action-capture.ts` — 抽出 `ClipTextSelection`（`text` + `role`）供网页浮标与桌面 surface 共用建档入口；`ClipSelectionState` 扩展该类型。
- `packages/dsh-prompt-hub/src/client/index.ts` — 读取三项配置；按环境用门控 effect 挂载桌面交互或网页剪藏，并处理方向变化重算、提示渲染器与销毁。
- `packages/dsh-prompt-hub/src/client/behaviors/environment.ts` — 新增环境判定模块，只导出纯函数。
- `packages/dsh-prompt-hub/src/client/components/panels/clip-interaction.ts` — 新增桌面注册模块与 host 窄类型。
- `packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-clip-action.tsx` — 新增桌面 surface 组件（仅吃 props 与注入的 `onClip`）。
- `packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-clip-action.module.css` — 新增 surface 操作项样式。
- `packages/dsh-prompt-hub/README.md`、`README.en.md`、`docs/limits/prompt-hub.md`、`docs/projects/internal-contracts/prompt-hub.md` — 配置表、功能描述、宿主文本交互依赖面、旧「剪藏无开关/单字段」表述同步。
- `packages/dsh-plugin-shared/README.md`、`README.en.md`、`docs/projects/internal-contracts/plugin-shared.md` — 同步新增使用方（`CONVERSATION_CHAT_TEXT_INTERACTION_SLOT`、`SettingsFieldRow`、`booleanOnlyFieldRowLabels`）与移除 Prompt Hub 对 `createBooleanOnlySettingsCard` 的消费登记；不改共享源码。
- 测试文件（见 Testing Strategy）：`tests/host/behaviors/config.spec.ts`、`tests/client/components/settings/{fields,settings-card}.spec.ts(x)`、`tests/client/components/panels/clip-action*.spec.ts(x)`、`tests/index.spec.ts`、`tests/client/behaviors/smoke.spec.ts`、`tests/client/components/settings/register-render.spec.ts`、`tests/client/i18n/locales.spec.ts`；新增 `tests/client/behaviors/environment.spec.ts`、`tests/client/components/settings/switches.spec.ts`、`tests/client/components/panels/clip-interaction.spec.ts`、`tests/client/components/panels/prompt-hub-clip-action.spec.tsx`。

## System Flows

```mermaid
sequenceDiagram
  participant User
  participant Host as DSH chat text interaction
  participant Reg as clip-interaction
  participant Surface as PromptHubClipAction
  participant Capture as createClipCapture
  User->>Host: right click selected chat text
  Host->>Reg: onInteraction contextmenu
  Reg->>Reg: check trigger and readText
  Reg->>Host: preventDefault and open
  Host->>Surface: render keyed surface
  User->>Surface: click save as prompt
  Surface->>Capture: save text with role null
  Capture-->>Surface: ok boolean
  Surface->>Host: clearSelection and dismiss on ok
```

- 仅桌面端在 `onInteraction` 中打开入口；`trigger === 'selection'`、`readText()` 为 `null`（无选区、选区在聊天文本根外或跨来源）时直接返回，不阻止默认、不打开 surface。
- 打开前调用 `request.preventDefault()`，避免桌面端浏览器原生右键菜单与入口竞争；右键入口的关闭由宿主统一处理（Esc、外部 pointerdown、blur、滚动/尺寸重排），surface 自身不重复注册 document 级关闭监听。
- 保存成功才清理选区并收起 surface；保存失败保留 surface 与选区，由既有剪藏提示（`ClipActionToast`）呈现可读错误，允许重试。
- 网页端路径不经过 `clip-interaction`：选中文本由 `clip-action` 自绘浮标显示，`positionOf` 按配置方向计算，配置变化时已挂载浮标执行 `recompute()`。

## Requirements Traceability

| 需求 | 概要 | 组件 | 接口 | 流程 |
| --- | --- | --- | --- | --- |
| 1.1 | 三项配置与默认值 | PromptHubConfig | `ConfigValues` / `CONFIG_DEFAULTS` / host schema | 配置读取 |
| 1.2 | 标签、说明、常驻恢复默认、无已覆盖标记 | SettingsCard | `FIELDS` + `SettingsFieldRow` | 设置卡渲染 |
| 1.3 | 恢复默认单字段 | SettingsCard | `SettingsFieldRow.onReset` → `actions.reset` | 设置卡交互 |
| 1.4 | 保存后立即生效 | CompositionRoot / ConfigReader | `scope.subscribe` + `readPromptHubConfig` | 门控同步 |
| 1.5 | 默认值单一来源 | PromptHubConfig | `CONFIG_DEFAULTS` 引用 | 配置读取 |
| 2.1 | 开关开启时按环境提供入口 | CompositionRoot / ClipEntries | 门控 effect + 环境分流 | 门控同步 |
| 2.2 | 关闭立即移除入口 | CompositionRoot | `attachGatedSlot` 卸载 | 门控同步 |
| 2.3 | 重新打开立即恢复 | CompositionRoot | `attachGatedSlot` 挂载 | 门控同步 |
| 2.4 | 剪藏与提示词开关独立 | ConfigReader / CompositionRoot | 两独立 `enabledOf` | 门控同步 |
| 2.5 | 关闭期间不显示、不建空条目 | CompositionRoot / WebClipEntry / DesktopClipInteraction | 门控 + 选区判定 | 门控同步 |
| 3.1 | 桌面选中文本右键显示入口 | DesktopClipInteraction / PromptHubClipAction | `interactions.register` + keyed slot | 桌面剪藏时序 |
| 3.2 | 点击后按既有流程建档 | PromptHubClipAction / ClipCapture | `onClip` → `capture.save` | 桌面剪藏时序 |
| 3.3 | 成功后清选区并收起 | PromptHubClipAction | 宿主 `clearSelection` / `dismiss` | 桌面剪藏时序 |
| 3.4 | 角色不可判定只记采集时间 | ClipCapture | `ClipTextSelection.role = null` | 桌面剪藏时序 |
| 3.5 | 无选区/区域外/跨来源不显示 | DesktopClipInteraction | `trigger` / `readText()` 守卫 | 桌面剪藏时序 |
| 3.6 | Esc/外部关闭不创建条目 | 宿主文本交互 + PromptHubClipAction | 宿主关闭语义 + 点击守卫 | 桌面剪藏时序 |
| 3.7 | 桌面不显示浮标且锚点方向无效 | CompositionRoot / ConfigReader | `isDesktopRuntime` 分流 | 门控同步 |
| 3.8 | 宿主能力缺失 fail-open | DesktopClipInteraction | 可选服务判空 + noop disposer | 错误处理 |
| 4.1 | 网页选中文本显示浮标并可保存 | WebClipEntry | `createClipAction` / `mountClipAction` | 网页剪藏 |
| 4.2 | 四向锚点定位 | ClipPosition | `positionOf(rect, direction, ...)` | 网页剪藏 |
| 4.3 | 视口不足自动改放并完整可见 | ClipPosition | 对侧回退 + 夹取 | 网页剪藏 |
| 4.4 | 保存方向后新浮标生效 | WebClipEntry / CompositionRoot | `getDirection` + `scope.subscribe` + `recompute` | 门控同步 |
| 4.5 | 非法方向回落下方 | ConfigReader | `isClipAnchorDirection` 校验 | 配置读取 |
| 4.6 | 网页不提供右键入口 | CompositionRoot | 仅桌面注册交互 | 门控同步 |
| 4.7 | 输入区域/无选中不显示不创建 | WebClipEntry | 既有排除选择器与选区校验 | 网页剪藏 |
| 5.1 | 三项配置两端设置卡都显示可编辑 | SettingsCard / FIELDS | 三项字段规格 | 设置卡渲染 |
| 5.2 | 桌面只让两个开关生效，方向值保留 | ConfigReader / CompositionRoot | 环境判定 + 方向仅网页读取 | 门控同步 |
| 5.3 | 网页三项都生效 | ConfigReader / CompositionRoot / WebClipEntry | 三项读取 + 方向读取 | 网页剪藏 |
| 5.4 | 不为桌面右键另设开关 | FIELDS / ConfigValues | 固定三项字段 | 配置读取 |
| 6.1 | 提示词按钮与浮层行为不回归 | 既有 `registerPromptHubSlots` / CompositionRoot | 未改槽与门控语义 | 回归测试 |
| 6.2 | 存储与既有剪藏行为不回归 | ClipCapture / PromptHubApi | `createClipCapture` 既有契约 | 回归测试 |
| 6.3 | 中英文案随语言切换 | I18nDictionary | `KEY` / `zh` / `en` 新增键 | 设置卡与表面渲染 |
| 6.4 | 文档与共享登记同步 | DocsAndSharedUsage | README / limits / 内部契约 / 共享使用方表 | 门禁检查 |

## Components and Interfaces

| 组件 | 领域/分层 | 意图 | 覆盖需求 | 关键依赖 | 契约 |
| --- | --- | --- | --- | --- | --- |
| PromptHubConfig | shared/host 配置面 | 三项配置的唯一类型、默认值与 schema | 1.1, 1.5, 5.4 | 无 | State |
| ConfigReader | client 行为面 | 从设置快照读取三项并校验回落 | 1.4, 2.4, 5.2, 5.3 | SettingsScopeFace（P0） | Service |
| SettingsCard | client UI | 渲染三项字段与复位动作 | 1.2, 1.3, 5.1 | SettingsFieldRow / FIELDS（P0） | State |
| EnvironmentProbe | client 行为面 | 判定桌面端与网页端 | 3.7, 5.2, 5.3 | 宿主 `dshDesktop` 标记（P0） | Service |
| DesktopClipInteraction | client 集成面 | 注册桌面文本交互与 keyed surface | 2.1, 2.5, 3.1, 3.5, 3.8 | uiConversation（P0）、slots（P0） | Service |
| PromptHubClipAction | client UI | 桌面右键 surface 的点击建档与收尾 | 3.1–3.4, 3.6 | 宿主 surface props（P0）、onClip（P0） | State |
| WebClipEntry | client 行为面 | 网页剪藏挂载、方向读取与重算 | 2.1–2.3, 2.5, 4.1, 4.4, 4.7 | createClipAction / positionOf（P0） | Service |
| ClipPosition | client 纯函数 | 四向定位与视口回退 | 4.2, 4.3 | ClipSelectionRect / ClipBadgeSize（P0） | Service |
| ClipCapture | client 行为面 | 共享建档、截断、提示与刷新 | 3.2, 3.4, 6.2 | PromptHubApi（P0）、notify（P0） | Service |
| ClientCompositionRoot | client 入口 | 环境分流、配置门控与生命周期挂摘 | 1.4, 2.1–2.5, 3.7, 4.4, 4.6, 5.2, 6.1 | ConfigReader / EnvironmentProbe / 两入口（P0） | State |

### 配置与设置面

#### PromptHubConfig

| 字段 | 细节 |
| --- | --- |
| Intent | 定义三项配置的类型、默认值与 host schema，作为设置卡与行为判定的单一事实源 |
| Requirements | 1.1, 1.5, 5.4 |
| 契约 | State |

**Responsibilities & Constraints**
- `src/shared/types/clip-anchor.ts` 定义 `ClipAnchorDirection = 'up' | 'down' | 'left' | 'right'`；`src/shared/types/config.ts` 定义：
  ```typescript
  export interface ConfigValues {
    promptButtonEnabled: boolean
    clipButtonEnabled: boolean
    clipAnchorDirection: ClipAnchorDirection
  }
  export interface Config {
    promptButtonEnabled: Volatile<boolean>
    clipButtonEnabled: Volatile<boolean>
    clipAnchorDirection: Volatile<ClipAnchorDirection>
  }
  ```
- `src/shared/clip-anchor.ts` 定义 `CLIP_ANCHOR_DIRECTIONS = ['up', 'down', 'left', 'right'] as const` 与 `isClipAnchorDirection(value: unknown): value is ClipAnchorDirection`；`src/shared/config.ts` 定义 `CONFIG_DEFAULTS = { promptButtonEnabled: true, clipButtonEnabled: true, clipAnchorDirection: 'down' } satisfies ConfigValues`。
- host schema 在 `src/host/behaviors/config.ts` 中以 `z.boolean().default(CONFIG_DEFAULTS.clipButtonEnabled).volatile()` 与 `z.union([z.const('up'), z.const('down'), z.const('left'), z.const('right')]).default(CONFIG_DEFAULTS.clipAnchorDirection).volatile()` 声明；不得向 client 泄漏 host 文件。

**Dependencies**：无外部依赖。默认值与枚举类型由本组件拥有。

#### ConfigReader

| 字段 | 细节 |
| --- | --- |
| Intent | 读取设置快照并投影为完整三项配置，承担默认值回落与枚举校验 |
| Requirements | 1.4, 2.4, 4.5, 5.2, 5.3 |
| 契约 | Service |

```typescript
export function readPromptHubConfig(scope: SettingsSnapshotRead | undefined): ConfigValues
```

- 前置条件：scope 可为 `undefined`、快照可抛错、值可为任意未知形态。
- 后置条件：恒返回三项完整值；`status !== 'ready'`、读取抛错或值缺失时按 `CONFIG_DEFAULTS` 回落；`clipAnchorDirection` 非四向之一时回落 `'down'`。
- 不变量：读取不修改 scope，不触发写入，不依赖当前环境；桌面端也读取方向值只是为了保留配置与统一契约，不把它传给行为。
- 实现注意：替换 `readButtonSwitches` 的调用方；如保留旧函数需保证不产生双份读取逻辑，测试以本函数为准。

#### SettingsCard 与 FIELDS

| 字段 | 细节 |
| --- | --- |
| Intent | 三项配置在设置卡中的字段声明与渲染，复用共享行组件的标签/说明/复位能力 |
| Requirements | 1.2, 1.3, 5.1, 6.3 |
| 契约 | State |

- `FIELDS` 顺序固定为：`promptButtonEnabled`（boolean）、`clipButtonEnabled`（boolean）、`clipAnchorDirection`（select，选项四向、默认 `'down'`）；每项包含 `field`、`labelKey`、`hintKey`、`defaultValue`。
- `settings-card.tsx` 不再使用 `createBooleanOnlySettingsCard`；改为遍历字段表调用共享 `SettingsFieldRow`，文案标签使用 `booleanOnlyFieldRowLabels(t(KEY.settingsResetDefault), t(KEY.settingsInvalidValue))`。
- `onEdit` 转换：boolean 字段把 `next === 'true'` 传给 `actions.edit(field, boolean)`；select 字段把字符串值传给 `actions.edit(field, string)`；`onReset` 调 `actions.reset(field)`。禁用态由共享卡的 `state.writable` / `state.saving` 决定。
- 新增 i18n 键集中放在 `settingsClipButtonRow`、`settingsClipButtonHint`、`settingsClipAnchorRow`、`settingsClipAnchorHint`、`settingsClipAnchorUp/Down/Left/Right`（`zh` / `en` 齐备，复用既有 `KEY` 前缀集合）；不渲染「已覆盖」标记。

#### EnvironmentProbe

| 字段 | 细节 |
| --- | --- |
| Intent | 以宿主 preload 标记判定当前客户端是桌面端还是网页端 |
| Requirements | 3.7, 5.2, 5.3 |
| 契约 | Service |

```typescript
export function isDesktopRuntime(host: object = globalThis): boolean
```

- 前置条件：host 为可做属性存在性检查的对象（默认 `globalThis`）。
- 后置条件：`'dshDesktop' in host` 为真返回 `true`，否则 `false`；不读写 host 内属性，不抛出。
- 不变量：环境判定只由组合根与注册模块调用；`.tsx` 组件不得调用或读取全局；测试可注入伪造 host 或设置/清理 `globalThis.dshDesktop`。

### 剪藏入口

#### DesktopClipInteraction

| 字段 | 细节 |
| --- | --- |
| Intent | 在桌面端向宿主注册文本交互消费者与 keyed surface，按开关挂摘 |
| Requirements | 2.1, 2.5, 3.1, 3.5, 3.8 |
| 契约 | Service |

```typescript
export interface HostTextInteractionRequest {
  readonly trigger: 'selection' | 'contextmenu'
  readText(): string | null
  preventDefault(): void
  open(): void
}
export interface HostTextInteractionDefinition {
  readonly id: string
  onInteraction(request: HostTextInteractionRequest): void
}
export interface HostUiConversation {
  readonly interactions?: {
    register(definition: HostTextInteractionDefinition): () => void
  }
}
export interface DesktopClipInteractionShares {
  readonly t: (key: string) => string
  readonly saveClipText: (text: string) => Promise<boolean>
}
export function mountDesktopClipInteraction(
  context: { slots: PromptHubSlotRegistry; uiConversation: HostUiConversation | undefined },
  shares: DesktopClipInteractionShares,
): () => void
```

- 固定 id/key：`CLIP_INTERACTION_ID = 'prompt-hub-clip'`；交互定义 id 与 `conversation.chat.text-interaction` 槽注册的 key 必须相同。
- `onInteraction` 规则：仅 `trigger === 'contextmenu'` 且 `readText() !== null` 时调用 `request.preventDefault()` 后调用 `request.open()`；其它触发/空选区/跨来源直接返回。
- 注册顺序：先注册交互定义，再通过 `slots.inject(CONVERSATION_CHAT_TEXT_INTERACTION_SLOT, () => slots.register(meta, component))` 注册 keyed surface；disposer 逆序注销，幂等。
- fail-open：`uiConversation?.interactions?.register` 不是函数时返回 noop disposer，不注册槽、不抛错；发现组件不读取 `uiConversation`。
- 依赖：入向 `ctx.uiConversation` 可选服务（P0）、`ctx.slots`（P0）；出向 `PromptHubClipAction`（P1）、`saveClipText`（P0）。外部依赖为本机已安装宿主；不新增包依赖。

#### PromptHubClipAction

| 字段 | 细节 |
| --- | --- |
| Intent | 桌面右键 surface 中的剪藏操作项：展示「存为提示词」，点击执行剪藏并处理收尾 |
| Requirements | 3.1, 3.2, 3.3, 3.4, 3.6 |
| 契约 | State |

```typescript
export interface PromptHubClipSurfaceHostProps {
  readonly trigger: 'selection' | 'contextmenu'
  readonly readText: () => string | null
  readonly dismiss: () => void
  readonly clearSelection: () => void
  readonly t?: (key: string) => string
}
export interface PromptHubClipActionProps extends PromptHubClipSurfaceHostProps {
  readonly onClip: (text: string) => Promise<boolean>
  readonly t: (key: string) => string
}
```

- 渲染一个 `type="button"` 操作项，文案取 `KEY.clipSave`（复用既有「存为提示词」/ "Save as prompt"），`data-testid` 固定便于端到端定位；`onPointerDown` 阻止默认以保住选区。
- 点击流程：读取 `readText()`；为 `null`/空白时调用 `dismiss()` 返回；置本地 busy 状态后调用 `onClip(text)`；仅当结果为 `true` 时调用 `clearSelection()` 与 `dismiss()`；失败保持 surface 打开并复位 busy；组件不直接调用 Panic/捕获异常，Promise 拒绝按失败处理并复位 busy。
- 不订阅选区、不自行定位、不监听 document 级别关闭；关闭/外部点击/Esc/滚动跟随由宿主文本交互提供。
- 注释与样式：无内联视觉硬编码，使用同目录 CSS module；只展示单一条目，不做焦点陷阱。

#### WebClipEntry 与 ClipPosition

| 字段 | 细节 |
| --- | --- |
| Intent | 网页端剪藏浮标的挂载、四向定位、方向热更新与既有建档复用 |
| Requirements | 2.1, 2.3, 2.5, 4.1, 4.2, 4.3, 4.4, 4.7 |
| 契约 | Service |

```typescript
export interface ClipViewportSize { readonly width: number; readonly height: number }
export interface ClipBadgeSize { readonly width: number; readonly height: number }
export function positionOf(
  rect: ClipSelectionRect,
  direction: ClipAnchorDirection = 'down',
  viewport?: ClipViewportSize,
  badge?: ClipBadgeSize,
): { left: number; top: number }

export interface ClipActionShares {
  // 既有字段保持不变
  readonly getDirection?: () => ClipAnchorDirection
}
```

- 四向落点：`down` 在选区下方、水平左缘对齐；`up` 在选区上方、水平左缘对齐；`left` 在选区左侧、与选区上缘对齐；`right` 在选区右侧、与选区上缘对齐；间距沿用既有 `GAP`/`EDGE`。
- 视口回退：先按首选方向计算；完整矩形放不下时优先尝试对侧方向（`down ↔ up`、`left ↔ right`）；仍放不下则把左上坐标夹回视口可容纳范围；输出整数像素并保证浮标完整可见。
- 尺寸来源：渲染时使用元素实测宽高；测量为 0/不可用时使用本地回退宽高常量（高度沿用既有 `BADGE_HEIGHT`，宽度为本模块常量），保证 jsdom 与首帧也有确定结果。
- `createClipAction` 每次 render 读取 `shares.getDirection?.() ?? CONFIG_DEFAULTS.clipAnchorDirection`；组合根挂载网页剪藏后，`scope.subscribe` 回调调用已挂载 `action.recompute()`，方向改变后已显示浮标也按新方向重排。
- `ClipCapture` 收窄入参：新增 `ClipTextSelection { text: string; role: ClipSourceRole }`，`ClipSelectionState` 扩展它并保留 `rect`；`buildClipCapture` / `createClipCapture.save` 接受 `ClipTextSelection`，既有网页调用兼容；桌面 `saveClipText` 传 `{ text, role: null }`。桌面端创建引擎时传入 no-op 的 `clearSelection`/`dismiss`，成功收尾由 `PromptHubClipAction` 唯一调用宿主 `clearSelection()` 与 `dismiss()`，避免双重清理；网页端仍由既有 capture shares 负责。
- 选区排除、8000 字符截断、标题规则、提示与刷新逻辑不变；`registerClipAction` 的旧生命周期包装由组合根门控 effect 取代，相关测试改为验证 `mountClipAction` 与组合根门控。

### 组合根 ClientCompositionRoot

| 字段 | 细节 |
| --- | --- |
| Intent | 解析环境与配置 scope，挂摘提示词槽与剪藏入口，保持 `client/index.ts` 薄 |
| Requirements | 1.4, 2.1–2.5, 3.7, 4.4, 4.6, 5.2, 6.1 |
| 契约 | State |

- 维护 `desktop = isDesktopRuntime()`（一次判定）与 `readConfig = () => readPromptHubConfig(scope)`；`promptButtonEnabled` 的 `attachGatedSlot` 行为保持不变（只改读取函数）。
- 剪藏门控：按环境选择一条挂载路径，使用 scope 订阅在 `clipButtonEnabled` 变化时挂/摘：
  - 桌面：挂载时创建剪藏提示渲染器与 `createClipCapture`（`create` 走 `shares.api.create`，`notify` 走提示渲染器，`onSaved` 触发 `shares.refresh`，`clearSelection`/`dismiss` 传 no-op 由 surface 唯一收尾），以 `optionalService(ctx, 'uiConversation')` 取宿主服务，调用 `mountDesktopClipInteraction`；卸载时注销交互/surface 并销毁提示渲染器。
  - 网页：挂载时创建提示渲染器与 `mountClipAction({ create, notify, t, getDirection: () => readConfig().clipAnchorDirection, onSaved })`，并订阅 scope 在剩余配置变化时调用 `mount.action.recompute()`；卸载时退订、`mount.dispose()`、销毁渲染器。
- 桌面挂载不启动网页自绘监听与浮标；网页挂载不调用桌面注册，保证需求 4.6 与 3.7。
- `inject` 保持纯字符串数组，不加入 `uiConversation`；通过既有 `optionalService` 动态读取。

## Data Models

### Domain Model

无新增业务实体。配置值是一个无持久化结构的运行时投影，持久化由宿主 settings 命名空间按既有键保存；剪藏条目沿用 `PromptEntry` / `PromptSource`，桌面路径只传 `source: { capturedAt }` 且省略 `role`。

### Logical Data Model

| 字段 | 类型 | 默认值 | 设置卡形态 | 生效环境 |
| --- | --- | --- | --- | --- |
| `promptButtonEnabled` | boolean | `true` | boolean 开关 | 桌面端、网页端 |
| `clipButtonEnabled` | boolean | `true` | boolean 开关 | 桌面端、网页端 |
| `clipAnchorDirection` | `'up' \| 'down' \| 'left' \| 'right'` | `'down'` | select 下拉 | 仅网页端行为生效；桌面端保留可编辑值但不参与行为 |

**一致性与完整性**：三项字段在 `ConfigValues`、host `Config` schema、`CONFIG_DEFAULTS` 与 `FIELDS` 中键集一致；枚举取值由 `CLIP_ANCHOR_DIRECTIONS` 与空值守卫保持一致；无数据迁移（缺失键由默认值回落）。

### Data Contracts & Integration

- 不新增或修改 HTTP 路由、请求/响应 schema、存储文件格式。
- 桌面端剪藏载荷与网页端一致，均经 `createPromptHubApi().create` 写入既有词库；桌面端 `source.role` 缺省。

## Error Handling

### Error Strategy

- **配置不可读/非法**：`readPromptHubConfig` 对缺失 scope、抛错快照、非 ready 状态与非法枚举全部回落默认值，不阻塞插件装配；设置页非法草稿由共享 `parseDraft` / 宿主配置页保存流程拦截。
- **宿主服务缺失**：`uiConversation.interactions.register` 不存在或不为函数时，桌面入口注册直接返回 noop disposer；不抛错、不注册 surface，其它功能照常。
- **桌面选区不满足**：`trigger !== 'contextmenu'`、无选中文本、选区不在聊天文本源内或跨来源（`readText() === null`）时不打开入口、不创建条目；点击时选区已消失则关闭 surface。
- **剪藏保存失败**：沿用 `createClipCapture` 的错误提示（`ClipActionToast`），桌面 surface 与选区保持不关闭，允许重试；不伪造成功、不重复建档（`createClipCapture` in-flight 去重 + surface busy 守卫）。
- **设置卡只读/字段非法**：沿用共享行与宿主配置页的 disabled / invalid 呈现；复位按字段执行，不批量重置。
- **监控**：不新增日志或监控通道；沿用既有剪藏提示与宿主错误反馈，避免 `console` 输出。

## Testing Strategy

### Unit Tests
- `tests/host/behaviors/config.spec.ts`：defaults 键集含三项、默认值符合 `CONFIG_DEFAULTS`、schema 接受四向枚举并拒绝非法值、叶子 volatile。
- `tests/client/components/settings/fields.spec.ts` 与 `switches.spec.ts`：字段表三项（boolean/boolean/select）与默认值来源；`readPromptHubConfig` 的 ready/未 ready/抛错/缺值/非法枚举回落、枚举合法性守卫。
- `tests/client/behaviors/environment.spec.ts`：`dshDesktop` 存在/不存在两种判定；不改写全局。
- `tests/client/components/panels/clip-action.spec.ts(x)`：四向落点、对侧回退与视口夹取（注入 viewport/badgeSize）；`getDirection` 默认与切换后重算；既有选区排除、截断与挂载回收用例回归。
- `tests/client/components/panels/clip-interaction.spec.ts`：fake `uiConversation`/`slots` 注册 id 与 key 一致、仅 `contextmenu` 且 `readText` 非空时 `preventDefault` + `open`、`selection`/空文本/跨来源返回、缺服务 noop 不抛、disposer 幂等。
- `tests/client/components/panels/prompt-hub-clip-action.spec.tsx`：渲染文案、点击调用 `onClip`、成功后 `clearSelection` + `dismiss`、失败保持打开并复位 busy、无选中文本直接关闭、`onPointerDown` 阻止默认、英文/中文 `t` 取词。
- `tests/client/components/settings/settings-card.spec.tsx`：三行渲染（含 select 选项）、每行常驻复位、复位单字段、boolean/select 编辑值转换、只读/保存中禁用、无「已覆盖」标记。
- `tests/client/i18n/locales.spec.ts`：新增文案键 zh/en 齐备且键集一致、无硬编码、前缀在既有分区集合内。

### Integration Tests
- `tests/index.spec.ts`：在 jsdom 中显式设置/清理 `dshDesktop`，验证桌面分支只注册桌面剪藏交互、不挂自绘浮标；网页分支只挂自绘浮标、不调用桌面注册；`clipButtonEnabled` 关闭/打开实时摘挂两路入口且不影响提示词按钮；`clipAnchorDirection` 保存后在网页端重算；`uiConversation` 缺失时桌面 apply 不抛错且其余注册正常；桌面保存成功后选区与 surface 仅由 surface 收尾一次，`create` 载荷为选中文本且 `source.role` 为 `null`，标题/截断/成功提示沿用既有流程，草稿与词库浮层保持不变。
- `tests/client/components/settings/register-render.spec.ts`、`tests/client/behaviors/smoke.spec.ts`：配置 scope 夹具补齐三项键，设置卡渲染与装配备用路径继续通过。
- 现有提示词按钮、浮层、搜索/筛选、插入/覆盖、删除确认、JSON 持久化、剪藏建档与选区排除测试全部保持通过（必要时只更新夹具字段，不改断言语义）。

### Real Host Validation
- 在已安装 DSH 0.2.2-rc.5 的桌面端与网页端分别验证：设置卡三字段可见/可保存/可复位且两端都显示；桌面端选中聊天文本右键出现「存为提示词」且无浮标，点击保存成功、清选区、提示正确、无选区/跨来源/输入区内右键不出现；网页端选中文本浮标按四向配置定位并在放不下时改放，配置切换后新浮标按新方向出现，网页端右键不出现剪藏入口；`clipButtonEnabled` 关闭/打开即时生效；提示词按钮与浮层回归无变化。
- rc.2 兼容性未在本机实测，发布前如需声明 rc.2 支持另行补实测或评估；不单包抬高 `engines.dsh`。
