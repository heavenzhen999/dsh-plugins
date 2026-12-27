# 调研日志：20261113-prompt-hub

> 本文件的结论全部来自本会话实测（`read`/`grep` + 行号取证）。标注「待验证」的条目在 `design.md` 的 Open Questions 中登记，实现期必须核对，不得据本条编造 API。

## 范围

新包 `dsh-prompt-hub` 的设计前调研，分三块：上游功能形态（`@sunjuntao/dsh-prompt-library@0.17.3`，只作形态参照）、本仓包形态（`dsh-ui-plus` / `dsh-git-worktree`）、宿主能力面（composer 宽度测量与选中文本剪藏）。功能类型判定为**扩展**（既有插件集合内新增一包，复用既有六面布局与配置/路由/槽位模式），因此走轻量 discovery：以集成点与既有模式为主。

## 结论一：宿主 composer 宽度怎么取（需求 1.2）

**可用，首选实测 DOM。**

- composer 卡片元素带稳定属性 `data-composer-card`：`packages/client/ui-conversation/src/client/skeleton/InputBar.tsx:462`（`ref={cardRef}` 与 `data-composer-card` 同节点）。
- 该卡片的宽度是「最大宽度 + 响应式」而非固定值：`skeleton/InputBar.module.css:44` / `:63` 用 `max-width: var(--dsh-composer-card-max-width)`；变量定义在 `skeleton/ConversationRoot.module.css:472`（`calc(var(--dsh-chat-content-width) + 32px)`）与 `:480`（窄屏 `min(calc(100% - 16px), 952px)`）。**因此 CSS 变量只给出上界，不能直接当实测宽度用。**
- 结论：以 `[data-composer-card]` 的 `getBoundingClientRect()` 为唯一宽度来源，`ResizeObserver` 监听该节点 + `window` 的 `resize`/滚动事件重测；监听器在面板卸载时断开。
- 降级（两种，按序）：① 节点未找到时读 `getComputedStyle` 的 `--dsh-composer-card-max-width`，取 `min(该值, 视口宽 - 32px)`；② 再失败则退化为「与聊天内容区同宽」（`--dsh-chat-content-width`），并在面板上加 `max-width` 兜底，绝不横向溢出。
- 重要约束：`conversation.input.*` 各槽的契约注释反复写明「fixed overlays must portal to the document body because the docked composer contains them」（`contract/slots.ts:303` 附近）. 故面板**必须 portal 到 `document.body`**，不能在 composer 子树内用 `position: fixed`；`absolute` 定位也会被 docked composer 的包含块影响，同样不采用。

## 结论二：选中文本剪藏的能力面（需求 5）

**宿主已有选中文本 API，不需要自己监听 `selectionchange`。**

- 底层工具：`packages/client/ui-chat/src/client/chat/text-selection.ts` 提供 `readTextSelection(root, selection)` 与 `selectedText(selection)`；`chat/text-interaction.ts:187` 用它把浏览器选区归一为 `{ source, range, text }`。
- 插件注册面（关键）：`contract/text-interaction.ts` 定义 `TextInteractionDefinition { id; onInteraction(request) }` 与 `TextInteractionRequest { trigger: 'selection' | 'contextmenu'; hasSelection; readText(): string | null; preventDefault(); sessionId; open() }`；注册表为 `ConversationInteractionRegistry.register(definition)`（`conversation/interaction-registry.ts:15`），错误提示文本给出的注册路径形如 `uiConversation.interactions.register(id)`（同文件 `:18`）。
- 触发后插件被授予 `TextInteractionSurface { trigger; dismiss(); readText(); clearSelection() }`，其渲染位是 keyed 槽：`ChatView.tsx:288` 以 `renderSlot('conversation.chat.text-interaction', {...})` 渲染被选中消费者的 surface。
- 结论：剪藏入口 = 注册一个 `TextInteraction` 消费者（id 唯一，如 `prompt-hub-clip`），并在 `conversation.chat.text-interaction` 注册同 id 的 surface 组件渲染浮标按钮；`readText()` 取文本。**方案不依赖轮询，也不自己 grab 选区。**
- 降级：若该注册服务在目标 profile 上不可达（`uiConversation` 服务名属**待验证**，见 Open Questions），退化为 `document.getSelection()` + 会话消息根容器包含判定；再退化则只在词库面板内提供「从剪贴板粘贴新建」。

## 结论三：草稿读写怎么取（需求 3、6）

- 宿主 `InputActions`（`contract/input.ts:264` 起）提供：`captureInsertion(): TokenSpan`、`insertText(text, span): boolean`、`setDraft(text): void`（整段替换）、`insertQuote`、`submit`、`persistDraft`。
- 每个 **session 作用域**槽位的标准 props 都带 `inputActions: InputActions` 与 `useInput: SnapshotSelectorHook<InputState>`（`contract/slots.ts:397` `SessionStandardProps`），`InputState.draft` 是当前草稿纯文本投影（`contract/input.ts:306`）。已证实先例：`packages/experimental/client-ui-voice-input/src/client/VoiceInput.tsx:43` 从 `PropsRuntime<'conversation.input.activity'>` 取 `inputActions`。
- 结论：「插入 = `captureInsertion()` + `insertText(text, span)`（降级 `setDraft(existing + '\n' + text)`）」，「覆盖 = `setDraft(text)`」，读草稿 = `useInput(s => s.draft)`。插入使用 CAS 语义：草稿在飞行中被改动时 `insertText` 返回 `false`，此时按需求 3.1 重取 span 或回落到 `setDraft` 拼接并提示。
- `conversation.input.left` 槽列表项渲染时传空 props（`skeleton/InputBar.tsx:534`），但标准 props 由槽框架注入，故按钮组件按 `SessionStandardProps` 取 `inputActions` / `useInput` / `sessionId` / `t`。

## 结论四：本仓包形态（新包骨架）

- 六面布局：`src/client/`、`src/tools/`、`src/commands/`、`src/routes/`、`src/behaviors/` + 共用 `src/shared/`，`host/` 已退役。参照 `dsh-ui-plus`（最小包，21 个源文件级条目）与 `dsh-git-worktree`（含 routes/tools/commands）。
- 最小包需要：`package.json`、`tsconfig.json`、`tsconfig.build.json`、`tsdown.config.ts`、`vitest.config.ts`、`cordis.patch.yml`、`.gitignore`、`README.md`、`src/index.ts`（导出 `Config` 与 host 装配）、`src/version.ts`、`src/shared/config.ts`、`src/behaviors/config.ts`、`src/client/index.ts`、`src/client/i18n/index.ts`、`src/client/locales.ts`、`src/client/contracts/css-modules.d.ts`，外加 `tests/`（镜像 `src/`）与 `tests/smoke.spec.ts`。
- 配置三处咬合（`R-1-HS-CFG-1/5`）：值面 `src/shared/config.ts`（`ConfigValues` + `CONFIG_DEFAULTS`，零 schema 依赖、零 IO），schema `src/behaviors/config.ts`（`z.object({...}).default(CONFIG_DEFAULTS.x).volatile()`，只 `.volatile()` 字段进表单），client 经 `inject = ['slots','locale','configForms']` 后 `configForms.get(entryId)` 读快照；`entryId` = profile 条目 id（见各包 `cordis.patch.yml`）。
- 路由形态（`dsh-git-worktree/src/routes/shared/route-face.ts`）：依赖注入 `Deps` + 守卫流水线（loopback 围栏 → body 校验 → 业务 → 响应）+ 错误信封 `{ error: { code, detail? } }`；共用助手来自 `@heavenzhen999/dsh-plugin-shared`（`isLoopbackRequest` / `readJsonBody` / `writeJson`）。
- 槽注册形态：`ctx.slots.register({ name, id, order, locale }, Component)`，`ctx.effect` 包裹以便卸载回收；先例见宿主 `skeleton/TodoPanel.tsx:116` 与本仓 `dsh-git-worktree/src/client/index.ts:393`。

## 结论五：上游形态（只作参照，不搬代码）

- 上游安装于 `~/.dsh-plugins-workspace/profiles/web/node_modules/@sunjuntao/dsh-prompt-library`（带 sourcemap）。本会话未逐行解包（其结论只用于「确认被裁掉的面确实存在」与「按钮 order 需错开」两个判据），实现期不依赖其源码。
- 已确定的上游面（brief 已记载）：SQLite 12 表 + 13 个落盘设置键、850×800 居中浮层与 composer 内嵌弹层两套尺寸、`conversation.input.left` 词库按钮 order 10 与 AI 润色按钮 order 11、`conversation.input.dock` 上下文推荐、`#` 触发靠 document 级全局拦截。
- 结论：新包按钮 order 取 **12 / 13**。上游实测值为 10 / 11（`prompt-library` / `prompt-library-ai-polish`），12/13 紧随其后、与本包在工具栏上的相邻关系一致且不重叠。
- 剪藏实现形态（上游）：读 `window.getSelection()`（不读宿主 selection state），作用域 `[data-conversation-scroll]`、排除 `[data-conversation-seat]` 与自身面板，≤2000 字符，无来源标记字段。本仓按需求 5.5 取 8000，并新增 `source` 标记。
- 上游「插入」= 追加到草稿末尾（`\n\n` 分隔）、「覆盖」= 整段替换，两者都走 `setDraft(整段)`，无光标插入通道；本设计改用宿主 `InputActions.insertText(text, span)`（CAS 语义），能力更强且与本仓宿主 API 对齐。

## 设计综合（三视角）

1. **泛化**：需求 3（插入/覆盖）与需求 6（润色结果回填）是同一底层能力的两个调用方——「把一段文本写入草稿」与「读草稿」。设计只保留一个 `DraftBridge`（包内薄适配：`readDraft` / `insertText` / `replaceDraft`），插入与覆盖、润色替换都走它，不为两个调用方各写一套编辑逻辑。
2. **自建 vs 采纳**：宽度测量**采纳**宿主既有 `data-composer-card` 与 CSS 变量（不自建布局常量）；选中文本**采纳**宿主 `TextInteraction` 注册面（不自建选区监听）；草稿写入**采纳** `InputActions`（不自建 DOM 注入）。自建只在三处：JSON 存储与原子写、条目过滤/搜索纯函数、设置卡与面板 UI。
   - provider 显示名不引入第三方命名表也不自建映射：取 host 侧 `listConfigurableProviders().displayName`（与 `20261113-ui-plus-session-info` 的模型徽章同源，双向互指）。
3. **简化**：删掉三处初版设想——① 不注册 `conversation.input.dock`（面板由「提示词」按钮组件自带 portal 渲染，状态同源、无跨组件 store）；② 不建 client 侧缓存层（一次列表拉取 + 操作后重取，数据量级 ≤ 数百条）；③ 不做全文索引与虚拟滚动（brief 已明确排除）。

> 补充：`res-host` 与 `res-form` 两份结构化调研报告的原始记录在本目录 `research-host.md`、`research-form.md`、`research-upstream.md`；本文件的五条结论是在其基础上主上下文复核后的定稿版，冲突处以下方结论为准（例：剪藏的 `TextInteraction` 注册面在子报告中被判为「未导出插件面」，本文件与 `design.md` 据此改为原生选区主路径）。

## 风险

- 面板 portal 到 body 后，宿主布局若改变 `data-composer-card` 的语义，宽度会退回降级路径（已有两级降级）。
- `TextInteraction` 注册服务名 `uiConversation` 属推测（来自错误提示文本），若 profile 未暴露该服务，剪藏降级为剪贴板路径。
- 与上游同时启用时 order 重叠会导致按钮叠放；order 值与上游实际值需实现期核对。
