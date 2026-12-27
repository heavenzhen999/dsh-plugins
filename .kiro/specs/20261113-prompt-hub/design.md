# 设计文档：20261113-prompt-hub

> **2026-11-23 变更**：润色面（`PolishService`、`POST /polish`、provider 枚举路由、`ctx.llm` 调用、
> 设置卡的模型行与 `provider` / `model` / `polishButtonEnabled` 三个配置项）由插件所有者决定整体
> 移除，改由别的插件承担。本文件已按移除后的实现收口：不再有润色相关章节，配置只剩
> `promptButtonEnabled` 一项，composer 左侧只有一个「提示词」按钮，路由只有词库两条；
> 需求 6 在 `requirements.md` 中保留为「已移除」墓碑。

## Overview

**Purpose**：向 DSH 的日常重度用户交付一个只做「词库」的轻量插件：词库从输入框正上方展开、与输入框同宽，条目可插入或覆盖草稿，可把聊天里选中的文字一键存为提示词。

**Users**：在 DSH 里反复使用同一批提示词的用户；他们当前用上游 `@sunjuntao/dsh-prompt-library@0.17.3`，被其 850×800 居中弹窗与十余项无关功能拖累。

**Impact**：新包 `dsh-prompt-hub` 建立独立数据目录（`~/.dsh/prompt-hub/prompts.json`），不改上游、不读上游 SQLite；输入框左侧新增一个受开关控制的「提示词」按钮，不接管发送与键盘。

### Goals

- 面板与 composer 同宽、贴上沿展开，键盘与无障碍语义完整（需求 1、9）。
- 词库 JSON 单文件持久化 + 原子写 + 损坏降级，一切文件读写只在 host 侧（需求 8、2.7）。
- 插入/覆盖复用宿主纯文本草稿动作面，不自造 DOM 注入（需求 3）。
- 选中文本剪藏走**原生选区**（`document.getSelection` + `[data-conversation-scroll]` 判定），宿主 `TextInteraction` 注册面只作待验证的提升路径（需求 5）。
- 配置只有一项，改动实时生效，默认值单一真源（需求 7）。

### Non-Goals

- 人格（SOUL）、技能生成、上下文推荐、`#` 触发、侧边栏菜单入口、导入导出、回收站、使用次数、模板变量、「插入并发送」、面板尺寸设置。
- AI 润色：模型选择、模型调用、结果处置与错误降级整面移除，改由别的插件承担。
- SQLite、旧数据迁移、与上游数据互通、多库/分享/云同步、全文索引与虚拟滚动。

## Boundary Commitments

### This Spec Owns

- 新包 `packages/dsh-prompt-hub/**` 的全部源码、测试与 `docs/limits/prompt-hub.md`。
- 词库数据的唯一真源：`~/.dsh/prompt-hub/prompts.json` 的文件格式、原子写纪律与损坏降级语义。
- 面板的定位/宽度策略（以宿主 `[data-composer-card]` 实测为准，含两级降级）。
- 一项配置的键名、默认值与实时挂摘语义（`promptButtonEnabled`）。
- `conversation.input.left` 上「提示词」按钮的 `id` 与 `order`（与上游错开的具体取值）。
- **接管的共享例外**：`packages/dsh-plugin-shared/src/client/contracts/slot-names.ts` 新增 `CONVERSATION_INPUT_LEFT_SLOT`（`conversation.input.left`）与 `CONVERSATION_CHAT_TEXT_INTERACTION_SLOT`（`conversation.chat.text-interaction`）两条常量，并在 shared 的 client 导出面与槽名钉值 spec 中同步；按 `R-1-CL-SLOT-1`，包内不得出现这两个槽名的字面量。

### Out of Boundary

- 不改上游包、不向其写数据、不读其 SQLite；不保证与其数据互通。
- 不改宿主 composer 的发送行为（不调用 `submit()`，不提供「插入并发送」）。
- 除上述两条槽名常量与设置卡席位登记外不改 `packages/dsh-plugin-shared`：不新增其它共享导出、不动壳组件。设置卡席位登记 = 按标准 `docs/standards/2-client-设置卡与面板形态.md`（禁止包内写卡 `order` 字面量、共享席位表是唯一来源）在 `PLUGINS_SETTINGS_CARD_ORDER` 增本包一行并同步其钉值 spec；其余席位结构、键序与既有 9 键不改。
- 不改条款正文、不改 `docs/standards/`、不动 `历史计划归档`。
- 不做 client 侧文件系统访问、不做多端同步、不做条目版本历史。

### Allowed Dependencies

- 宿主 client 面：`ctx.slots`（`conversation.input.left`、`conversation.chat.text-interaction`）、`ctx.locale`、`ctx.configForms`、槽位标准 props（`inputActions` / `useInput` / `sessionId`）、宿主输入面 `SessionInput.focus()`（经 `ctx.conversation.input.for(actx)`，仅用于关闭浮层后的回焦，不用于其它输入操作）。**回焦降级**：本仓安装的 `@deepseek-ai/dsh-client-ui-conversation@0.1.1-rc.2` 契约不含 `focus()`，回焦实现为「宿主面 `focus` 是可调函数则用之，否则对 composer 内输入元素做 DOM `focus()`」；DOM 路径的真源标记是 `[data-composer-card]`（与面板定位同一真源），不得直接调用未经证明的宿主方法，也不得在宿主面缺 `focus` 时抛错。宿主提供公开回焦面后按本行前半段改回。
- 宿主 host 面：**不消费任何模型服务**。`ctx.llm` 只属于已移除的润色面，本包不再导入、不再调用；不自建 client 侧 LLM 适配层，也不在浏览器侧直连任何模型端点。
- 本仓既有形态：`dsh-ui-plus`（配置面三处咬合 + 设置卡实时写入）、`dsh-git-worktree`（`behaviors/` 业务 + `routes/` 守卫 + client 侧 api 适配）。
- 共享面：`dsh-plugin-shared` 的槽名唯一真源（`src/client/contracts/slot-names.ts`，本 spec 只新增两条常量）、`isTrustedRequest` / `readJsonBody` / `writeJson` 助手。
- **不新增第三方依赖**（`R-1-CM-RT-9`）：不引 `node:sqlite`、不引 `js-yaml`、不引状态库与表单库。

### Revalidation Triggers

- 宿主失去 `data-composer-card` 标记，或 `conversation.input.*` 槽的 portal 约束改变 → 面板定位策略需重验。
- `InputActions` 的方法集变化（`captureInsertion` / `insertText` / `setDraft`）→ 插入/覆盖需重验。
- `TextInteractionDefinition` / `conversation.chat.text-interaction` 契约变化 → 剪藏需重验并可能降级到剪贴板路径。
- 词库 JSON 结构升版（`version` 字段）→ 所有读写方与降级路径需重验。
- 客户端装配面变化（字典注册、`ctx.get()` 可选服务读取、外点判定）→ 按下方「客户端装配修复」的既有坑重验，别把已修的问题带回来。

## Architecture

### Existing Architecture Analysis

本仓为六面布局（`client/` / `tools/` / `commands/` / `routes/` / `behaviors/` + `shared/`）。可复用的三条既有模式：配置面三处咬合（值面 `shared/config.ts` → schema `behaviors/config.ts` → client `configForms.get(entryId)`）、路由面守卫流水线（loopback 围栏 + body 校验 + `{error:{code,detail?}}` 信封）、槽注册用 `ctx.effect` 包裹以便卸载回收。新包不引入新的架构模式，只沿用这三条。

### Architecture Pattern & Boundary Map

```mermaid
graph TB
    subgraph Browser
        PB[PromptButton]
        Panel[PromptHubPanel]
        Anchor[PanelAnchor]
        Clip[ClipAction]
        CStore[PanelState store]
        CApi[Client Api adapter]
        Settings[SettingsCard]
    end
    subgraph Host
        Routes[Routes guard]
        Service[PromptService]
        Store[PromptStore]
        File[prompts.json]
    end
    PB --> Anchor
    PB --> Panel
    Panel --> Anchor
    Panel --> CStore
    Panel --> CApi
    Clip --> CApi
    Settings --> CApi
    CApi --> Routes
    Routes --> Service
    Service --> Store
    Store --> File
```

**Architecture Integration**：选定模式为「host 业务面 + route 守卫面 + client 薄适配」——与 `dsh-git-worktree` 同构，理由是本包的数据在 host，client 只渲染与测量。领域边界：数据归 host，DOM 测量与交互归 client，两者只通过 `shared/protocol.ts` 的 DTO 与路由契约相邻。保留的既有模式：配置三处咬合、错误信封、`ctx.effect` 槽回收、`tests/` 镜像 `src/`。新组件理由见下表（每个都引入新边界：持久化、DOM 测量、宿主选区注册）。Steering 符合度：一包一插件、无新增依赖、不碰共享库。

### 关键技术结论

本 spec 的两条硬前提已取证，实现期不得再换方案：

1. **浮层宽度取法（已取证）**：以 `[data-composer-card]`（`packages/client/ui-conversation/src/client/skeleton/InputBar.tsx:462`）的 `getBoundingClientRect()` 为唯一宽度来源，`ResizeObserver` 订阅其变化；CSS 变量 `--dsh-composer-card-max-width`（`skeleton/ConversationRoot.module.css:472`、`:480`）只是上界，仅作降级。浮层**必须 portal 到 `document.body`**（宿主槽契约注释明确：fixed 浮层需 portal，因 composer 可能被 dock）。
2. **选中文本剪藏能力面（已取证为「宿主未导出」）**：宿主内部 `useTextInteraction` / `readTextSelection` / `selectedText`（`packages/client/ui-chat/src/client/chat/text-interaction.ts:89`、`text-selection.ts`）只服务宿主自身，无插件侧 API。主路径为原生选区监听 + 会话消息根判定；`TextInteraction` 注册面作为提升路径登记为待验证（Open Questions 第 2 条），不得先按它写代码。

### 客户端装配修复（2026-11-23）

这三处是真实宿主上会「装了但不显示 / 点了没反应」的坑，已修，改动须保留：

1. **字典 disposer 必须被 `ctx.effect` 持有**：一个命名空间每种语言至多一份字典；上一次激活（HMR、实时补丁、重新启用）留下的注册会让下一次 `register` 抛 `already has locale`，而它发生在 `apply` 第一行，结果是「装上了但什么都不显示」。`registerPluginLocale` 返回的 disposer 因此由 `ctx.effect` 收回，卸载时摘掉。
2. **可选服务经 `ctx.get()` 读取**：`ctx.sessions` / `ctx.conversation` 是 cordis 的 inject 守卫，未声明进 `inject` 的属性读取会抛 `cannot get property ... without inject`，`?.` 也救不了（读取先于可选链）。这两个面经 `ctx.get(name)` 取，拿不到就退到回焦 DOM 兜底，页面照常启动。
3. **「浮层外点击即关」排除触发按钮自身**：真实指针点击时，按钮 `onClick` 里的开合让 React 同步冲刷被动 effect，document 上的外点监听在同一个 click 仍在冒泡时装好，随后被这个 click 自己命中——先开后关，用户看到「点了没反应」。外点判定因此同时排除浮层与触发按钮的 `composedPath()`。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
|-------|------------------|-----------------|-------|
| Client UI | React（宿主版本） | 面板、按钮、设置卡、剪藏浮标 | 不引入 UI 库；样式用 CSS Modules |
| Client 服务 | `ctx.slots` / `ctx.locale` / `ctx.configForms` | 槽注册、双语字典、配置快照 | 全部按可选注入 fail-open |
| Host 业务 | TypeScript（包内 `behaviors/`） | 词库 CRUD、原子写 | 零第三方依赖 |
| Host 路由 | `ctx.webServer.register` + shared helper | loopback 围栏、JSON body、错误信封 | 注册点先例 `dsh-git-worktree/src/index.ts:255`；client 用同源相对路径 `fetch`（`worktree-api.ts:36-37`） |
| 数据 | 单 JSON 文件 `~/.dsh/prompt-hub/prompts.json` | 词库持久化 | `.tmp-<pid>` 写入 + `rename` 原子替换（先例 `dsh-git-worktree/src/behaviors/manager.ts:202-228`） |

## File Structure Plan

### Directory Structure

```
packages/dsh-prompt-hub/
├── package.json            # 包元数据、dsh 字段、lockstep 版本
├── tsconfig.json           # 继承根 tsconfig.base.json
├── tsconfig.build.json
├── tsdown.config.ts        # 复用根 scripts/lib 共享工厂
├── vitest.config.ts        # 同上
├── cordis.patch.yml        # profile 条目 id（configForms 命名空间）
├── .gitignore              # dist / 临时文件
├── README.md
├── src/
│   ├── index.ts            # host 装配：Config 再导出 + 注册 routes/服务
│   ├── version.ts          # 版本常量（lockstep 点位之一）
│   ├── shared/
│   │   ├── config.ts       # ConfigValues / CONFIG_DEFAULTS / Config（值面，零 IO）
│   │   ├── protocol.ts     # 路由 DTO、错误码、请求/响应信封
│   │   └── prompt-entry.ts # PromptEntry 类型、归一与校验纯函数、限制常量
│   ├── behaviors/
│   │   ├── config.ts       # schemastery schema（.volatile()）
│   │   ├── store.ts        # JSON 读/写/原子替换/损坏降级（唯一碰文件系统的地方）
│   │   └── prompt-service.ts   # 列表/新增/更新/删除编排（不碰 IO 实现细节）
│   ├── routes/
│   │   ├── index.ts        # makeRoutes(deps)：注册各端点
│   │   ├── prompts.ts      # GET/POST/PATCH/DELETE
│   │   └── shared/route-face.ts  # 守卫流水线与错误信封（该子目录不设 index.ts）
│   └── client/
│       ├── index.ts            # inject + 字典注册 + 槽注册（一个按钮、剪藏浮标、设置卡）
│       ├── i18n/index.ts       # zh/en 字典、NS 常量与键类型（唯一文案源）
│       ├── contracts/css-modules.d.ts
│       ├── behaviors/          # 非渲染逻辑：取数、定位测量、面板状态
│       │   ├── api.ts          # 同源相对路径 fetch 适配 + 错误归一
│       │   ├── panel-anchor.ts # composer 卡片实测矩形与订阅（ResizeObserver）
│       │   └── panel-state.ts  # 面板开合/筛选/编辑态与词库快照的极小订阅（client 只此一份，权威仍在 host store）
│       ├── panels/             # 会话内浮标与挂载面
│       │   ├── prompt-hub-panel.tsx         # 浮层本体：搜索、标签、单行条目、两种空态、删除弹窗
│       │   ├── prompt-hub-panel.module.css
│       │   ├── entry-form.tsx               # 新增/编辑表单
│       │   ├── entry-form.module.css
│       │   ├── prompt-hub-launcher.tsx      # conversation.input.left：开面板
│       │   ├── prompt-hub-launcher.module.css
│       │   ├── clip-action.ts               # 选区判定与监听（纯函数模块，原生选区路径）
│       │   ├── clip-action-capture.ts       # 建档载荷组装（标题预填、码点截断、source 写入）
│       │   ├── clip-action-toast.tsx        # 剪藏成功/截断提示面
│       │   ├── clip-action-toast.module.css
│       │   └── filter.ts                    # 关键词 + 标签过滤纯函数
│       └── settings/
│           ├── register.ts
│           ├── switches.ts                  # 按钮开关的订阅与重同步
│           ├── prompt-hub-settings-card.tsx
│           └── prompt-hub-settings-card.module.css
├── tests/                  # 镜像 src/
│   ├── shared/prompt-entry.spec.ts
│   ├── behaviors/{config,store,prompt-service}.spec.ts
│   ├── routes/prompts.spec.ts
│   ├── client/index.spec.ts
│   ├── client/behaviors/{api,panel-anchor,panel-state}.spec.ts
│   ├── client/panels/filter.spec.ts
│   ├── client/panels/prompt-hub-panel.spec.tsx
│   ├── client/panels/entry-form.spec.tsx
│   ├── client/panels/prompt-hub-launcher.spec.tsx
│   ├── client/panels/clip-action.spec.ts
│   ├── client/panels/clip-action.spec.tsx
│   ├── client/i18n/locales.spec.ts
│   ├── client/settings/prompt-hub-settings-card.spec.tsx
│   ├── faces-layout.spec.ts
│   ├── version.spec.ts
│   └── smoke.spec.ts
└── (docs/limits/prompt-hub.md 在仓库根 docs/ 下)
```

> 落点遵循 `R-2-CM-PKG-3`：`src/client/` 二级目录只取落点表内的 `panels/` / `behaviors/` / `i18n/` / `contracts/` / `settings/`，根只留 `index.ts`，组件与同名 `.module.css` 在面目录下平铺。落点表没有「槽按钮」目录，composer 按钮与剪藏浮标都属会话内浮标/挂载面，故与面板同落 `panels/`（本面不含配置写入面，写入只在 `settings/`）。
> 必备文件集按 `R-2-CM-PKG-2` 取七个：`package.json`、`README.md`、`cordis.patch.yml`、`tsconfig.json`、`tsconfig.build.json`、`tsdown.config.ts`、`vitest.config.ts`。

### Modified Files

- `docs/limits/prompt-hub.md` — 新建，按既有 `docs/limits/<pkg>.md` 形态记版本 lockstep 与包约束点位（`R-2-CM-PKG-4` 要求与包同批更新）。
- 根 `README.md` — 包清单表新增 `dsh-prompt-hub` 一行（`R-2-CM-PKG-4` 的另一处同批更新）；以**包名锚点**（如 `dsh-ui-plus` 所在行）定位插入，不写行号；该插入单独提交，且早于 `20261113-open-in-editor-decouple` / `20261113-ui-plus-session-info` 两份 spec 的 README 行改动，避免撞行。
- `packages/dsh-plugin-shared/src/client/contracts/slot-names.ts` — 新增两条槽名常量（文件头「9 条」计数改 11）。
- `packages/dsh-plugin-shared/src/client/index.ts` — 官方槽名再导出块补齐两条。
- `packages/dsh-plugin-shared/tests/` 的槽名钉值 spec — 同步新增两条与计数断言。
- `packages/dsh-plugin-shared/src/client/behaviors/plugins-settings-seat.ts` — `PLUGINS_SETTINGS_CARD_ORDER` 增 `prompt-hub` 一行（设置卡席位，见 Out of Boundary 的例外口径）。
- `packages/dsh-plugin-shared/tests/client/behaviors/plugins-settings-seat.spec.ts` — 席位表钉值同步。
- `pnpm-lock.yaml` — 新包加入 workspace 后由 `pnpm install` 生成/更新，不手改；`pnpm-workspace.yaml` 已覆盖 `packages/*`，不需改。
- `docs/todo/20261113-路由面门禁落差.md` — 记录 `check:repo` 的 `faces` 段对工厂装配式路由无判别力、`R-1-HS-ROUTE-3` 的 loopback-first lint 规则未落地（3.2 发现，属票外待办）。

## System Flows

```mermaid
sequenceDiagram
    participant U as User
    participant B as PromptButton
    participant A as PanelAnchor
    participant P as PromptHubPanel
    participant API as ClientApi
    participant R as Routes
    participant IA as InputActions
    U->>B: click
    B->>A: measure composer card
    B->>P: open with anchor rect
    P->>API: list prompts
    API->>R: GET prompts
    R-->>API: entries
    API-->>P: entries
    U->>P: click insert
    P->>IA: captureInsertion + insertText
    IA-->>P: accepted or false
    P->>B: close
```

流程决策：面板打开时**先**渲染骨架再取列表（避免空窗）；`insertText` 返回 `false`（草稿已被改动或编辑器锁在提交相）时，重取一次 span 再试一次，仍失败则回落到 `setDraft(现有 + '\n' + 文本)` 并提示已改为整段写入。

```mermaid
sequenceDiagram
    participant U as User
    participant D as Document Selection
    participant C as ClipAction
    participant API as ClientApi
    U->>D: select text in chat
    D->>C: selectionchange with rect
    C->>C: render floating chip near rect
    U->>C: click clip
    C->>API: POST create with body and source
    API-->>C: saved entry
    C->>D: clear ranges and hide chip
```

流程决策：`hasSelection === false` 时直接不打开 surface（需求 5.2）；`readText()` 为空同样不打开；保存成功后只 toast，不打开词库面板（需求 5.4）。

## Requirements Traceability

| 需求 | 概要 | 组件 | 接口 | 流程 |
|-------------|---------|------------|------------|-------|
| 1.1, 1.2, 1.3 | 同宽、贴上沿、内部滚动 | `PromptButton`、`PromptHubPanel`、`PanelAnchor` | `PanelAnchor.rect()` 订阅 | 开面板时序 |
| 1.4, 1.5, 1.6 | 焦点循环、关闭语义、dialog 语义 | `PromptHubPanel` | 内部焦点管理 + portal | 开面板时序 |
| 2.1, 2.2, 2.3, 2.4, 2.5 | 关键词/标签过滤、交集、空态、引导态 | `PromptHubPanel`、`filter.ts` | `filterEntries(entries, query, tags)` | — |
| 3.1, 3.2, 3.3, 3.4, 3.5 | 插入/覆盖/相邻语义 | `PromptHubPanel`（内含草稿写入封装） | `InputActions.captureInsertion/insertText/setDraft` | 开面板时序 |
| 4.1, 4.2, 4.3, 4.4, 4.5, 4.6 | 条目新增/编辑/删除（含删除弹窗）/标签约束/标题兜底 | `EntryForm`、`PromptHubPanel`、`PromptService`、`prompt-entry.ts` | `normalizeEntry`、路由 CRUD | — |
| 5.1, 5.2, 5.3, 5.4, 5.5 | 剪藏、无选区、来源标记、toast、截断 | `ClipAction` | `document.getSelection` + `[data-conversation-scroll]` 判定 | 剪藏时序 |
| 6（已移除，2026-11-23） | AI 润色整面下线，验收标准只作历史记录 | — | — | 不再有实现与流程 |
| 7.1, 7.2, 7.3, 7.4, 7.5 | 一项配置、实时挂摘、默认态单一真源 | `SettingsCard`、`shared/config.ts`、`behaviors/config.ts` | `configForms.get(entryId)` | — |
| 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7 | JSON 单文件、不碰 SQLite、缺文件、损坏、原子写、写失败、client 不碰 FS | `PromptStore`、`Routes` | `readDoc` / `writeDoc` / 错误码 | — |
| 9.1, 9.2, 9.3, 9.4 | 与上游并存、不拦键盘、无侧边栏、双语 | `PromptButton`、`i18n` | 槽 `order` + 字典 | — |

## Components and Interfaces

| 组件 | 领域/分层 | 意图 | 覆盖需求 | 关键依赖（P0/P1） | 契约 |
|-----------|--------------|--------|--------------|--------------------------|-----------|
| PromptStore | Host 数据 | JSON 词库唯一读写点 | 8.1, 8.2, 8.3, 8.4, 8.5, 8.6 | `node:fs`（P0） | Service |
| PromptService | Host 业务 | CRUD 编排与校验 | 4.1, 4.2, 4.3, 4.4, 4.5, 4.6 | PromptStore（P0）、prompt-entry（P0） | Service |
| Routes | Host 接口 | 守卫 + 分派 + 信封 | 8.7, 4.1, 4.2, 4.3, 4.4, 5.1 | shared helper（P0） | API |
| PanelAnchor | Client DOM | composer 实测矩形与订阅 | 1.2, 1.3 | `[data-composer-card]`（P0） | State |
| PromptHubPanel | Client UI | 浮层渲染与交互 | 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 2.1, 2.2, 2.3, 2.4, 2.5, 3.1, 3.2, 3.3, 3.4, 3.5, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6 | PanelAnchor（P0）、api（P0）、输入面 focus（P0） | — |
| PromptButton | Client UI | 槽按钮与开关挂摘 | 3.1, 7.2, 7.3, 7.4, 9.1 | `inputActions`（P0）、configForms（P1） | — |
| ClipAction | Client UI | 选区剪藏（原生选区主路径） | 5.1, 5.2, 5.3, 5.4, 5.5 | `document.getSelection`（P0）、api（P0） | State |
| SettingsCard | Client UI | 一项配置 | 7.1, 7.2, 7.3, 7.4, 7.5 | configForms（P0） | — |

> 组件与文件的对应（消除孤立组件）：`PromptStore` → `src/behaviors/store.ts`；`PromptService` → `src/behaviors/prompt-service.ts`；`Routes` → `src/routes/{index,prompts}.ts`；`PanelAnchor` → `src/client/behaviors/panel-anchor.ts`；`panel-state` → `src/client/behaviors/panel-state.ts`；`api` → `src/client/behaviors/api.ts`；`PromptHubPanel` → `src/client/components/panels/prompt-hub-panel.tsx`；`EntryForm` → `src/client/components/panels/entry-form.tsx`；`PromptButton` → `src/client/components/panels/prompt-hub-launcher.tsx`；`ClipAction` → `src/client/components/panels/{clip-action.ts,clip-action-capture.ts,clip-action-toast.tsx}`；`filter` → `src/client/components/panels/filter.ts`；`SettingsCard` → `src/client/components/settings/prompt-hub-settings-card.tsx`；字典 → `src/client/i18n/index.ts`。

### Host / Data

#### PromptStore

| 字段 | 细节 |
|-------|--------|
| Intent | 词库 JSON 文档的唯一读写点，含原子写与损坏降级 |
| Requirements | 8.1, 8.2, 8.3, 8.4, 8.5, 8.6 |

**Responsibilities & Constraints**
- 负责目录解析（`~/.dsh/prompt-hub/`）、文档读取、原子替换写入、损坏检测与只读降级；不承担业务规则（标题/标签校验在 `prompt-entry.ts`，编排在 `PromptService`）。
- 不变量：任一时刻磁盘上只存在「完整旧文档」或「完整新文档」，不存在半截文件；损坏文件永不覆盖，只在同目录写一份 `.corrupt-<timestamp>` 旁注提示时**不**写入（保持只读，交用户修复）。

**Dependencies**
- 入向：PromptService — CRUD 调用（P0）
- 外部：`node:fs`（`mkdir` / `readFile` / `writeFile` / `rename`）— P0

**Contracts**：Service [x] / API [ ] / Event [ ] / Batch [ ] / State [ ]

##### Service Interface
```typescript
type StoreLoadResult =
  | { readonly kind: 'ok'; readonly entries: readonly PromptEntry[] }
  | { readonly kind: 'missing'; readonly entries: readonly PromptEntry[]; readonly path: string }
  | { readonly kind: 'corrupt'; readonly entries: readonly PromptEntry[]; readonly path: string }

interface PromptStore {
  /** 解析数据文件绝对路径（目录不存在不创建）。 */
  readonly filePath: string
  /** 读取文档；永不抛错，缺文件与损坏都降级为空列表 + 分类。 */
  load(): Promise<StoreLoadResult>
  /** 原子替换整份文档：临时文件写入 → fsync → rename。失败抛 StoreWriteError。 */
  save(entries: readonly PromptEntry[]): Promise<void>
}
```
- 前置条件：`entries` 已通过 `normalizeEntry` 校验。
- 后置条件：`save` 成功返回后，`load()` 必读取到同一份内容。
- 不变量：`corrupt` / `missing` 分类下**不写文件**（除非用户执行新增：此时以空列表为基线，且原文件已在前一步改名保留）。

**Implementation Notes**
- 集成：host 装配期单例化，注入 `PromptService` 与 `Routes`。
- 校验：写入前 `JSON.stringify` 结构化；读取后逐条过 `normalizeEntry`，非法条目丢弃并计数（不整体判损坏）。
- 风险：并发写（两个会话同插）——用进程内写队列串行化（单进程插件足够，不引入文件锁）。
- 与既有先例的有意偏离：`dsh-git-worktree` 的 manifest 读取在损坏时抛 `MANIFEST_CORRUPT`、不做伪降级；本设计按需求 8.4 要求「保留原文件 + 空库可读态」，故 `load()` 永不抛错，分类经返回值表达。

#### PromptService

| 字段 | 细节 |
|-------|--------|
| Intent | 词库 CRUD 与列表排序的业务编排 |
| Requirements | 4.1, 4.2, 4.3, 4.4, 4.5, 4.6 |

**Responsibilities & Constraints**
- 不变量：`id` 创建后不变；`updatedAt` 单调不减；列表按 `updatedAt` 降序返回；标签去重后保序。
- 边界：不做 HTTP 解析、不碰文件系统。

**Contracts**：Service [x]

##### Service Interface
```typescript
interface PromptService {
  list(): Promise<readonly PromptEntry[]>
  create(input: PromptDraft): Promise<CreateResult>   // CreateResult = { ok: true; entry } | { ok: false; error: PromptError }
  update(id: string, patch: PromptPatch): Promise<UpdateResult>
  remove(id: string): Promise<RemoveResult>
}
```
- 前置条件：`PromptDraft` 的最小合法性（标题或正文非空、标签上限）由 `normalizeEntry` 判定。
- 后置条件：成功的写操作已落盘（`save` 返回后才回 `ok`）。
- 不变量：删除不产生回收站记录，不可恢复（需求 4.4）。

### Host / Interface

#### Routes

**Contracts**：API [x]

| 方法 | 端点 | 请求 | 响应 | 错误 |
|--------|----------|---------|----------|--------|
| GET | `/api/dsh-prompt-hub/prompts` | — | `{ entries, degraded?: 'missing' \| 'corrupt', path?: string }` | 403, 500 |
| POST | `/api/dsh-prompt-hub/prompts` | `{ title?, body, tags?, source? }` | `{ entry }` | 400, 500 |
| PATCH | `/api/dsh-prompt-hub/prompts/:id` | `{ title?, body?, tags? }` | `{ entry }` | 400, 404, 500 |
| DELETE | `/api/dsh-prompt-hub/prompts/:id` | — | `{ removed: true }` | 404, 500 |

- 只有两条注册：集合端点（`exact /prompts`，承接 `GET` / `POST`）与单条端点（`prefix /prompts`，承接 `PATCH` / `DELETE :id`）；顺序固定为集合在前、单条在后，否则集合请求会被 prefix 抢走。
- 守卫流水线与 `dsh-git-worktree/src/routes/shared/route-face.ts` 一致：loopback 围栏（非本机 403）→ JSON body 形状校验（400）→ 业务（404/500）→ 响应；错误信封 `{ error: { code, detail? } }`，`detail` 只带结构化字段。
- 前缀按 `R-1-HS-ROUTE-2` 取 `/api/dsh-prompt-hub/<action>`，`as const` 常量集中在 `shared/protocol.ts`；handler 与 client 一律引用常量，不出现路径字面量（`check:repo` 的 `routes` 段期望零命中）。
- 润色端点（`POST /polish`）与 provider 枚举端点（`GET /providers`）随润色面整体移除，不再注册。

### Client

#### PanelAnchor

| 字段 | 细节 |
|-------|--------|
| Intent | 提供 composer 卡片的实测矩形并订阅其变化 |
| Requirements | 1.2, 1.3 |

##### Service Interface
```typescript
interface PanelAnchorRect {
  readonly left: number
  readonly width: number
  readonly top: number      // composer card 上边缘（面板底边据此上移 8px）
  readonly source: 'measured' | 'css-var'   // 显式降级标记：实测 / 按 CSS 变量计算
}

interface PanelAnchorApi {
  /** 读当前矩形；节点缺失时按降级链取值，全失败返回 null。 */
  measure(): PanelAnchorRect | null
  /** 订阅尺寸/位置变化（ResizeObserver + window resize/scroll），返回退订函数。 */
  subscribe(listener: (rect: PanelAnchorRect | null) => void): () => void
}
```
- 降级链：`[data-composer-card]` 实测 → `--dsh-composer-card-max-width` 与 `--dsh-chat-content-width` 计算（`min(var, viewportWidth - 32)`）→ `null`（此时面板按聊天内容区宽度渲染并附 `max-width`）。
- 不变量：只读 DOM，不写 DOM；不引入全局常量表。

**Implementation Notes**
- 集成：`PromptButton` 持有一个 anchor 实例并传给面板；`subscribe` 在面板卸载时退订。
- 校验：`ResizeObserver` 不存在时退化为 `resize` 监听（jsdom 测试用假实现）。
- 风险：docked composer 的滚动容器变化需要 `scroll` 监听（capture 阶段），否则面板位置滞后。

#### PromptHubPanel

**Responsibilities & Constraints**
- 渲染于 `document.body` 的 portal（宿主 slot 契约明确要求 fixed 浮层 portal 到 body，见 `contract/slots.ts:303` 段注释）；`role="dialog"` + `aria-modal="false"` + 可读名称。
- 内部状态（搜索词、选中标签、编辑中的条目、词库快照与降级标记）由 `panel-state.ts` 持有，与按钮共享开合状态；条目数据的权威仍在 host 侧 store，client 只持与面板同源的一份快照，降级态与条目同源判定，不在两处各判。
- 键盘：Esc 关闭并回焦输入框；Tab/Shift+Tab 在面板内循环；打开时焦点落搜索框。
- **条目单行布局**：一条条目只占一行——标题在左（`flex: 1`、`min-width: 0`、超长省略号），标签 chip 与四个动作贴右；动作顺序固定为**插入 / 覆盖 / 编辑 / 删除**，整组右对齐。删除排在最右、用告警色，并与前三格多留一段间距（降低误点）。
- **删除弹窗**：确认是浮层内的一层弹窗（铺满浮层的遮罩 + 居中小卡片，挂在浮层上而不是条目行里）。默认焦点落「取消」；Esc 先收弹窗、再收浮层；点遮罩等同取消；取消 / 确认后焦点回到那一行的删除按钮。删除确认与覆盖确认互斥（同一条目上不同时展开两条）。
- **「新建」位置随词库状态走**：词库零条时「新建」在空态块里居中（含「数据文件尚未创建」的降级引导态，此时它是唯一入口）；有条目时回到列表上方的工具栏。两处不同时出现。

**Implementation Notes**
- 集成：只通过 `client/behaviors/api.ts` 读写数据；草稿动作只经 `inputActions`。
- 校验：`filter.ts` 为纯函数（关键词大小写不敏感包含、标签 AND、交集），单独单测。
- 风险：条目量大时渲染成本——用 `useDeferredValue` 级别的输入节流（不引依赖），不做虚拟滚动。
- 外点关闭：document 冒泡阶段的点击判定用 `composedPath()`，同时排除浮层与触发按钮；这两条是真实指针下「点了没反应」的修复（见「客户端装配修复」第 3 条）。

#### PromptButton

- 注册：`conversation.input.left`，`id` 为 `prompt-hub`，`order` 为 **12**（上游两个按钮占 10 / 11，错开且留出后续插件位）。
- props：`SessionStandardProps`（`sessionId` / `inputActions` / `useInput`）+ locale `t`；按钮可见性由配置开关决定——开关关闭时**不注册**该槽位（`ctx.effect` + 设置面订阅重同步），实现「立即移除、无需刷新」（需求 7.2–7.4）。
- 关闭浮层后回焦输入框：宿主面 `focus` 可调则用之，否则回落到 composer 内输入元素的 DOM `focus()`（见 Allowed Dependencies 的回焦降级）。

#### ClipAction（选中文本剪藏）

| 字段 | 细节 |
|-------|--------|
| Intent | 把聊天里选中的文字一键存为提示词，带来源标记 |
| Requirements | 5.1, 5.2, 5.3, 5.4, 5.5 |

**Responsibilities & Constraints**
- 主路径：监听 `document` 的 `selectionchange`，用 `[data-conversation-scroll]` 判根，排除 `[data-composer-seat]`（宿主真实标记；早期稿写的 `[data-conversation-seat]` 在宿主零命中）、composer 容器与插件自身 portal 节点；选区非空时在选区矩形旁渲染浮标（`panels/clip-action.ts`，判定/监听为纯函数模块，portal 到 body 的渲染面随后续票补齐）。
- 不变量：无选区时浮标不出现（需求 5.2）；取到的文本一律 trim 后为空即视为无选区；保存成功后清选区并关浮标（需求 5.4）。

**Dependencies**
- 入向：`client/behaviors/api.ts` — 建条目（P0）
- 外部：`document.getSelection` / `selectionchange`（P0）

**Contracts**：State [x]

##### State Management
- 状态模型：`{ rect, text, role } | null`，由 `selectionchange` + `scroll`（capture）驱动重算。
- 并发策略：浮标为纯 UI，无写竞争；同一选区的重复保存由 inflight 去重守住（`disabled` 只表达进行中，不是唯一判据）。

**Implementation Notes**
- 待验证的提升路径：`ConversationInteractionRegistry.register`（`conversation/interaction-registry.ts:15`）与 `conversation.chat.text-interaction` 渲染位（`ChatView.tsx:288`）存在，但该服务对插件是否可见未获证；获证后改用宿主手势并删除 `selectionchange` 监听。
- 截断：文本超过 8000 字符截前 8000 并提示（需求 5.5；上游为 2000）。
- 风险：角色判定依赖宿主消息容器结构，判定不可得时只写 `capturedAt`，不伪造 `role`。

#### SettingsCard

- 只有一行：「提示词」按钮开关。用共享 `SettingRow` + 官方 `Switch`（`ToggleRow` 只是 `dsh-open-in-editor` 的包内形态，不是共享件）。
- 实时写入：单段字段 `commit('promptButtonEnabled', next)`；同值不发写（共享壳比较快照叶子后短路）。
- 默认值取 `CONFIG_DEFAULTS`，卡内不复制字面量（需求 7.4 / 7.5）。

## Data Models

### Domain Model

- 聚合根：`PromptLibrary`（整份文档）。实体：`PromptEntry`。值对象：`PromptTag`（去空白、≤24 字符）、`PromptSource`。
- 不变量：条目集合内 `id` 唯一；`title` 可为空（显示兜底在 UI 层，需求 4.6）；`body` 非空；`tags` ≤10 且去重；`updatedAt ≥ createdAt`。

### Logical Data Model

```typescript
interface PromptEntry {
  readonly id: string                 // crypto.randomUUID() 生成的稳定标识
  readonly title: string              // 可为空串；≤200 字符
  readonly body: string               // 非空；≤20000 字符
  readonly tags: readonly string[]    // ≤10，每个 ≤24 字符，去重保序
  readonly source?: { readonly role?: 'user' | 'assistant'; readonly capturedAt: string }
  readonly createdAt: string          // ISO 8601
  readonly updatedAt: string          // ISO 8601
}
```

### Physical Data Model

```jsonc
// ~/.dsh/prompt-hub/prompts.json
{ "version": 1, "entries": [ /* PromptEntry[] */ ] }
```

- `version` 为文档级升版位：未知版本按 `corrupt` 降级（不猜测、不迁移），并在响应里带 `path`。
- 目录与文件名固定；不与上游 `~/.dsh/prompt-library/` 共享任何路径（需求 8.1、8.2）。

### Data Contracts & Integration

- 路由 DTO 只剩词库：`ListPromptsResponse` / `CreatePromptRequest` / `UpdatePromptRequest` / `PromptEntryResponse` / `DeletePromptResponse`（`shared/protocol.ts`）。传输形态与 `PromptEntry` 一致（不另设镜像类型），只多一个列表响应的 `degraded` 分类字段；`detail` 字段只放结构化数据（如 `{ field: 'tags', reason: 'too-many' }`）。
- 错误码是封闭联合 + 满键状态表：`loopback-denied` / `body-invalid` / `invalid-entry` / `not-found` / `store-write-failed` / `network` / `unknown` 七个，外加守卫流水线的兜底码 `internal`（共 8 个键，编译期缺键报错）。只由模型调用产生的 `empty-draft` / `model-unavailable` / `auth` / `rate-limited` / `timeout` 五个码随润色面一并删除；client 失败族里的 `unavailable` 也不再存在。

## Error Handling

### Error Strategy

- 缺文件 → `missing`：空列表 + 引导态（需求 8.3）。
- 损坏 → `corrupt`：空列表 + 只读提示带 `path`，不覆盖原文件（需求 8.4）。
- 写失败 → 路由 500 `store-write-failed`，client 保留编辑内容并就地报错（需求 8.6）。
- 取数失败 → client 合成 `network`（502 语义），面板显示「读取失败」的可读原因，不伪装成空词库。
- 非本机请求 → 403 `loopback-denied`；body 形状错 → 400 `body-invalid`；条目校验失败 → 400 `invalid-entry`。
- 未预期异常 → 500 `internal`；异常原文既不进响应也不进日志，日志只记错误码与阶段。

| 错误码 | HTTP | 触发 |
|--------|------|------|
| `loopback-denied` | 403 | 非本机请求被信任围栏拒绝 |
| `body-invalid` | 400 | 请求体不是合法 JSON 或形状不符 |
| `invalid-entry` | 400 | 条目未通过 `normalizeEntry` 校验 |
| `not-found` | 404 | `PATCH` / `DELETE` 的 id 不存在 |
| `store-write-failed` | 500 | 原子写失败（磁盘满、权限不足等） |
| `network` | 502 | client 侧合成的取数失败（服务不可达） |
| `unknown` | 500 | client 侧未归类的失败 |
| `internal` | 500 | 守卫流水线捕获的未预期异常 |

### Monitoring

不新增监控面；错误码经路由信封返回、client 侧只渲染文案。日志只在 host 侧记**错误码与阶段**，不记用户正文。

## Testing Strategy

- **单元（`tests/shared/prompt-entry.spec.ts`）**：`normalizeEntry` 的标签上限/去重/修剪、空标题允许、空正文拒绝、超长截断；`version` 升版文档被判 `corrupt`。
- **单元（`tests/behaviors/store.spec.ts`）**：临时目录下的缺文件降级、损坏降级（保留原文件）、原子写（写后 `load` 一致）、写失败（目录只读）返回错误而不抛到调用方。
- **单元（`tests/behaviors/prompt-service.spec.ts`）**：列表排序、新增进首位、更新刷新时间、删除不可恢复。
- **单元（`tests/routes/prompts.spec.ts`）**：非 loopback 403；body 形状错 400；未知 id 404；创建/更新/删除的端到端承载（假 store）；两条端点（`exact` 集合、`prefix` 单条）都在清单里，且清单的相对导入集合恰等于动作文件集合。
- **单元（`tests/client/components/panels/filter.spec.ts`）**：关键词大小写不敏感、标签 AND、交集、空态判定。
- **单元（`tests/client/behaviors/panel-anchor.spec.ts`）**：有 `[data-composer-card]` 时返回实测矩形；节点缺失回落 CSS 变量；`ResizeObserver` 缺失时退化为 `resize`；`subscribe` 退订不再回调。
- **组件（`tests/client/components/panels/prompt-hub-panel.spec.tsx`）**：portal 目标为 body、宽度取锚定值、`role="dialog"` 与可读名称；Esc/外点/二次点击三条关闭路径均不改草稿；插入/覆盖的追加、替换、CAS 失败回落与取消。
- **组件（`tests/client/components/panels/prompt-hub-panel.spec.tsx`）— 条目行与删除弹窗**：动作顺序固定为插入 / 覆盖 / 编辑 / 删除、删除在末位；删除确认是浮层内的一层 `role="dialog"` + 遮罩，不落在条目行内；默认焦点在「取消」；Esc 只收弹窗不关浮层；点遮罩等同取消；词库零条时「新建」只出现一次且属于空态块（含缺文件降级块），有条目时回到工具栏。
- **组件（`tests/client/components/panels/entry-form.spec.tsx`）**：标题/正文为空禁存、删除二次确认、标签上限与去重拒绝、`source` 只读展示。
- **组件（`tests/client/components/panels/prompt-hub-launcher.spec.tsx`）**：注册元数据（name/id/order=12）与点击开合。
- **组件（`tests/client/components/panels/clip-action.spec.ts` / `.spec.tsx`）**：根内选中出浮标、composer 内不出、空选区不出；建档载荷含 `source`、截断提示、清选区。
- **单元（`tests/client/index.spec.ts`）**：开关切换时按钮注册/注销各一次、槽位数量随之变化；可选服务缺席时仍能装配（回焦走 DOM 兜底）。
- **组件（`tests/client/components/settings/prompt-hub-settings-card.spec.tsx`）**：只有一行「提示词」按钮开关；卡里没有下拉选择、没有任何 provider / model 键；改动触发一次实时写入、同值不发写；默认值来自 `CONFIG_DEFAULTS`。
- **证据落盘**：每张票的用例输出落 `task-back/impl-<票号>.log`（首行 `RC` 与失败清单、末行退出码），特性级证据统一落 `task-back/validate-full.md`，三个验证环节读同一份，不各跑一次。
- **单元（`tests/client/i18n/locales.spec.ts`）**：zh/en 键集双向完整（`satisfies Record<Key, string>` 编译期 + 运行期键集比较）；字典里不再有润色分区与设置卡的模型相关键。
- **E2E 级（宿主不可用于单测的路径，标为人工验证项）**：面板同宽贴合（1.1、1.2）、焦点循环与 Esc（1.4、1.5）、选中文本剪藏（5.1）、按钮实时挂摘（7.2–7.4）、与上游并存不重叠（9.1）。

## Security Considerations

- 所有路由走信任围栏（复用 `isTrustedRequest`），非本机请求 403。
- 数据文件只存用户自写提示词，不含凭据与模型配置；文件权限沿用宿主默认（不额外收紧，不写入敏感信息）。
- 剪藏文本来自用户选区，属用户自己的内容，不解析、不执行、不做外发。

## Performance & Scalability

- 面板打开时的列表拉取为一次性，条目量级按「数百条」设计；过滤在 client 侧对已取列表做纯函数筛选，不发请求。
- `PanelAnchor` 的测量用 `requestAnimationFrame` 合并同一帧内的多次回调，避免滚动期每像素重排。
- 条目单行渲染、标签行自身裁切，避免每条占多行导致列表拉长。

## Open Questions / Risks

1. **润色调用面不再存在（已归档）**：原风险「`LlmRuntime` 的单轮调用面待验证」随润色面整体移除而失效——本包不再调 `ctx.llm`，也不再有模型解析、超时与错误码映射；相关 spike 结论只作历史记录，不构成当前实现约束。
2. **剪藏宿主注册面待验证**：`ConversationInteractionRegistry.register`（`conversation/interaction-registry.ts:15`）与 `conversation.chat.text-interaction` 渲染位（`ChatView.tsx:288`）均存在，但注册表由 `UiConversation` 装配持有（`conversation/assembly.ts:213`），对插件是否可见未获证。未获证前一律走原生选区主路径；获证后切换为宿主手势。
3. **上游 order 实际值**：上游为 10 / 11（其报告已核对代码），本包只有一个按钮、取 12；实现期以并存实测确认无重叠。
4. **来源角色判定**：`TextInteractionRequest` 不带消息角色，`source.role` 若无法从 surface 上下文取得则省略该字段（可选项），不伪造。
