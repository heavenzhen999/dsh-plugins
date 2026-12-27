# 宿主能力面调研 · dsh-prompt-hub

- 调研日期：2026-11-13
- 宿主实现 checkout：`~/Workspaces/deepseek-harness/`（只读；下称 `H/`）
- 插件仓：`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-a0091012/`（下称 `P/`）
- 方法：read/grep 源码，未运行任何服务、未改任何源码；行号均指当前 checkout 快照。
- 术语：**composer** = 输入区（卡片 + 控制行 + dock）；**seat** = 承载 composer 链的容器。

## 结论摘要

| 项 | 结论 | 一句话 |
|---|---|---|
| A 浮层宽度 | **条件可用** | 无「composer 元素」getter，但有稳定 DOM 锚点（`[data-composer-card]` / `[data-composer-seat]`）+ CSS 变量 `--dsh-composer-card-max-width`，`getBoundingClientRect()` + `ResizeObserver` 可拿到实测宽度；dock 槽的父链是**全列宽**，不能直接当 composer 宽度用。 |
| B 选中文本 | **不可用（无公开 API），可降级** | 宿主只有内部 hook 消费 `selectionchange`，未导出到插件面；降级用 `window.getSelection()` + `closest('[data-conversation-scroll]')` 容器判定 + `InputActions.insertQuote()` 落草稿；持久化走插件自有 host 路由。 |
| C | **可用** | `ctx.llm` = `LlmRuntime`（`listProviders`/`listModels`/`stream`）、`ctx.settings` = `SettingsForms`（`describe`/`update`/`replace`/`mutate`）；凭据日志禁令见 `R-1-HS-CFG-6`。 |

---

## A. 浮层宽度如何取 composer 实测宽度

### A 结论

**条件可用**：没有任何公开 API 返回 composer 元素或它的宽度，但宿主自己就在跨包使用一组稳定 DOM 契约属性（`data-composer-card` / `data-composer-seat` / `data-composer-input`），插件可以走同一条路：锚点 `getBoundingClientRect()` + `ResizeObserver`，宽度值优先读 CSS 变量、实测值兜底。**注意 dock 槽的 DOM 父链宽度不是 composer 宽度**（见 A2）。

### A1. composer 的 DOM 结构与类名

类名是 CSS Modules 哈希，**不可依赖**；可依赖的是宿主自用的 `data-*` 契约属性。

| 锚点 | 位置 | 说明 |
|---|---|---|
| `[data-composer-seat]` | `H/packages/client/ui-conversation/src/client/skeleton/ConversationContent.tsx:185` | composer 链的 seat，全宽容器（`.composerSeat` 无 width，见 `ConversationRoot.module.css:430`） |
| `[data-composer-card]` | `H/packages/client/ui-conversation/src/client/skeleton/InputBar.tsx:462` | 输入卡片本体；`max-width: var(--dsh-composer-card-max-width)`（`InputBar.module.css:44,63`） |
| `[data-composer-input]` | `H/packages/client/ui-conversation/src/client/input/editor/ComposerContentEditable.tsx:46` | 编辑器本体 |
| `[data-composer-dock]` | `H/.../skeleton/InputBar.tsx:596` | 卡片底部 dock（渲染 `conversation.composer.dock` 槽，:598） |
| `[data-composer-overlay]` | `H/.../skeleton/InputBar.tsx:468` | 卡片内 overlay 锚点 |
| `[data-conversation-scroll]` | `H/.../skeleton/ConversationContent.tsx:202` | 滚动体；从它向上是 `.body`（宽度变量声明处） |

父链（Chat 变体）：`.root` > `.body` > `.scrollBody[data-conversation-scroll]` > `.composerSeat[data-composer-seat]` > `.composerStack` > (`[data-slot=conversation.input.dock]` + `[data-slot=conversation.composer.bar]`)，card 在最内层。证据：`ConversationContent.tsx:165-188,190-208`。

**CSS 变量（无 `--composer-width` 之类的单一 token，宽度是链式推导的）**：

| 变量 | 声明 | 含义 |
|---|---|---|
| `--dsh-chat-content-width` | `ConversationRoot.module.css:468-471` | 全列共享内容宽，`clamp(680px, 列宽*0.64, 920px)`，默认退 748 |
| `--dsh-composer-card-max-width` | `:472` | = content + 32px，card 的 cap |
| `--dsh-composer-side-clearance` | `:473` | 16px（窄窗/embedded 8px，`:479-481`） |
| `--dsh-composer-dock-inset` | `:474` | 8px，dock 卡片内缩 |
| `--dsh-composer-stack-gap` | `:422` | 6px，dock 卡片与 card 的节奏 |
| `--dsh-composer-text-max-height` | `:441` | 336px，文本区高度 cap |
| `--dsh-scrollbar-width` | `H/packages/client/ui-theme/src/styles/scrollbar.css:25` | 5px，overlay seat 补偿用（注意：旧笔记写 8px，**读变量、别硬编码**） |

seat 宽度公式见 `ConversationRoot.module.css:604`（hero 变体）与 overlay 补偿 `:576`；这些是**cap**，不是实测宽度。

### A2. 槽位：注册方式与 DOM 位置

- 注册方式：`ctx.slots.inject(name, () => ctx.slots.register({ name, id, order, locale?, inject? }, Component))`；示例 `H/.../skeleton/TodoPanel.tsx:116-117`、`queue/QueueDock.tsx:397-398`；注册实现 `H/packages/client/ui-renderer/src/client/registry.ts:741-746`。
- 槽声明：`conversation.input.dock` / `left` / `right` / `composer.dock` 均为 `{ kind: 'list', scope: 'session' }`（`H/.../contract/slots.ts:305,315,320,325`；`apply.ts:352,472,474,477`）。
- DOM 落点：
  - `conversation.input.dock` 渲染在 `.composerStack` 内、card **之前**（`ConversationContent.tsx:166-171`，`:169` 是渲染点）；
  - `conversation.input.left` / `right` 渲染在 card 内部控制行（`InputBar.tsx:534,540`）；
  - `conversation.composer.dock` 渲染在 card 底部 dock（`InputBar.tsx:596-598`）。
- **槽容器在 DOM 里的形态**：每个槽外包一层 `<Anchor data-slot="<key>" style="display:contents">`（`H/packages/client/ui-renderer/src/client/scoped-slots.tsx:1342-1348`），布局上无盒。因此 **dock 槽内元素的最近布局祖先是 `.composerStack`，宽度 = seat 宽度 = 全列宽**，而不是 card 宽度。
- ref / DOM 节点：注册项没有 `ref` 通道（`registry.ts:741` 只收 options + component），插件只能对**自己 root 元素**持 ref；跨到 composer 只能靠 `closest(...)` + `querySelector(...)`。
- `ResizeObserver` 无共享工具，但宿主多处在用，可直接照抄：`H/.../skeleton/ConversationContent.tsx:50-67`（观察 seat + scroller 写 `--dsh-conversation-viewport-height`）、`H/packages/client/ui-chat/src/client/chat/text-interaction.ts:282-284`。

**跨包先例（说明这套 DOM 契约就是事实标准）**：
- 从消息区找 seat：`text-interaction.ts:53`（`root.closest('[data-conversation-scroll]')?.querySelector('[data-composer-seat]')`）；
- 用 card 作浮层锚点：`H/packages/client/ui-model-selection/src/client/ModelSelect.tsx:663`、`H/packages/client/ui-input-trigger/src/client/MenuView.tsx:86`、`ui-attachment/src/client/drop-events.ts:43`。

### A3. 插件 client API：草稿读写 / composer 元素

- **获取 composer 元素**：**无公开 API（未找到，待验证）**。宿主没有 `getComposerElement()` 之类导出；仅上述 DOM 契约。
- **草稿读写：有公开面**，两条：
  1. 槽组件的公开动作面 `InputActions`（`H/.../contract/input.ts:264-293`，注释明言 "provided to every session-scope slot component"）：`insertQuote(text, summary)` :271、`captureInsertion()` :273、`insertText(text, span)` :280、`setDraft(text)` :282、`persistDraft()` :284、`submit()` :292。
  2. 服务面 `ctx.conversation`（`H/.../client/service.ts:40-71`，服务名注册于 `:185`）：`input: SessionInputResolver`，`for(actx: Context): SessionInput`（`contract/input.ts:228-230`）→ `SessionInput` 的 `insertQuote` / `setDraft` / `notify` / `focus` / `readonly state`（`:185-225`）；另有 `requestDraftInitialization(binding, options)`（`:238`，可预置草稿，`whenDraftExists: 'replace'|'append'|'keep'`）。`ctx.conversation.blocks` 是插件专用的 composer 禁用面（`contract/composer-blocks.ts:10-28`）。
- 状态读取：`InputState.draft / draftRev / phase`（`contract/input.ts:306-326`）。

### A4. 降级方案（推荐落地路径）

1. **主路径**：插件 root ref → `el.closest('[data-composer-seat]')?.querySelector('[data-composer-card]')` 取 card；`getBoundingClientRect().width` 为实测宽度；`ResizeObserver` 观察 card（宽度变化会发生在窗口 resize、侧栏开合、hero/composer 相位切换）。
2. **相位切换**：`data-phase`（`ConversationRoot.module.css:447+.root[data-phase='active']`）与 `data-content-phase`（`ConversationContent.tsx:197`）会换树，seat 可能重建 → observer 需在 slot 组件挂载期重新绑定，或观察 `[data-conversation-scroll]` 作为稳定祖先。
3. **兜底**：读 `getComputedStyle(el).getPropertyValue('--dsh-composer-card-max-width')`（cap 值，不是实测）；再兜底为固定百分比（如容器 92%）。
4. **不要**用 dock 槽元素的父元素宽度当 composer 宽度（它是全列宽，比 card 宽 32~48px）。
5. 多实例风险：页面可能同时存在 hero 与 active 两个 composer 分支（`ConversationContent.tsx:174-188`），`querySelector('[data-composer-card]')` 需限定在 `[data-conversation-scroll]` 或当前 slot 的 `closest('[data-composer-seat]')` 作用域内。

---

## B. 选中文本剪藏的能力面

### B 结论

**不可用（无公开 API）→ 可降级**。宿主存在一套成熟的「消息区文本选择 → 浮动条」实现，但只以内部 React hook 形式存在于 `ui-chat`，未导出到插件上下文；插件需自行 `window.getSelection()` + 容器判定，落草稿用 `InputActions.insertQuote()`，持久化走自有 host 路由。

### B1. 宿主是否有「当前聊天选中文本」的 API

- **未找到（待验证）**：`ctx` 能力表无 selection 相关服务；`window.__DSH_BOOT__` 在 `apps/web/src` 与 `packages/*/src` 中 **grep 无命中**（现有命中只在 `packages/experimental/**` 与测试夹具），故未确认其暴露面，标为「未找到，待验证」。
- 唯一实现是 `H/packages/client/ui-chat/src/client/chat/text-interaction.ts`：
  - 监听 `document.addEventListener('selectionchange', updateSelection)`（`:246`）；
  - 选择读数 `readTextSelection(root, document.getSelection())`（`:231`，与 `:202` 的 `getRangeAt(0).cloneRange()`）；
  - 源元素判定 `closest('[data-text-interaction-source]')`（`:226`），排除 `[data-text-interaction-exclude], button, input, textarea, [contenteditable="true"]`（`:228`）；
  - 对外只导出 `useTextInteraction`（`:89`）与绑定类型（`:12`）——**是 React hook，不是插件 ctx 服务**；插件无法在非该 hook 的树里复用。
- 结论：能力存在、接口不公开。对 spec 的意义：不要在需求里写「复用宿主的选中文本 API」。

### B2. 原生 `window.getSelection()` 降级：可行性与边界

可行性：宿主 Web UI 为常规 React DOM（`text-interaction.ts` 本身就这么做，且 `:282` 用 ResizeObserver 跟踪、`:252` 监听 scroll），同一套事件/坐标系可直接照抄。

边界（按风险排序）：
1. **容器判定必须做**：只接受落在 `closest('[data-conversation-scroll]')` 内、且不在 `[data-composer-card]` / `[data-composer-input]` 内的选区——否则会把用户在自己草稿里的选择、或侧栏文件名选择当成聊天选中文本。
2. **React 重渲染**：消息流重渲染会让 `Range` 失效（`text-interaction.ts:202` 用 `cloneRange()` 快照、`:238` 在选择菜单里再 `cloneRange()`）。降级做法：`selectionchange` 时**当场快照文本**（`selection.toString()`）而非长期持 `Range`；需要高亮时按文本+偏移重定位。
3. **跨 shadow DOM**：宿主组件树未使用 shadow root（未检索到 `attachShadow` 证据，标「未验证」）。若插件把浮层放进 shadow root，`getSelection()` 结果会跨边界截断——禁止。
4. **iframe**：未检索到宿主把对话区放进 iframe 的证据（标「未验证」）；若存在，`window.getSelection()` 只能拿同文档选择，需要 `contentWindow` 转发——当前按不涉及处理。
5. **键盘选择**：`text-interaction.ts:213-222` 处理 Shift 选择与 Escape 取消；降级需同样处理，否则键盘选中不会弹出浮层。
6. **性能**：`selectionchange` 高频，必须节流到 `requestAnimationFrame`（`text-interaction.ts:277-281` 的 schedule 模式）。

### B3. 选中文本落到 host 持久化：通道

- **机制（本仓既有做法）**：插件 client 用 `fetch('/api/<plugin>/<action>', { method: 'POST', body: JSON.stringify(...) })`；host 侧用 `WebRoute` 工厂逐条注册。
  - 客户端调用：`P/packages/dsh-git-worktree/src/client/behaviors/session-lookup.ts:46`、`worktree-api.ts:37,59,88,122,144,188`；
  - 端点常量集中：`P/packages/dsh-git-worktree/src/shared/protocol.ts:11`（`GIT_WORKTREE_API`）；
  - host 注册：`P/packages/dsh-git-worktree/src/routes/index.ts:38-49`（`makeRoutes` 组合 7 条 exact route），组合根 `P/packages/dsh-git-worktree/src/index.ts:36`（`inject = ['tools','commands','subprocess','webServer']`）、`:199-255`（`ctx.effect` 内 `ctx.webServer.register(route)`）。
- **持久化落盘**：宿主没有「剪藏库」类服务；插件需自建存储（插件自己的 host 侧文件/目录），与 `dsh-git-worktree` 同构：client → fetch → host route → 写盘。
- 对 spec 的约束：**路由为 exact match 的 `/api/<plugin>/<action>`**，需与现有插件一致地集中声明端点常量，避免客户端散字符串。

---

## C. 附带结论

### C1. `ctx.llm` / `LlmRuntime`

- 服务：`H/packages/llm/llm/src/index.ts:369` `export class LlmRuntime extends TypertRemoteService`（服务名 `llm`，构造 `:377-379`）。
- 模型列举：
  - `listProviders(): LlmProviderInfo[]` — `:498`
  - `listModels(_provider: string): Promise<readonly LlmModelInfo[]>` — `:275`
  - `providerInfo(provider: string): LlmProviderInfo` — `:229`
  - `listConfigurableProviders()` — `:570`
- 调用：`stream(options: GenerateOptions): AsyncIterable<StreamChunk>` — `:1185`（声明在同文件抽象面 `:206-214`；适配器契约 `:1234`）。**只有流式**，无独立一次性 `chat()`。
- `GenerateOptions`（`H/packages/llm/llm/src/types.ts:564-606`）：`provider` / `model` / `reasoningEffort?` / `messages: RequestMessage[]` / `system?` / `tools?` / `toolHistory?` / `temperature?` / `maxTokens?` / `stop?: string[]` / `signal?: AbortSignal` / `sessionId?` / `purpose?`。
- 错误形态：`LlmError`（`index.ts:109`，`code: BuiltinLlmFailureCode`），另有 `H/packages/llm/llm/src/error.ts`、`adapter-failure.ts`；重试策略 `retry-policy.ts`、`providerRetryPolicy()`（`index.ts:683`）。
- 路由选择：provider 是**已注册的 adapter route key**（`types.ts:231,566`），不是任意字符串——spec 里必须先列举再调用。

### C2. 设置读写与「凭据/模型名不得进日志」

- 设置服务：`ctx.settings` = `SettingsForms extends Service`（`H/packages/settings/settings/src/index.ts:223`，服务名注册 `super(ownerContext, 'settings')` `:231`）。
  - 读：`describe(options?): SettingsDescriptor[]`（`:302`，含 `revision`，写时用于乐观并发）
  - 写：`update(ns, patch, expectedRevision?)` `:348`、`replace(ns, section, expectedRevision?)` `:358`、`mutate(ns, ops, expectedRevision?)` `:368`；冲突抛 `SettingsConflictError`（`:45`）。
  - 密钥：`role('secret')` 字段在跨 wire 边界前被结构化移除（`H/packages/settings/settings/src/redact.ts:1-8`），只回 `{ set: boolean }` 投影。
  - 凭据本体服务：`ctx.credentials`（`H/packages/credentials/credentials/src/index.ts:173`，`super(ctx, 'credentials')`）。
- **日志约束落点（本仓条款）**：`P/docs/standards/1-host-配置与设置.md:64` **R-1-HS-CFG-6「凭据字段不得进日志、错误响应与明文落盘」**——凭据类字段值不得进 `ctx.logger` 各方法、不得进错误信封 `{ error: { detail } }`、不得明文落盘；对外只允许 `configured`/`source`/`writable`/`masked` 投影。判定：`pnpm check:repo` 的 `config` 段。
- 对 spec 的直接含义：模型名与 API Key 属同一条纪律的射程（模型名可记录，凭据值不可）；prompt-hub 的请求日志只写 provider/model 标识与 token 统计，不写 key、不写完整 prompt 明文（若需审计，写哈希或截断摘要）。

---

## 未验证 / 待验证清单

| 项 | 状态 | 影响 |
|---|---|---|
| `window.__DSH_BOOT__` 的确切暴露字段 | **未找到，待验证**（`apps/web/src` 无命中） | 如需从 boot 拿 composer 引用，先在运行态 `Object.keys(window.__DSH_BOOT__)` 观察 |
| 宿主是否使用 shadow DOM / iframe 承载对话区 | 未检索到证据 | 影响 B2 边界 3/4 |
| `ctx.conversation.input.for(actx)` 在**插件 slot 组件**内拿到的 `actx` 是否已绑定 session 作用域 | 待验证（服务注释称 scope-addressed，`service.ts:36-42`） | 若拿不到，改用 `InputActions`（槽组件 props 内的公开动作面，`input.ts:264-293`），这条更稳 |
| dock 槽内元素与 `[data-composer-card]` 的实测宽度差 | 待实测 | 影响浮层对齐：预期差 = 2×side-clearance（32px）± dock-inset |
| `LlmRuntime` 是否经 Remote 暴露给 client 侧 | 待验证（`TypertRemoteService`，client 侧面未见） | prompt-hub 的 LLM 调用应放 host 侧（工具/路由内），不走浏览器直连 |

## 降级方案汇总（若 A/B 主路径受阻）

- A：`getBoundingClientRect()` + `ResizeObserver` + CSS 变量读值；最终退化 `width: min(var(--dsh-composer-card-max-width), 92%)`。
- B：`window.getSelection()` + `closest('[data-conversation-scroll]')` 判定 + rAF 节流；文本落草稿用 `insertQuote()`（保留 blockquote 语义）而非 `setDraft()`（后者会清空已有内容）。
- 持久化：自建 `/api/dsh-prompt-hub/<action>` 路由 + host 侧落盘；不要指望宿主提供剪藏存储。
