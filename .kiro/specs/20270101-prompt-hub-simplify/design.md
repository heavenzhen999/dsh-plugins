# 设计文档：20270101-prompt-hub-simplify

## Overview

**Purpose**：让 `dsh-prompt-hub` 的词库浮层只依赖宿主 `conversation.input.overlay` 槽内锚定与 `useAnchoredMaxHeight`，删除自建探针/观察器/portal 与「无降级面板」缺口；网页端剪藏动作按用户裁决（W2）嵌入宿主 `message-quotes` 的引用选区胶囊次级动作槽 `conversation.chat.selection-actions`，删除独立网页浮标与 `clipAnchorDirection` 四向配置，保留桌面端右键路径与双端互斥边界。

**Users**：在输入区使用提示词库、在桌面端右键剪藏、在网页端通过宿主选区引用胶囊剪藏的 DSH 用户；维护该包与共享槽名表的仓库维护者。

**Impact**：词库浮层由「探针 + `ResizeObserver` + portal + 固定定位」改为槽内 absolute 锚定 + 宿主高度上限 hook；网页端剪藏由自绘 fixed 浮标改为宿主引用胶囊内的一项列表动作；配置面由三项减为两项布尔项；共享包新增一条槽名常量；相关测试、limits、内部契约与中英文 README 同步收口。本规格显式取代已批准 `20261229-prompt-hub-clip-entry` 的网页端四向浮标与三项配置口径，并取代 `20261216-prompt-hub-overlay` 中独立固定浮层、几何无效不渲染与网页端自持选区判定等口径（两旧规格文件均不修改）。

### Goals
- 浮层只在槽内按 CSS 锚定渲染，打开即渲染，不在任何测量无效分支消失；删除探针、`ResizeObserver`、portal 与旧几何代码。
- 网页端剪藏动作注册进宿主引用胶囊的既有列表槽，复用宿主选区判定/胶囊层级/收尾能力，不保留自绘浮标、DOM 标记或选区监听。
- 配置项收口为 `promptButtonEnabled` 与 `clipButtonEnabled` 两项；旧 `clipAnchorDirection` 残留值被忽略。
- 桌面右键剪藏、词库/建档既有行为不回归；跨节点/代码块/表格选区与手势层级有真实宿主验证证据。
- 共享槽名常量与文档/测试同步，不新增 `/` 触发源、`/prompt` 命令或 `#` 入口。

### Non-Goals
- 不改宿主 DSH、`message-quotes`、`conversation.chat.selection-actions` 槽定义、引用胶囊布局/样式/手势或文本交互派发。
- 不新增独立网页剪藏浮标、四向定位算法、方向配置或网页右键剪藏入口。
- 不改词库 CRUD、存储、路由、截断/标题/提示/角色采集口径；不改「提示词」按钮与浮层内容结构。
- 不新增视觉取值、不产出 UI 设计稿（`ui_design.required=false` 理由见 `requirements.md` 与 `spec.json`）。
- 不修改旧规格 `20261229-prompt-hub-clip-entry` 与 `20261216-prompt-hub-overlay` 的产物文件；不实现代码、不提交、不推送。

## Boundary Commitments

### This Spec Owns
- `dsh-prompt-hub` 词库浮层槽条目的渲染与定位机制（`prompt-hub-overlay.tsx`、`prompt-hub-panel.tsx`、`prompt-hub-panel.module.css`）及其测试/文档。
- 网页端剪藏动作向宿主 `conversation.chat.selection-actions` 列表槽的注册与组件（`clip-selection-action.ts`、`prompt-hub-clip-action.tsx` 的 selection 变体、`register.ts` 槽类型）及失败/收尾语义。
- 剪藏建档引擎的对外接口收窄（`clip-action-capture.ts`）与客户端装配根（`client/index.ts`）的双端分流/开关门控。
- 配置面收口：两键 schema/类型/默认值/字段表/读取面/字典/设置卡与旧键忽略策略。
- `dsh-plugin-shared` 的 `CONVERSATION_CHAT_SELECTION_ACTIONS_SLOT` 常量、导出面、钉值测试与共享使用方文档。
- 现行 limits、内部契约文档、配置页契据中受影响表述与包 README（中英文）、相关测试的同步。
- 对旧规格 `20261229-prompt-hub-clip-entry` 与 `20261216-prompt-hub-overlay` 的取代关系记录（仅在本规格内）。

### Out of Boundary
- 宿主 `packages/client/ui-chat`、`ui-conversation`、`ui-input-trigger`、`ui-primitives`、`message-quotes`、`client-ui-sidechat` 的源码、槽声明、选区解析、胶囊布局/层级/样式、文本交互派发与原生菜单行为。
- 桌面端右键文本交互 id/key `prompt-hub-clip`、`conversation.chat.text-interaction` keyed surface 与 `prompt-hub-clip-action` 的 desktop 行为（除共享组件新增 `surface` 变体外保持原样）。
- `dsh-prompt-hub` 的 host 路由/存储/编排服务、删除确认弹窗、条目表单、筛选项与面板内容结构（除定位机制迁移外）。
- 其它插件包与共享库其它导出；任何版本 lockstep/发版提交。
- 新增 `/` 触发源、`/prompt` 命令、`#` 入口、`ctx.inputTriggers`/`ctx.commandUi` 注册。
- 任何视觉数值设计、设计稿与 `ui-design.md`（本规格按 UI 门判为不需要）。

### Allowed Dependencies
- 宿主客户端槽与服务：`ctx.slots`、`ctx.locale`、`ctx.configForms`（声明注入，现状不变）；可选 `ctx.get('sessions')`/`ctx.get('conversation')`（关闭回焦，现状）、可选 `ctx.get('uiConversation')`（仅桌面）。
- 宿主槽/手势契约：`conversation.input.overlay`（宿主 `.overlayAnchor` + `useAnchoredMaxHeight` 模式）、`conversation.chat.text-interaction`（桌面不改）、`conversation.chat.selection-actions`（list 槽，由 `message-quotes` 的 `QuoteSelectionAction` 声明，owner props：`readText()`、`clearSelection()`、`dismiss()`）。
- 宿主 UI 原语：`@deepseek-ai/dsh-client-ui-primitives` 既有 `Modal` 导入同源取出 `useAnchoredMaxHeight`（类型面在 client 导出；运行期若有差异按实现期验证点处理，见 §Components Implementation Notes）。
- 共享包 `@heavenzhen999/dsh-plugin-shared/client` 的槽名常量与 `SettingsFieldRow`/配置页注册包装。
- 桌面环境判定：全局 `dshDesktop` 存在性（`isDesktopRuntime()`，现状不变）。

### Revalidation Triggers
- 宿主改变 `conversation.input.overlay` 槽的落位结构（`data-composer-overlay` / `.overlayAnchor` 的定位、宽度或高度语义）、`useAnchoredMaxHeight` 的签名/默认边距或宿主同槽菜单的层叠约定。
- 宿主改变 `conversation.chat.selection-actions` 的声明者、owner props、列表顺序语义、胶囊布局/裁切，或 `message-quotes` 不再声明该槽/不再接纳选区。
- 宿主改变 `uiConversation.interactions`、`conversation.chat.text-interaction`、`dshDesktop` 判定或配置 schema 的未知键合并语义。
- 共享包槽名常量表/导出面变化，或其它规格/文档仍以旧三项配置或网页四向浮标为前提。

## Architecture

### Existing Architecture Analysis
- 词库浮层条目注册在 `conversation.input.overlay`（`register.ts:160-191`，id `prompt-hub-overlay`、order 12）；`prompt-hub-overlay.tsx:61-86` 渲染零高探针并创建 `createPanelAnchor(probeRef)`；`prompt-hub-panel.tsx:194-228` 订阅锚点、`:408-412` 无有效几何即不渲染、`:437-440` 用 `createPortal` 挂到 `body` 并写 `data-prompt-hub-surface`；`panel-anchor.ts` 用 `getBoundingClientRect` + `ResizeObserver` + window resize/scroll。
- 宿主同槽条目 `slash-menu` 在 `.overlayAnchor`（`.card` 内 `position:absolute; inset:0 0 auto; height:0`）中按 `position:absolute; bottom:calc(100% + 4px); left/right:0; z-index:100` 锚定，并用 `useAnchoredMaxHeight` 收敛高度（`MenuView.tsx/.module.css`）。
- 网页端剪藏现为 `clip-action.ts` 的 `document.body` fixed `<button>`（z-index 995）+ `selectionchange`/`scroll` 监听 + DOM 标记判定 + 四向 `positionOf` + `clipAnchorDirection`；桌面端 `clip-interaction.ts` 走 `uiConversation.interactions` + keyed 槽，receives `trigger/readText/dismiss/clearSelection`。
- 宿主 `conversation.chat.selection-actions` 是 `message-quotes` 的 `QuoteSelectionAction` 在引用胶囊（`.bar`）内渲染的 list 槽，owner props 为 `readText()/clearSelection()/dismiss()`，仅在引用 surface 挂载时存在；`sidechat.selection` 以 id `sidechat.selection`、order 100 占用。
- 配置面当前三键（含 `clipAnchorDirection`）；schemastery `z.object` 非 strict 解析会保留额外键（历史值不报错），读取面按 `CONFIG_DEFAULTS` 回落。

### Architecture Pattern & Boundary Map
选定模式：**既有槽条目就地扩展 + 宿主能力采纳**（不新建通用定位器/动作框架）。

```mermaid
graph TB
    Composer[InputBar overlay slot] --> Overlay[PromptHubOverlay]
    Overlay --> Panel[PromptHubPanel]
    Panel --> HostHook[useAnchoredMaxHeight]
    Panel --> PanelCss[CSS slot anchoring]
    Quote[message-quotes selection pill] --> SelectionSlot[selection-actions list slot]
    SelectionSlot --> SelectionClip[SelectionClipAction registration]
    SelectionClip --> ClipButton[PromptHubClipAction selection variant]
    ClipButton --> Capture[ClipCapture engine]
    Capture --> Api[prompt-hub API routes]
    Capture --> Toast[ClipActionToast]
    Desktop[uiConversation interactions] --> DesktopSurface[PromptHubClipAction contextmenu variant]
    DesktopSurface --> Capture
    Root[client index] --> Overlay
    Root --> SelectionClip
    Root --> Desktop
    Root --> Settings[Settings card two switches]
    Config[Config schema two booleans] --> Settings
    Config --> Root
```

**Architecture Integration**：
- 选定的做法：B-11 在既有浮层组件内就地改用槽内 CSS 锚定 + `useAnchoredMaxHeight`；B-12 新增一个网页注册模块复用既有动作组件与建档引擎；配置删除失效项，不新增兼容层。
- 领域/功能边界：`dsh-prompt-hub` 拥有自身浮层定位、剪藏动作呈现/开关/建档编排与配置面；宿主拥有槽结构、选区判定、引用胶囊布局与文本交互派发。
- 保留的既有模式：槽名常量只引共享包（`R-CLIENT-SLOT-CONSTANTS`）；Windows 无关的可选服务 fail-open；动作组件不读全局/ctx、不自行注册 document 关闭监听；建档成功后由 surface 调宿主收尾一次。
- 新组件理由：`clip-selection-action.ts` 分隔「网页列表槽注册」与「桌面文本交互注册」两种宿主生命周期，便于单测互斥与 fail-open；不新增独立组件替代既有 `PromptHubClipAction`，只加 `surface` 变体避免重复点击流程。
- Steering 符合度：无新依赖；无新视觉取值；保持既有宿主槽/API 契约；不牵动其它包运行期。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
| --- | --- | --- | --- |
| 前端 / UI | React 19 + TypeScript ~5.7（既有） | 浮层槽条目、剪藏动作按钮（桌面/网页两变体）、设置卡字段 | 沿用现有依赖与 CSS module |
| 宿主 UI 原语 | `@deepseek-ai/dsh-client-ui-primitives` ^0.4.0-rc.1（既有 devDependency） | `useAnchoredMaxHeight`（沿用 `Modal` 导入路径） | 不新增包 |
| 共享包 | `@heavenzhen999/dsh-plugin-shared`（workspace） | 槽名常量 `CONVERSATION_CHAT_SELECTION_ACTIONS_SLOT`、字段行与配置页注册 | 仅加一条常量与导出/测试/文档 |
| 数据 / 存储 | 既有 prompt-hub HTTP 路由 + JSON 文件（不变） | 剪藏建档载荷与刷新 | 不改协议/schema |
| 运行时 / 环境 | DSH 0.4.0-rc.2 客户端槽与可选服务、`dshDesktop` 标记 | `conversation.input.overlay`、`conversation.chat.selection-actions`、桌面 `uiConversation.interactions` | 宿主可选面缺失时 fail-open |

## File Structure Plan

### Directory Structure
```text
packages/dsh-prompt-hub/
├── src/
│   ├── host/behaviors/config.ts                     # 配置 schema 收口为两布尔
│   ├── shared/
│   │   ├── config.ts                                # CONFIG_DEFAULTS 两键
│   │   ├── types/config.ts                          # ConfigValues/Config 两键
│   │   ├── types/index.ts                           # 去掉 clip-anchor 类型出口
│   │   └── clip-anchor.ts, types/clip-anchor.ts     # 删除
│   └── client/
│       ├── index.ts                                 # 双端剪藏分流、两键读取、提示渲染器
│       ├── i18n/index.ts                            # 删除锚点键，更新两条说明
│       ├── behaviors/
│       │   ├── panel-anchor.ts                      # 删除
│       │   └── ...                                  # api/panel-state/shares/environment 不变
│       ├── components/panels/
│       │   ├── prompt-hub-overlay.tsx               # 去探针/锚点，直接渲染面板
│       │   ├── prompt-hub-overlay.module.css        # 删除（仅探针样式）
│       │   ├── prompt-hub-panel.tsx                 # 槽内锚定 + hook + 去 portal/几何
│       │   ├── prompt-hub-panel.module.css          # absolute 锚定样式
│       │   ├── register.ts                          # 增加 selection-actions 槽注册窄类型
│       │   ├── clip-action.ts                       # 删除（自绘浮标/四向定位/选区监听）
│       │   ├── clip-action-capture.ts               # 收窄建档引擎，移入 ClipTextSelection
│       │   ├── clip-selection-action.ts             # 新增：网页 selection-actions 槽注册
│       │   ├── clip-interaction.ts                  # 桌面注册不变
│       │   ├── prompt-hub-clip-action.tsx           # 增加 surface 变体
│       │   ├── prompt-hub-clip-action.module.css    # 增加胶囊内动作样式类
│       │   ├── clip-action-toast.tsx                # 不变（保留 testid/role）
│       │   └── ...                                  # launcher/entry-form/delete-confirm/filter 不变
│       └── components/settings/
│           ├── fields.ts                            # FIELDS 两项
│           └── switches.ts                          # 只读两布尔
└── tests/                                           # 见下 Modified Files（删除/改写/新增）
packages/dsh-plugin-shared/
├── src/client/contracts/slot-names.ts               # 新增常量，头部计数 13
├── src/client/index.ts                              # 导出新常量，注释计数 13
├── tests/client/contracts/{slot-names,client-entry}.spec.ts  # 钉值/导出清单
└── README.md, README.en.md                          # 槽名数量与使用方
docs/
├── limits/prompt-hub.md
├── projects/internal-contracts/prompt-hub.md
├── projects/internal-contracts/plugin-shared.md
└── projects/配置页整包配置槽契约.md
```

### Modified Files
- 新建：
  - `packages/dsh-prompt-hub/src/client/components/panels/clip-selection-action.ts` — 网页端向 `conversation.chat.selection-actions` 注册 id `prompt-hub-clip`、order 200 的动作，闭包注入 `saveClipText` 与文案兜底，返回幂等 disposer；槽不可用时不注册不抛错。
  - `packages/dsh-prompt-hub/tests/client/components/panels/clip-selection-action.spec.ts` — 注册槽名（共享常量）、id/order、props 透传、fail-open、disposer 幂等。
- 修改（提示词包源码）：
  - `src/client/components/panels/prompt-hub-overlay.tsx` — 删除探针 `div`、`useRef`、`createPanelAnchor` 与 `anchor` 传递，直接渲染 `PromptHubPanel`。
  - `src/client/components/panels/prompt-hub-panel.tsx` — 去 `createPortal`、`PanelAnchorApi/Rect`、`panelPlacement`、`viewport`/`rect` 状态、`data-panel-placement`、`data-prompt-hub-surface`；根节点 `ref={panelRef}`；接收浮层传来的 `heightSignal`，以 `recomputeSignal = snapshot.open ? (heightSignal ?? true) : false` 调 `useAnchoredMaxHeight(panelRef, PANEL_MAX_HEIGHT, recomputeSignal)` 写入根 `style={{ maxHeight }}`；打开焦点改由 `snapshot.open` 驱动；保留全部内容与键盘/关闭逻辑。
  - `src/client/components/panels/prompt-hub-panel.module.css` — `.panel` 由 `position:fixed; z-index:990` 改为槽内锚定：`position:absolute; bottom:calc(100% + 8px); left:0; right:0; z-index:90`（低于宿主同槽菜单的 100），其余视觉 token 不变。
  - `src/client/components/panels/register.ts` — 新增 `PromptHubSelectionActionSlotMeta`/组件类型与 `PromptHubSlotRegistry.register` 重载（list 槽：`name` 取新共享常量、`id`、`order`、`locale`；seat 为 `readText/clearSelection/dismiss` + 可选 `t`）；浮层注入面去 `anchor`。
  - `src/client/components/panels/clip-action-capture.ts` — 删除 `mountClipAction`/`ClipActionMountShares`/`ClipActionMount`/`ClipActionHandle`/`ClipActionShares` 依赖；`ClipSourceRole`/`ClipTextSelection` 移入本模块并导出；`ClipCaptureShares` 去掉 `dismiss`/`clearSelection`（保留 `create/notify/t/now?/onSaved?`）；建档/截断/标题/来源口径不变。
  - `src/client/components/panels/prompt-hub-clip-action.tsx` — 增加 `surface?: 'contextmenu' | 'selection'`（默认 `contextmenu`）；selection 变体沿用同一点击/失败/收尾流程；testid 改为 `prompt-hub-selection-clip-action`。
  - `src/client/components/panels/prompt-hub-clip-action.module.css` — 新增 `.pillAction`（沿用宿主胶囊次级动作 token 约定，不新增视觉取值）；`.action` 保留桌面用法。
  - `src/client/index.ts` — 删除自绘浮标导入/属性与 scope 订阅 recompute；两端共用 `createClipCapture({ create, notify, t, onSaved: refreshLibrary })` 与 `saveClipText`；桌面仍 `mountDesktopClipInteraction`，网页改调 `mountSelectionClipAction`；提示渲染器挂普通 `div`（不再写表面属性）；配置读取仅两布尔。
  - `src/client/components/settings/fields.ts` — 删 `CLIP_ANCHOR_FIELD`、方向选项与相关导入，`FIELDS` 仅两项布尔。
  - `src/client/components/settings/switches.ts` — 删方向读取与 `isClipAnchorDirection` 导入，`readPromptHubConfig` 仅返回两布尔。
  - `src/client/i18n/index.ts` — 删 `settingsClipAnchorRow/Hint/Up/Down/Left/Right` 键与 zh/en 值；更新 `settingsDescription` 与 `settingsClipButtonHint`（网页端改为引用胶囊内动作）。
  - `src/shared/config.ts`、`src/shared/types/config.ts`、`src/host/behaviors/config.ts`、`src/shared/types/index.ts` — 删除 `clipAnchorDirection` 相关默认值、类型字段、schema 字段与类型出口；注释与键集同步为两项。
  - 删除：`src/client/behaviors/panel-anchor.ts`、`src/client/components/panels/clip-action.ts`、`src/client/components/panels/prompt-hub-overlay.module.css`、`src/shared/clip-anchor.ts`、`src/shared/types/clip-anchor.ts`。
- 修改（共享包）：
  - `packages/dsh-plugin-shared/src/client/contracts/slot-names.ts` — 新增 `CONVERSATION_CHAT_SELECTION_ACTIONS_SLOT = 'conversation.chat.selection-actions' as const`；头部「12 条」改 13。
  - `packages/dsh-plugin-shared/src/client/index.ts` — 导出新常量；注释与导出面同步。
  - `packages/dsh-plugin-shared/tests/client/contracts/slot-names.spec.ts`、`client-entry.spec.ts` — 新常量钉值、唯一性/计数与导出清单。
- 修改（测试）：
  - `packages/dsh-plugin-shared/tests/client/contracts/slot-names.spec.ts`、`client-entry.spec.ts`。
  - `packages/dsh-prompt-hub/tests/stubs/ui-primitives.ts` — 增加 `useAnchoredMaxHeight` 替身。
  - `tests/host/behaviors/config.spec.ts` — 两键、默认值、拒绝/忽略旧键（不报错）、无方向键。
  - `tests/client/components/settings/{fields,switches}.spec.ts`、`settings-card.spec.tsx` — 两配置、旧键忽略、字典键集。
  - `tests/client/behaviors/smoke.spec.ts` — 两键夹具刷新（归 `CompositionRoot` 集成边界、任务 5.3）。
  - `tests/client/components/panels/prompt-hub-panel.spec.tsx`、`prompt-hub-overlay.spec.tsx`、`prompt-hub-overlay-source.spec.ts`、`prompt-hub-launcher-source.spec.ts`、`prompt-hub-launcher.spec.tsx`、`register.spec.ts` — 去探针/portal/几何断言，改断言槽内渲染、`maxHeight`、无表面标记。
  - `tests/client/components/panels/clip-action.spec.tsx` — 收窄为建档/标题/截断/来源/通知用例，清理断言改为「引擎不清选区、不 dismiss」；`tests/client/components/panels/prompt-hub-clip-action.spec.tsx` — 桌面用例保持并增加 selection 变体（testid/样式类/收尾/失败/busy）；`tests/client/components/panels/clip-interaction.spec.ts` — 桌面注册回归保持；`tests/client/components/panels/clip-selection-action.spec.ts` — 新增。
  - `tests/index.spec.ts` — 双端分流、开关实时挂摘、网页分支不创建浮标/不监听 `selectionchange`/`scroll`（除宿主外）、注册 selection-actions、桌面不注册该槽、旧方向键忽略；`tests/client/i18n/locales.spec.ts` — 字典键集。
  - 删除：`tests/client/behaviors/panel-anchor.spec.ts`、`panel-anchor-source.spec.ts`、`tests/client/components/panels/clip-action.spec.ts`、`clip-action-source.spec.ts`。
- 修改（文档）：
  - `docs/limits/prompt-hub.md` — 删「槽探针锚点」与「浮层无降级面板」；输入区浮层槽条目改为槽内 CSS 锚定 + `useAnchoredMaxHeight` 及失效后果；剪藏选区排除改为网页引用胶囊动作与宿主任纳、桌面宿主文本交互；删网页浮标/四向锚点/自持标记条目；更新设置命名空间（两键）、来源角色不可判定（两端仅记采集时间）、环境互斥（网页动作仅在宿主引用胶囊内）；新增「网页端入口随宿主引用胶囊存在」缺口与真实 GUI 验证状态。
  - `docs/projects/internal-contracts/prompt-hub.md` — 更新 §3 配置（两键、删 clip-anchor 文件）、§4 组合根（网页 `clip-selection-action`、桌面不变、capture 收窄）、锚点段删除、剪藏段重写、§5/§6 源码与测试清单（去 `panel-anchor.ts`/`clip-action.ts`/`clip-anchor.ts` 等，增 `clip-selection-action.ts`）。
  - `docs/projects/internal-contracts/plugin-shared.md` — 槽名计数 12→13、消费清单补 `CONVERSATION_CHAT_SELECTION_ACTIONS_SLOT` 与 `dsh-prompt-hub`，写明 `dsh-prompt-hub` 消费的槽常量。
  - `docs/projects/配置页整包配置槽契约.md` — `dsh-prompt-hub` 描述改为两项开关，删锚点方向。
  - `packages/dsh-prompt-hub/README.md`、`README.en.md` — 简介/剪藏入口/设置卡/配置表去浮标与锚点方向，网页端改宿主引用胶囊动作、两项配置；保留桌面右键说明。
  - `packages/dsh-plugin-shared/README.md`、`README.en.md` — 槽名数量与列表加 `CONVERSATION_CHAT_SELECTION_ACTIONS_SLOT`，使用方表与使用点清单补 `dsh-prompt-hub`。

## System Flows

### 网页端选区剪藏（W2）
```mermaid
sequenceDiagram
    participant U as User
    participant Q as message-quotes pill
    participant S as selection-actions slot
    participant A as PromptHubClipAction selection
    participant C as ClipCapture engine
    participant H as prompt-hub routes
    U->>Q: select chat text
    Q->>Q: host admits selection and opens quote surface
    Q->>S: render secondary actions with readText clearSelection dismiss
    S->>A: mount selection variant with saveClipText
    U->>A: click Save as prompt
    A->>A: readText and busy guard
    A->>C: save text role null
    C->>H: POST prompt
    alt saved
        H-->>C: entry
        C-->>A: ok true
        A->>S: clearSelection
        A->>Q: dismiss
        C->>C: success toast and refresh library
    else failed
        H-->>C: error
        C-->>A: ok false
        C->>C: readable error toast
        Note over A,Q: keep pill and selection open for retry
    end
```

流程决策：网页端动作不自行判定选区或角色，完全以宿主 `selection-actions` owner props 为准；成功收尾由动作组件调用宿主 `clearSelection` 与 `dismiss` 各一次，建档引擎不清理；失败保持胶囊与选区。

### 词库浮层打开与高度收口
```mermaid
sequenceDiagram
    participant U as User
    participant L as PromptHub launcher
    participant O as PromptHubOverlay
    participant P as PromptHubPanel
    participant H as useAnchoredMaxHeight
    U->>L: click Prompt button
    L->>L: state setOpen true
    O->>P: render inline in conversation.input.overlay
    P->>P: root absolute anchored above card width full
    P->>H: ref panel cap recomputeSignal(open ? input snapshot : false)
    H-->>P: inline maxHeight clamped to viewport top
    P->>P: focus search once
    U->>P: Esc or outside click
    P->>L: state setOpen false and return focus
```

流程决策：面板渲染不再以任何测量值为前置条件；打开期高度上限只由宿主 hook 根据面板底边与视口顶计算，内容超出在内部 `.content` 滚动。

## Requirements Traceability

| 需求 | 概要 | 组件 | 接口 | 流程 |
| --- | --- | --- | --- | --- |
| 1.1 | 浮层在 overlay 槽锚定于输入卡片上方同宽可见 | PromptHubOverlayEntry / PromptHubPanel / panel CSS | 槽 `conversation.input.overlay` | 浮层打开 |
| 1.2 | 打开即渲染，无测量无效不渲染分支 | PromptHubPanel / PromptHubOverlayEntry | `PromptHubPanelProps` | 浮层打开 |
| 1.3 | 高度上限按可用空间，内部滚动 | PromptHubPanel + `useAnchoredMaxHeight` | hook 签名 `(ref, cap, signal, margin?)` | 浮层打开 |
| 1.4 | 窗口/滚动/卡片变化随宿主锚定更新 | panel CSS + 宿主 hook + overlay 输入快照 `heightSignal` | `useAnchoredMaxHeight` 内置 resize/scroll 监听 + `signal` 随输入快照变化重算 | 浮层打开 |
| 1.5 | 与同槽 slash 菜单共存可操作 | PromptHubPanel / panel CSS | 宿主 `.overlayAnchor` 约定 | 浮层打开 |
| 1.6 | 删除探针/观察器/portal/无几何分支与测试 | 文件清理组 | 无 | — |
| 1.7 | 关闭/Esc/外部点击/回焦/重开复位保持 | PromptHubPanel | 既有焦点/关闭逻辑 | 浮层打开 |
| 2.1 | 网页引用胶囊次级动作区显示「存为提示词」 | SelectionClipActionRegistration / PromptHubClipAction | `PromptHubSelectionActionSlotMeta` | 网页剪藏 |
| 2.2 | 无胶囊/未接纳/无承载时静默缺席且不自探 DOM | SelectionClipActionRegistration | `slots.inject` + list 槽注册 | 网页剪藏 |
| 2.3 | 按既有建档流程保存并提示/刷新，不改草稿 | PromptHubClipAction / ClipCaptureEngine | `saveClipText` / `createClipCapture` | 网页剪藏 |
| 2.4 | 无角色时只记采集时间 | ClipCaptureEngine | `buildClipCapture({ text, role: null })` | 网页剪藏 |
| 2.5 | 成功清选区关胶囊；失败保留并提示 | PromptHubClipAction | 宿主 `clearSelection`/`dismiss` + `ClipCapture` | 网页剪藏 |
| 2.6 | 开关实时挂摘且不影响提示词按钮 | CompositionRoot / `attachGatedSlot` | 配置 scope 订阅 | — |
| 2.7 | 网页不提供右键入口、不注册桌面消费者/自持监听 | CompositionRoot + SelectionClipActionRegistration | `isDesktopRuntime` 分流 | — |
| 3.1 | 跨节点/代码块/表格选区可用且正文一致 | PromptHubClipAction + 宿主胶囊 | `readText()` | 网页剪藏 |
| 3.2 | 宿主不接纳时不显示且不绕过 | SelectionClipActionRegistration | 宿主槽挂载条件 | 网页剪藏 |
| 3.3 | 胶囊关闭即随动清理 | 宿主胶囊生命周期 + 组件卸载 | 宿主 `dismiss` | 网页剪藏 |
| 3.4 | 真实网页端 GUI 验证并记录 | Testing Strategy + tasks 验证项 | 真实宿主验证清单 | 真实验证 |
| 3.5 | 验证失败如实登记为限制/未通过 | Testing Strategy / 文档 | 限制登记 | 真实验证 |
| 4.1 | 桌面右键入口与建档/成功/失败行为保持 | DesktopClipInteraction / PromptHubClipAction desktop | `uiConversation.interactions` + keyed 槽 | 桌面剪藏 |
| 4.2 | 桌面空/跨来源/区域外不显示 | DesktopClipInteraction | `readText()` 守卫 | 桌面剪藏 |
| 4.3 | 桌面不注册引用胶囊动作、无独立浮标 | CompositionRoot | 环境分支 | — |
| 4.4 | 两端按环境互斥且只由环境与开关决定 | CompositionRoot | `isDesktopRuntime` + `clipButtonEnabled` | — |
| 5.1 | 配置 schema/类型/字段仅两布尔 | ConfigSurface | `ConfigValues` / `Config` / `FIELDS` | — |
| 5.2 | 设置卡两行布尔、标签/说明/恢复默认/无已覆盖 | SettingsFields / SettingsCard / i18n | `ConfigFieldSpec` | — |
| 5.3 | 保存后立即按新值生效 | CompositionRoot / `subscribeScope` | 既有 scope 订阅 | — |
| 5.4 | 历史/注入旧方向键忽略且不报错 | ConfigSurface / `readPromptHubConfig` | `Config` 两键 + 读取回落 | — |
| 5.5 | 删除方向常量/守卫/类型/字段/字典/测试/文档 | 文件清理组 | 无 | — |
| 6.1 | 提示词按钮与浮层既有行为保持 | PromptHubPanel / launcher / form / filter / modal | 既有组件接口 | 浮层打开 |
| 6.2 | 词库存储与建档口径保持、两端共用 | ClipCaptureEngine / host routes | `createClipCapture` / API | 网页剪藏、桌面剪藏 |
| 6.3 | 不新增触发源/命令/入口 | CompositionRoot | 无 `inputTriggers`/`commandUi` 注册 | — |
| 6.4 | limits/内部契约/README 同步新口径 | 文档组 | — | — |
| 6.5 | 字典 zh/en 同步、无残留旧键 | i18n | `KEY`/`PromptHubKey` | — |
| 6.6 | 测试更新覆盖新路径并移除旧主路径 | 测试组 | — | — |
| 7.1 | 新槽名常量在共享包唯一登记并导出使用 | SlotNames / SelectionClipActionRegistration | `CONVERSATION_CHAT_SELECTION_ACTIONS_SLOT` | — |
| 7.2 | 共享包计数/测试/使用方文档同步 | SlotNames tests / shared README / plugin-shared 契约 | — | — |
| 7.3 | 既有槽名常量与导出不变 | SlotNames | 既有 12 条常量 | — |

## Components and Interfaces

| 组件 | 领域/分层 | 意图 | 覆盖需求 | 关键依赖 | 契约 |
| --- | --- | --- | --- | --- | --- |
| PromptHubOverlayEntry | UI 槽条目 | 在 overlay 槽直接渲染面板，去探针/锚点 | 1.1, 1.2, 1.6, 1.7 | PromptHubPanel（P0） | Component |
| PromptHubPanel | UI 面板壳 | 槽内 CSS 锚定 + 宿主高度上限 + 既有面板交互 | 1.1–1.5, 1.7, 6.1 | `useAnchoredMaxHeight`（P0）、panel CSS（P0）、EntryForm/DeleteConfirmModal/filter（P1） | State/Component |
| SelectionClipActionRegistration | Client 行为 | 向宿主引用胶囊列表槽注册网页剪藏动作 | 2.1, 2.2, 2.5–2.7, 3.1–3.3, 7.1 | `ctx.slots`（P0）、共享槽常量（P0） | Service（注册） |
| PromptHubClipAction | UI 动作 | 两端共用「存为提示词」动作逻辑与两种呈现变体 | 2.1, 2.3, 2.5, 3.1, 4.1 | `readText`/`clearSelection`/`dismiss`（P0）、`onClip`（P0） | Component/State |
| ClipCaptureEngine | Client 行为 | 印章式建档：标题/截断/来源/提示/在飞去重/刷新 | 2.3–2.5, 6.2 | `prompt-hub API create`（P0）、notify（P0） | Service |
| CompositionRoot | Client 装配 | 环境分流、开关门控、共享 capture 与提示渲染 | 2.6, 2.7, 4.3, 4.4, 5.3, 6.1, 6.3 | 全部 client 组件、`configForms`（P0） | Service |
| DesktopClipInteraction | Client 行为（不改） | 桌面右键交互注册与 keyed surface | 4.1–4.4 | `uiConversation.interactions`（P0）、keyed 槽（P0） | Service |
| SettingsFields / Switches | Client 配置 | 两布尔字段表、读取与旧键忽略 | 5.1–5.4, 6.5 | `CONFIG_DEFAULTS`（P0）、共享 `SettingsFieldRow`（P1） | State |
| ConfigSurface | Shared/Host 配置 | 两键 schema/类型/默认值 | 5.1, 5.4, 5.5 | `@deepseek-ai/schemastery`（P0） | State |
| SlotNames | Shared 契约 | 新槽名常量唯一落点与导出 | 7.1–7.3 | 无运行期依赖 | Constants |

### Client UI 层

#### PromptHubOverlayEntry

| 字段 | 细节 |
| --- | --- |
| Intent | 在 `conversation.input.overlay` 槽内直接渲染面板，不渲染探针、不创建锚点实例 |
| Requirements | 1.1, 1.2, 1.6, 1.7 |

**Responsibilities & Constraints**
- Props 保持既有注入面（`state`、`trigger`、`saveEntry`、`deleteEntry`、`onReturnFocus`）与宿主标准 props（`t?`、`useInput?`、`inputActions?`）；不再传 `anchor`。
- 无条件调用 `useInput`（恒等选择器返回完整 `InputState` 快照，缺省返回同一空快照）与既有 `composeDraftActions` 兜底；草稿取快照的 `draft`，并把快照对象作为 `heightSignal` 交给面板。草稿换行、附件增减、提交态等输入快照变化都会换引用，驱动宿主高度 hook 重新收口。渲染 `PromptHubPanel` 时透传 `state`、`trigger`、`inputActions`、`readDraft`、`heightSignal`、`t`、`onReturnFocus`、`saveEntry`、`deleteEntry`。

**Dependencies**：入向 `PromptHubPanel`（P0）；无 portal/锚点依赖。

**Implementation Notes**
- 校验：不得再出现 `data-testid="prompt-hub-overlay-probe"` 或探针 `div`；去删 `prompt-hub-overlay.module.css`。
- 风险：槽条目只决定渲染位置，锚定完全依赖宿主 `.overlayAnchor` 与面板 CSS；真机核对共槽 slash 菜单。

#### PromptHubPanel

| 字段 | 细节 |
| --- | --- |
| Intent | 词库浮层外壳：槽内 CSS 锚定、宿主高度上限、既有表单/列表/焦点/关闭行为 |
| Requirements | 1.1–1.5, 1.7, 6.1 |

**Responsibilities & Constraints**
- Props 删除 `anchor: PanelAnchorApi`；保留 `state`、`entries?`、`degraded?`、`inputActions`、`readDraft`、`t?`、`onReturnFocus`、`saveEntry?`、`deleteEntry?`、`trigger?`。
- 根 `<div>` 挂 `ref={panelRef}`，`const recomputeSignal = snapshot.open ? (heightSignal ?? true) : false`，`const maxHeight = useAnchoredMaxHeight(panelRef, PANEL_MAX_HEIGHT, recomputeSignal)`；`style={{ maxHeight }}`；`role="dialog"`、`aria-modal="false"`、`aria-label`、`data-testid="prompt-hub-panel"` 保留；删除 `data-panel-placement` 与 `data-prompt-hub-surface`。
- 渲染条件仅 `snapshot.open`；`snapshot.open === false` 返回 `null`（保持关闭卸载）；不再有 `placement === null`/`rect === null` 分支。
- 焦点：`useEffect` 依赖 `[snapshot.open]`；打开且未移动过焦点时 `searchRef.current?.focus()`；关闭时重置 `focusMovedRef`、提示与确认态。
- 键盘/外点/回焦：保持 `handleKeyDown`（Esc 关闭、Tab 循环、删除弹窗打开时让给宿主 Modal）、`close(true)` 调 `onReturnFocus`、document click 外点关闭与触发按钮排除。
- `PANEL_GAP = 8` 继续导出（CSS 同值）；新增 `PANEL_MAX_HEIGHT = 10000` 常量（像素单位的设计 cap 占位，远大于视口高度，使实际高度只受宿主 hook 的可用高度收口，等价于迁移前「最高到视口顶」的行为）；删除 `VIEWPORT_EDGE`/`PANEL_MIN_HEIGHT`/`panelPlacement`/`rect`/`viewport` 状态。

**Dependencies**：入向 `useAnchoredMaxHeight`（外部 P0）、`prompt-hub-panel.module.css`（P0）、`filter.ts`/`entry-form.tsx`/`delete-confirm-modal.tsx`（P1）、`PanelStateApi`（P0）；出向 `onReturnFocus`/`saveEntry`/`deleteEntry` 回调。

**Implementation Notes**
- 集成：`.overlayAnchor` 高为 0 且位于输入卡片顶部；`.panel` `bottom: calc(100% + 8px)` 锚定在卡片上方；`left/right:0` 与卡片同宽；`z-index:90`（低于宿主同槽 slash 菜单的 `z-index:100`，使其打开时盖在面板之上、不被面板阻断；面板仍在卡片内容之上）。
- 校验：hook 的 `useState(cap)` 在首次布局后由 `getBoundingClientRect().bottom` 与 `overlayTopMargin` 计算 `min(cap, available)`；jsdom 测试用 stub 返回受控值。`signal` 在打开时用 `heightSignal`（overlay 传入的完整宿主输入快照，缺省 `true`），关闭时 `false`；草稿/附件等输入态变化换新快照会触发布局 effect 重算。真实宿主验证覆盖展开/收起/重开、窗口缩放、会话滚动与消息会话卡片展开。
- 风险：`useAnchoredMaxHeight` 若从根 `@deepseek-ai/dsh-client-ui-primitives` 运行期不可得，需在实现期按宿主 `./client` 导出核对导入 specifier，并同步测试替身与 bundle 验证；真机核对面板与 slash 菜单共存层级及输入卡片圆角/裁切。

### Client 行为与装配层

#### SelectionClipActionRegistration（`clip-selection-action.ts`）

| 字段 | 细节 |
| --- | --- |
| Intent | 在网页端向 `conversation.chat.selection-actions` 列表槽注册「存为提示词」动作并返回 disposer |
| Requirements | 2.1, 2.2, 2.5–2.7, 3.1–3.3, 7.1 |

**Responsibilities & Constraints**
- 导出 `mountSelectionClipAction(context: { slots: PromptHubSlotRegistry }, shares: { t: (key: PromptHubKey) => string; saveClipText: (text: string) => Promise<boolean> }): () => void`。
- 注册元数据：`name: CONVERSATION_CHAT_SELECTION_ACTIONS_SLOT`、`id: 'prompt-hub-clip'`、`order: 200`、`locale: NS`；组件闭包注入 `onClip: shares.saveClipText` 与文案兜底 `t`，将宿主 owner props `readText`、`clearSelection`、`dismiss` 透传给 `PromptHubClipAction`，固定 `trigger: 'selection'`、`surface: 'selection'`。
- 通过 `ctx.slots.inject(slotName, () => ctx.slots.register(meta, component))` 注册；槽不存在/未挂载时由宿主释放，不抛错；返回的 disposer 幂等。

**Contracts**：Service（槽注册）。

```typescript
export interface PromptHubSelectionActionSeat {
  readonly readText: () => string | null
  readonly clearSelection: () => void
  readonly dismiss: () => void
  readonly t?: (key: string) => string
}
export interface PromptHubSelectionActionSlotMeta {
  readonly name: typeof CONVERSATION_CHAT_SELECTION_ACTIONS_SLOT
  readonly id: 'prompt-hub-clip'
  readonly order: 200
  readonly locale: typeof NS
}
```
- 前置条件：宿主已声明 `conversation.chat.selection-actions` 或将在稍后声明；`slots.inject`/`register` 可用。
- 后置条件：槽挂载时渲染一个 `PromptHubClipAction`；disposer 调后不再渲染且不抛错。

**Dependencies**：入向 `ctx.slots`、共享槽常量、`PromptHubClipAction`；出向 `saveClipText` 回调。

**Implementation Notes**
- 集成：`message-quotes` 的引用胶囊存在时才渲染本槽；`message-quotes` 未启用/未接纳选区时动作自然缺席，本模块不探测 DOM。
- 校验：注册 id 固定 `prompt-hub-clip`、order 200（在 `sidechat.selection` order 100 之后）；不读取 `isDesktopRuntime`（由组合根只在网页分支调用）。
- 风险：宿主若变更 `selection-actions` 名称/owner props/列表语义，按 Revalidation Triggers 重验。

#### PromptHubClipAction（`prompt-hub-clip-action.tsx`）

| 字段 | 细节 |
| --- | --- |
| Intent | 两端共用的「存为提示词」动作按钮：读取宿主选区、在飞防重、成功收尾、失败保留 |
| Requirements | 2.1, 2.3, 2.5, 3.1, 4.1 |

**Responsibilities & Constraints**
- Props：沿用 `PromptHubClipSurfaceHostProps`（`trigger`、`readText`、`dismiss`、`clearSelection`、`t?`）并新增 `surface?: 'contextmenu' | 'selection'`（默认 `'contextmenu'`）与 `onClip`、`t`。组件不读全局/ctx，不注册 document 监听。
- 点击：`busyRef` 防重；`text = readText()`；`null` 或 trim 空则 `dismiss()` 返回；置 busy 后 `await onClip(text)`；成功（true）先 `clearSelection()` 后 `dismiss()`；false/拒绝保持打开与选区并由提示说明原因；`finally` 复位 busy。
- `surface==='selection'`：`className={css.pillAction}`、`data-testid="prompt-hub-selection-clip-action"`；`contextmenu`：`className={css.action}`、`data-testid="prompt-hub-clip-action-desktop"`（保持既有）。`onPointerDown` 仍 `preventDefault()`；按钮文案取 `KEY.clipSave`（zh「存为提示词」/ en「Save as prompt」）。

**Dependencies**：入向宿主回调与注入 `onClip`；无直接 API 依赖。

**Implementation Notes**
- `.pillAction` 沿用宿主胶囊次级动作 token 约定（如 `sidechat.selection` 的 `--dsw-font-xs-13`、`--dsw-alias-label-primary`、`--dsw-alias-border-l3` 分隔线、`--dsw-alias-button-floating-hover` hover/focus），不覆盖宿主胶囊外形/圆角/宽度；不新增视觉取值。
- 校验：成功收尾各调用一次且仅在 `onClip` 返回 true 时；失败不调用；selection 与 contextmenu 两变体共用流程。

#### ClipCaptureEngine（`clip-action-capture.ts`）

| 字段 | 细节 |
| --- | --- |
| Intent | 从选中文本到建档载荷与通知的纯编排：标题、截断、来源、在飞去重、成功/失败提示与刷新回调 |
| Requirements | 2.3–2.5, 6.2 |

**Responsibilities & Constraints**
- 导出类型：`ClipSourceRole = 'user' | 'assistant' | null`、`ClipTextSelection { text: string; role: ClipSourceRole }`；保留 `CLIP_BODY_MAX_LENGTH = 8000`、`ClipDraft`、`ClipCapturePayload`、`ClipNotice`、`ClipCaptureOutcome`、`ClipCapture`、`buildClipDraft`、`buildClipCapture`、`createClipCapture`。
- `ClipCaptureShares` 收窄为 `{ create: (input: CreatePromptRequest) => Promise<PromptHubApiResult<PromptEntry>>; notify: (notice: ClipNotice) => void; t: (key: PromptHubKey) => string; now?: () => Date; onSaved?: (entry: PromptEntry) => void }`。
- `run(state)`：`buildClipCapture`（空文本告警、`source.createdAt = now().toISOString()`、role 为 null 时不写 `role` 键）→ `create(payload)` 一次不重试 → 失败 `notify(error)` 返回 `{ ok:false, error }`；成功 `notify(success + 截断 hint)`、`onSaved?.(entry)` 返回 `{ ok:true, entry, truncated }`；不调 `clearSelection`/`dismiss`。
- `save(state)` 在飞期间复用同一 Promise，结算后清空。

**Dependencies**：入向 `create`、`notify`、`t`、`now?`、`onSaved?`；出向 `prompt-hub` API 创建路由。

**Implementation Notes**
- 集成：组合根两端共用同一 capture 实例创建函数；桌面 surface 与网页 selection 动作各自只负责调用宿主收尾。
- 校验：payload 仍只在 `title/body/source` 三键；空白不建条目；截断只按码点不计代理对为 2。

#### CompositionRoot（`client/index.ts`）

| 字段 | 细节 |
| --- | --- |
| Intent | 按环境只挂一台剪藏入口：桌面右键交互或网页引用胶囊动作；开关门控；两键配置读取 |
| Requirements | 2.6, 2.7, 4.3, 4.4, 5.3, 6.1, 6.3 |

**Responsibilities & Constraints**
- `inject = ['locale', 'slots', 'configForms']` 不变；字典注册、`readPromptHubConfig`（仅两布尔）、`attachGatedSlot`/`subscribeScope` 不变。
- 剪藏挂载：`mountClipEntry` 创建 `renderer = createClipNoticeRenderer()`（普通 `div`，无 `data-prompt-hub-surface`）、`notify`、`capture = createClipCapture({ create: input => shares.api.create(input), notify, t, onSaved: refreshLibrary })`、`saveClipText = text => capture.save({ text, role: null }).then(o => o.ok)`；`isDesktopRuntime()` 为真时 `mountDesktopClipInteraction({ slots, uiConversation: optionalService(ctx,'uiConversation') }, { t, saveClipText })`，否则 `mountSelectionClipAction({ slots }, { t, saveClipText })`；返回 disposer 调卸载函数与 `renderer?.dispose()`。
- `clipButtonEnabled` 经 `attachGatedSlot` 实时挂摘两路入口；不保留 `scope.subscribe` 的浮标 `recompute`；`promptButtonEnabled` 门控按钮+浮层不变；不新增 `inputTriggers`/`commandUi` 读取或注册。

**Dependencies**：入向 `locale/slots/configForms`（声明）、可选 `sessions`/`conversation`/`uiConversation`；出向 `mountSelectionClipAction`、`mountDesktopClipInteraction`、`createClipCapture`、`registerPromptHubSlots`、settings card。

**Implementation Notes**
- 集成：网页端不调用 `mountDesktopClipInteraction`，桌面端不调用 `mountSelectionClipAction`；两路互斥由单一环境分支保证。
- 校验：`dispose` 幂等；关闭开关时正在显示的动作随槽卸载消失。

### Client 配置层

#### SettingsFields / Switches

| 字段 | 细节 |
| --- | --- |
| Intent | 两项布尔字段表、读取两布尔并忽略旧方向键 |
| Requirements | 5.1–5.4, 6.5 |

**Responsibilities & Constraints**
- `FIELDS = [PROMPT_BUTTON_FIELD, CLIP_BUTTON_FIELD]`；删除 `CLIP_ANCHOR_FIELD`/`ANCHOR_LABEL_KEYS`/`CLIP_ANCHOR_OPTIONS` 与 `CLIP_ANCHOR_DIRECTIONS`/direction 类型导入。
- `readPromptHubConfig(scope)` 返回 `{ promptButtonEnabled, clipButtonEnabled }`，两者非布尔时逐项回落 `CONFIG_DEFAULTS`；scope 缺席/快照抛错/不 ready 回默认；不读取 `clipAnchorDirection`。
- 设置卡继续遍历 `FIELDS` 用共享 `SettingsFieldRow` 渲染两行，带标签/说明/常驻「恢复默认」且无「已覆盖」；字典键集中删除 6 个锚点键。

**Implementation Notes**
- 校验：`settingsDescription` 与 `settingsClipButtonHint` zh/en 同步改为两项/网页端引用胶囊动作；旧 `clipAnchorDirection` 键在 `scope.getSnapshot().value` 中存在时不暴露、不参与行为、不报错。

### Shared 与 Host 配置层

#### ConfigSurface（`src/host/behaviors/config.ts`、`src/shared/config.ts`、`src/shared/types/config.ts`）

| 字段 | 细节 |
| --- | --- |
| Intent | 配置 schema/默认值/类型收口为两布尔 |
| Requirements | 5.1, 5.4, 5.5 |

**Responsibilities & Constraints**
- `CONFIG_DEFAULTS = { promptButtonEnabled: true, clipButtonEnabled: true } satisfies ConfigValues`。
- `ConfigValues` 两布尔；`Config` 两个 `Volatile<boolean>`；`Config` schema `z.object({ promptButtonEnabled: z.boolean().default(...).volatile(), clipButtonEnabled: z.boolean().default(...).volatile() })`。
- 删除 `clip-anchor.ts`、`types/clip-anchor.ts` 与 `types/index.ts` 的相关导出；host `Config` 继续不得被 `src/client/**` 引用。
- 旧键策略：schemastery 非 strict `object` 合并保留额外键（不报错）；本包读取面/字段表/文档不读该键，旧值静默无效。

#### SlotNames（`packages/dsh-plugin-shared/src/client/contracts/slot-names.ts`）

| 字段 | 细节 |
| --- | --- |
| Intent | 新增 `conversation.chat.selection-actions` 唯一常量并提供公开导出 |
| Requirements | 7.1–7.3 |

**Responsibilities & Constraints**
- 新增 `export const CONVERSATION_CHAT_SELECTION_ACTIONS_SLOT = 'conversation.chat.selection-actions' as const`；文件头计数 12→13。
- `src/client/index.ts` 导出该常量并更新注释；`dsh-prompt-hub` 注册点只用该常量，无字面量/本地别名。
- 既有 12 条常量与导出保持；测试 `slot-names.spec.ts` 增钉值与唯一性/数量集合，`client-entry.spec.ts` 增导出清单项；共享 README 中英文与 `docs/projects/internal-contracts/plugin-shared.md` 同步数量、使用方表与使用点。

## Data Models

### Domain Model
- 配置聚合：`ConfigValues { promptButtonEnabled: boolean; clipButtonEnabled: boolean }`；`CONFIG_DEFAULTS` 唯一真源，schema/字段表/读取回落共用。`clipAnchorDirection` 不在模型中；历史残留值不参与任何行为。
- 剪藏入参：`ClipTextSelection { text: string; role: 'user' | 'assistant' | null }`；两端统一传 `role: null`（动作面不提供角色），来源对象只写 `capturedAt`，不写 `role` 键。
- 网页动作注册：`{ name: CONVERSATION_CHAT_SELECTION_ACTIONS_SLOT, id: 'prompt-hub-clip', order: 200, locale: NS }`；桌面保持 `{ id: 'prompt-hub-clip', key: 'prompt-hub-clip' }`（`uiConversation.interactions` / keyed 槽）。

### Logical Data Model
- 无新增持久化结构；prompt-hub JSON 文档格式、路由 payload/响应与错误码保持。
- 槽注册契约（新增）：`conversation.chat.selection-actions` list 槽条目 `id` 唯一、`order` 升序；owner props `readText(): string | null`（选区失效返回 null）、`clearSelection(): void`、`dismiss(): void`。条目卸载由槽生命周期回收。

### Data Contracts & Integration
- 配置表单：`FIELDS` 两项布尔；宿主 `SettingsFieldRow` 渲染；scope snapshot 只读两键。
- 宿主槽回调：网页动作只消费 owner props，不读取 `trigger`/`role`/选区 DOM；`onClip` 注入 `saveClipText(text): Promise<boolean>`；成功 true / 失败 false。
- 共享常量导出：`@heavenzhen999/dsh-plugin-shared/client` 对外名 `CONVERSATION_CHAT_SELECTION_ACTIONS_SLOT`；`slot-names.ts` 零 import、零运行期逻辑。

## Error Handling

### Error Strategy
- **宿主能力缺席 fail-open**：`conversation.chat.selection-actions` 未声明/未挂载（message-quotes 禁用或未接纳选区）→ 网页不注册/不显示、不抛错；`uiConversation.interactions` 缺失（桌面）→ 不注册 keyed surface、不抛错、其它功能正常；`configForms` 缺席或快照异常 → 两布尔回默认。
- **剪藏失败**：`readText()` 为 null 或纯空白 → `dismiss()` 关闭入口、不建档；API 失败/网络错误 → 引擎 `notify` 可读错误提示，动作保持打开（不调 `clearSelection`/`dismiss`）并复位 busy；`onClip` 拒绝按失败处理不抛到渲染层。
- **成功**：先 `clearSelection()` 后 `dismiss()` 各一次；提示成功/截断（3 秒成功、6 秒错误自动收起）；刷新词库失败走既有降级显示，不影响已建条目。
- **配置旧值/非法值**：`clipAnchorDirection` 残留或布尔非法 → 忽略/回默认，不报错、不呈现旧项；空/损坏词库与写入失败沿用既有提示。
- **浮层**：打开即渲染，无测量失败分支；高度由宿主 hook `Math.max(0, bottom - topMargin)` 收口，极端小视口不抛错；面板内部内容滚动。

### Error Categories and Responses
- 用户输入类：空选区 → 不建档/关闭入口；标题/正文/标签校验错误 → 既有表单字段错误。
- 宿主契约/能力类：槽/服务/原语缺失 → 静默缺席或回默认（不阻断页面）；变更触发 Revalidation Triggers 重验。
- 系统/网络类：创建/刷新失败 → 可读错误提示、保留可重试状态；未预期异常不吞成假成功。

### Monitoring
- 既有 `ctx.logger.warn` host 路由未预期异常日志与客户端可读错误提示不变；不新增遥测。真实 GUI 验证结论记入验证记录，不伪造通过。

## Testing Strategy

### 单元测试
- 共享槽名：`slot-names.spec.ts` 新常量值、唯一集合与数量；`client-entry.spec.ts` 新导出存在。
- 配置：`config.spec.ts` 默认值键集仅两键、schema 解析两布尔、旧 `clipAnchorDirection` 传入不报错且不成为 schema 字段；`fields.spec.ts` `FIELDS` 两键；`switches.spec.ts` 两布尔+旧键忽略+非法回落；`settings-card.spec.tsx` 两行、恢复默认各自独立、无方向下拉；`locales.spec.ts` 键集 zh/en 对齐且无锚点键。
- 面板：`prompt-hub-panel.spec.tsx` 打开即渲染（无探针/无 `anchor` props）、无 portal 到 body、`maxHeight` 由 hook 替身注入并写到根 style、焦点/Esc/外点关闭/回焦保持；`prompt-hub-overlay.spec.tsx` 直接渲染面板、无 probe 元素，并覆盖宿主输入快照的草稿/附件变化使高度 hook 收到新重算信号、关闭回 `false`；`ui-primitives.ts` stub 增 `useAnchoredMaxHeight`。
- 剪藏：`clip-action.spec.tsx` 收窄后建档标题/截断/来源/成功失败提示/在飞去重/不清理选区；`prompt-hub-clip-action.spec.tsx` 两变体 testid/样式类/`readText` 守卫/成功收尾一次/失败保持/busy；`clip-selection-action.spec.ts` 槽注册（共享常量、id `prompt-hub-clip`、order 200、locale）、props 映射、fail-open、disposer 幂等。

### 集成测试（jsdom）
- `tests/index.spec.ts`：网页分支注册 `conversation.chat.selection-actions` 动作且不注册 `uiConversation.interactions`、不创建 `[data-prompt-hub-surface]` 浮标、不挂 `selectionchange`/`scroll` 自持监听；桌面分支只注册右键交互与 `conversation.chat.text-interaction`、不注册 selection-actions 槽；`clipButtonEnabled` 关闭/重开实时摘挂且不动提示词按钮；旧配置含 `clipAnchorDirection` 时两项行为正常；`uiConversation` 缺失 fail-open；`tests/client/behaviors/smoke.spec.ts` 冒烟通过。
- 共享包测试与 prompt-hub 全包测试、typecheck、`pnpm check:repo`（或相关门禁）通过；命令输出 ≤40 行 + 退出码。

### 真实宿主 GUI 验证（必须，不替代）
- 在 DSH 0.4.0-rc.2 真实网页端（启用宿主 `message-quotes`）逐项验证：单节点选区、跨多个文本节点选区、代码块选区、表格选区、跨来源选区（应不出入口）；动作出现在引用胶囊「引用」之后、与 `sidechat.selection` 并存且可点击；点击后正文与宿主 `readText()` 一致（含跨节点/代码块/表格内容）、标题/8000 码点截断/采集时间正确；成功清选区并关胶囊、显示成功提示、刷新词库、不打开词库浮层、不改草稿；失败保留胶囊与选区并显示错误；取消选区/Esc/外部点击/滚动关闭后无残留动作；剪藏入口开关实时挂摘；禁用 `message-quotes` 时动作静默缺席且无报错。
- 桌面端回归：右键选区出现既有入口、成功清选区关 surface、失败保留；桌面无引用胶囊动作、无独立浮标。
- 浮层：真实宿主输入区打开词库浮层，核对卡片上方同宽锚定、内容超高时内部滚动不遮挡输入框、窗口缩放/滚动/输入框收展随动、与宿主 slash 菜单同槽共存可操作、关闭/Esc/外点/回焦保持；在真实宿主验证 `useAnchoredMaxHeight` 导入解析可用。
- 结论写入任务回执/验证记录；任一目标项不通过或无法实测，按需求 3.5 如实登记限制/未通过，不得以单元测试替代宣称通过。

## Optional Sections

### Security Considerations
- 无新增认证/权限/外部网络面；剪藏仍走既有本机 prompt-hub 路由与 JSON 存储。网页动作不自行读取 DOM 选区/角色，仅消费宿主给的回调，减少越界采集面；旧配置残留值不写回、不迁移。

### Performance & Scalability
- 删除每实例探针 `ResizeObserver`/resize/scroll 监听与 portal 挂载，浮层定位改由宿主 hook 在既有事件上按需测量；移除网页端 `selectionchange`/scroll 触发重算与 DOM 节点创建，减少全局监听与重排。无新增查询或存储开销。

### Migration Strategy
- 行为迁移：网页端独立浮标移除，剪藏动作只在宿主引用胶囊内出现（依赖 `message-quotes` 启用与选区被接纳）；桌面右键不变；两端来源角色统一为不可判定（只记采集时间）。
- 配置迁移：无数据迁移脚本；`clipAnchorDirection` 从 schema/类型/字段表/字典/文档移除，历史残留键被忽略（schemastery 非 strict 合并保留但不参与读取/渲染/行为）。
- 取代清单（`20261229-prompt-hub-clip-entry`）：需求 1.1、2.1 的网页浮标半句、4.1–4.5、5.1/5.3 的网页三项配置、6.3 的锚点选项文案由本规格取代；其需求 3、4.6、5.2、5.4、6.1/6.2/6.4 继续按本规格新表述有效。
- 取代清单（`20261216-prompt-hub-overlay`）：需求 1.5（独立浮层不被输入区祖先裁切或层叠上下文截断、显示在输入卡片之上）由本规格需求 1.1、1.5 取代（改为槽内 CSS 锚定并与同槽宿主条目共存，不再采用独立固定/门户形态）；需求 2.3（公开契约无法给出有效几何或尺寸为 0 时不渲染、取得有效几何后再展示）由本规格需求 1.2 反转（打开即始终渲染，不依赖几何读数；高度上限与随动见需求 1.3、1.4，旧分支与旧测量链的删除见需求 1.6）；需求 6.1–6.3（网页端自持选区判定、聊天区选中显示剪藏入口、输入区域选中排除、去锚点私有依赖时保留剪藏排除）由本规格需求 2.1、2.2、2.7、3.2、3.3 取代（不自持选区监听、DOM 标记或独立浮标，仅在宿主引用胶囊接纳并呈现动作，排除由宿主判定承接，未接纳或未提供承载时静默缺席）；需求 2.1、2.2、2.4 中由本包经公开契约取证并保留公开测量备用路径的口径改由宿主槽内 CSS 锚定与 `useAnchoredMaxHeight` 承接（本包不再自测量、无备用定位路径），不查询私有 DOM 标记/内部 CSS 变量的边界保持。
- 继续有效：`20261216-prompt-hub-overlay` 的会话隔离、焦点/Esc/外点/回焦语义、删除确认宿主模态弹窗、配置/词库不回归由本规格需求 6 承接，未被上列取代的条款继续有效；两旧规格文件均不修改。
- 回滚策略：代码提交整体回滚可恢复旧行为；配置与词库无不可逆数据变更。

## Supporting References
- 调研证据与宿主契约细节见本规格 `research.md`（含旧 BLOCKER 记录与裁决后增量调研）。
- 宿主侧参考位置（DSH 0.4.0-rc.2 源码）：`packages/client/ui-chat/src/client/chat/text-interaction.ts`、`ChatView.tsx/.module.css`、`packages/client/ui-conversation/src/client/skeleton/InputBar.tsx/.module.css`、`packages/client/ui-input-trigger/src/client/MenuView.tsx/.module.css`、`packages/client/ui-primitives/src/client/useAnchoredMaxHeight.ts`、`packages/session/message-quotes/src/client/{index.ts,QuoteSelection.tsx,QuoteSelection.module.css}`、`packages/experimental/client-ui-sidechat/src/client/{mount.ts,views.tsx,views.module.css}`。
