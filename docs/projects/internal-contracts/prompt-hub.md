# 内部契约：dsh-prompt-hub

> 定位：提示词库插件 `dsh-prompt-hub` 的内部实现与契约细节——词库文件与存储格式、host 路由与错误面、配置与设置卡内部契约、客户端行为与面板/剪藏内部契约、六面布局与包内结构、源码与测试布局。
> 本文**不是条款载体**（[规范维护](../../规范维护.md) §1.5）：只记本项目的事实与作业口径，不写条款，也不被条款引用；需要判据时见 [标准索引](../../standards/README.md)。

---

## 1 词库文件与存储

- **文件路径**：`$DSH_HOME/prompt-hub/prompts.json`。`$DSH_HOME` 由共享包 `resolveDshHome(env)` 解析（缺省 `~/.dsh`，支持 `DSH_HOME` 环境变量覆盖，常量 `DSH_HOME_ENV` / `DSH_HOME_DIR_NAME` 取自共享包）；路径解析在
  `src/host/behaviors/store.ts` 的 `resolvePromptHubDir` / `resolvePromptStorePath`，目录不存在时不创建，创建只发生在 `save`。
- **文档格式**：`{ "version": 1, "entries": [ ... ] }`（`PROMPT_HUB_DOCUMENT_VERSION = 1`，2 空格缩进、末尾补换行）；未知 `version` 按损坏处理，不猜测、不迁移。`entries` 按 `updatedAt` 降序存盘。
- **读取三分类**（`load()` 永不抛错）：`ok`（成功解析，个别条目形状不符或字段级校验不过被逐条丢弃并计 `dropped`）、`missing`（`ENOENT`：空词库 + `path`）、`corrupt`（JSON 解析失败、非对象、`version` 不符、`entries` 非数组、或其它读取错误如 `EACCES` / `EISDIR`：空词库 + `path`）。
- **原子写入**：写前若现有文档损坏，先把原文件重命名为 `<file>.corrupt-<ISO 时间戳>`（`:` 与 `.` 换成 `-`）保留，不覆盖；随后整份文档交共享 `writeFileAtomic`（建父目录 → `.tmp-<pid>` 写入 → fsync → rename）。任一阶段失败抛
  `StoreWriteError`（`code = 'store-write-failed'`、`path` 为目标数据文件、`operation: 'mkdir' | 'write' | 'sync' | 'rename'`）。store 与编排服务各持一条进程内写队列，写操作串行。
- **条目形状与归一**（`src/shared/prompt-entry.ts` 的 `PromptEntry` / `normalizeEntry`）：`id` 由编排层用 `crypto.randomUUID()` 生成，稳定唯一；`title` 可为空串、修剪后按码点截到 200；`body` 非空、修剪后按码点截到 20000（截断记入 `truncated`）；`tags` 至多
  10 个、单个至多 24 字符，输入可为一整行字符串或字符串数组，按 `/[\s,，]+/u` 拆分、修剪、丢空段、去重保序，超限只报字段级错误不做静默裁剪；`source` 可选 `{ role?: 'user' | 'assistant', capturedAt: string }`；`createdAt` / `updatedAt` 为 ISO 8601，`updatedAt`
  单调不减。`displayTitle` 为标题非空取标题、否则取正文首行前 40 码点，纯派生不落盘。字段级错误：`{ field: 'body', reason: 'empty' }`、`{ field: 'tags', reason: 'too-many' | 'tag-too-long', limit }`。

## 2 host 路由与错误面

host 半区入口 `src/host/index.ts`：`inject = ['webServer']`，从模块根再导出 `Config`（loader 由此读配置 schema）；`apply` 内装配 `createPromptStore()` 与 `createPromptService({ store })`，并把未预期异常日志接缝接到可选
`ctx.logger.warn`（只记端点与错误类名，不记异常原文与请求体）。`webServer` 缺席时安静退化不抛错；路由在 `ctx.effect` 中注册并随 disposer 卸载。host 路由不消费任何配置项。

路由路径唯一真源是 `src/shared/protocol.ts` 的 `PROMPT_HUB_API = { prompts: '/api/dsh-prompt-hub/prompts' }` 与派生函数 `promptByIdPath(id)`（`/api/dsh-prompt-hub/prompts/<encodeURIComponent(id)>`）。

| 方法 / 路径                              | 匹配   | 作用                                                                                                           |
| ---------------------------------------- | ------ | -------------------------------------------------------------------------------------------------------------- |
| `GET /api/dsh-prompt-hub/prompts`        | exact  | 列表：`{ entries }`；数据面降级时追加 `degraded: 'missing'                                                     | 'corrupt'`与`path` |
| `POST /api/dsh-prompt-hub/prompts`       | exact  | 新增：body 形状 `title?` / `body`（必填 string）/ `tags?` / `source?`，成功回 `{ entry }`                      |
| `PATCH /api/dsh-prompt-hub/prompts/:id`  | prefix | 更新：可带 `title?` / `body?` / `tags?`（缺省字段不改，显式空串清空该字段；不含 `source`），成功回 `{ entry }` |
| `DELETE /api/dsh-prompt-hub/prompts/:id` | prefix | 删除：成功回 `{ removed: true }`；未知 id 404，无回收站、不可恢复                                              |

- 集合端点先于单条端点注册（`prefix /prompts` 也匹配集合路径本身）；单条端点表外方法落入非破坏性的更新分支（`HEAD` 等不误触删除）。
- 守卫流水线（`src/host/routes/route-face.ts` 的 `makeGuardedRoute`）：信任围栏（`guardRoute`，仅放行本部署权威，失败 403 `loopback-denied`）→ body 解析与形状校验（`readObjectBody`，空 / 坏 JSON / 非对象 / 形状不符 → 400 `body-invalid`）→ 业务分派 →
  200 JSON 或错误信封；未预期异常统一 500 `internal`，日志只记 `dsh-prompt-hub 未预期异常 @ <path> stage=dispatch type=<错误类名>`。请求处理带 `AbortSignal`（客户端在响应写完前断开即 abort）。
- **错误信封**：`{ error: { code, detail? } }`，由共享 `createRouteErrorWriter(PROMPT_HUB_STATUS_BY_CODE)` 按满键状态表写出。协议错误码封闭联合 8 个：`loopback-denied`（403）、`body-invalid`（400）、`invalid-entry`（400，`detail.fields`
  为字段级错误数组）、`not-found`（404）、`store-write-failed`（500，`detail.path` / `detail.operation`）、`network`（502）、`unknown`（500）、`internal`（500）。其中 `network` / `unknown` 由 client 取数面归一产生，host 路由只产出其余六码。
- 业务编排 `src/host/behaviors/prompt-service.ts`（`list` / `create` / `update` / `remove` 唯一落点）：`list` 按 `updatedAt` 降序（无法解析时间戳时退化为字符串比较）；`create` 先校验再读盘，时间戳取 `max(本次时钟, 既有最大 updatedAt)`；`update` 先合并再校验，
  未知 id 回 `not-found`；`remove` 未知 id 回 `not-found`，整份写回剩余条目；`StoreWriteError` 映射为 `store-write-failed`，其余异常上抛（由路由转 `internal`）。校验只经 `normalizeEntry`，服务层不另立判空 / 判限。

## 3 配置与设置卡内部契约

- **schema 与默认值真源**：`src/host/behaviors/config.ts` 的 `Config` 为两键 schema：`promptButtonEnabled` 与 `clipButtonEnabled` 均为布尔，叶子全部标 `volatile`，默认值逐键取自 `CONFIG_DEFAULTS`；历史残留旧键由加载层原样保留但不参与读取、不阻断装配。该文件不得被
  `src/client/**` 以任何形式引用（含 `import type`）。默认值唯一真源是 `src/shared/config.ts` 的 `ENTRY_ID` / `CONFIG_DEFAULTS`（`promptButtonEnabled: true`、`clipButtonEnabled: true`）；`src/shared/types/config.ts` 定义 `ConfigValues` / `Config` 两项布尔值面，schema、字段表与开关判定都指向它们；`src/shared/` 不再有锚点方向常量或方向类型文件。
- **命名空间与身份**：配置命名空间 = profile 条目 id `heavenzhen999-dsh-prompt-hub`（`cordis.patch.yml` 插入行 `id:`），client 侧常量 `NS = 'heavenzhen999-dsh-prompt-hub'`（`src/client/i18n/index.ts`），两者不是一回事。
- **配置页注册**：`src/client/components/settings/register.ts` 的 `registerSettingsCard` 走共享 `registerBundleConfigPage`
  （跨包槽契约见 [配置页整包配置槽契约](../配置页整包配置槽契约.md)）：`packageName = '@heavenzhen999/dsh-prompt-hub'`（槽 key 逐字取包名）
  、`namespace = NS`、`fields = FIELDS`、`card = SettingsCard`；注册项不带 `order`，卡序由宿主决定。注册在 `ctx.effect` 内且不随按钮开关摘除（开关关闭后设置卡仍可把按钮重新打开）；宿主缺 `configForms` 时仍按字段默认值成页。
- **字段表**：`src/client/components/settings/fields.ts` 的 `FIELDS = [PROMPT_BUTTON_FIELD, CLIP_BUTTON_FIELD]`：两项均为 boolean（字段 `promptButtonEnabled`、`clipButtonEnabled`，默认值各取 `CONFIG_DEFAULTS` 同名键）；不再有下拉/方向字段，已删除的选项文案不再注册。
- **设置卡**：`settings-card.tsx` 遍历 `FIELDS`，用共享 `SettingsFieldRow` 渲染两行，并复用共享 `booleanOnlyFieldRowLabels` 取复位 / 非法值文案（根标记 `data-prompt-hub-settings-card`）；布尔行把编辑值转成 `next === 'true'`，每行常驻「恢复默认」且不显示「已覆盖」。编辑只改草稿，保存唯一入口是宿主配置页底部操作行；设置卡不按运行环境隐藏任一项。
- **配置读取**：`src/client/components/settings/switches.ts` 的 `readPromptHubConfig(scope)` 读 `scope.getSnapshot()`，仅 `status === 'ready'` 时取对象；scope 缺席、快照抛错、值缺失或类型不符时逐项回落 `CONFIG_DEFAULTS`（非布尔回落默认 `true`）；历史旧键被忽略。读取只调 `getSnapshot()`，不写配置。client 组合根用 `readPromptHubConfig` 读取两项，经 `attachGatedSlot` 与 scope 订阅同步挂摘。

## 4 客户端行为与面板 / 剪藏内部契约

- **组装根** `src/client/index.ts`：`inject = ['locale', 'slots', 'configForms']`；`locale` 缺席直接返回，否则在 `ctx.effect` 内 `registerPluginLocale(locale, NS, { zh, en })` 并持有返回的 disposer（避免命名空间残留导致重装时
  `already has locale`）；`slots` 缺席时保留字典、跳过其余；`configForms.get(NS)` 取设置 scope（要求有 `getSnapshot`）；`createClientShares({ t })` 提供取数面、面板状态与槽位参数；启动即 `refresh()`；设置卡经独立 `ctx.effect` 注册；按钮槽经
  `attachGatedSlot` 按 `promptButtonEnabled` 门控；剪藏入口经 `attachGatedSlot` 按 `clipButtonEnabled` 实时挂摘，按 `isDesktopRuntime()`（`'dshDesktop' in globalThis`）分流且两路互斥：桌面端不注册网页动作，读取可选 `uiConversation` 后注册固定 id `prompt-hub-clip` 的右键消费者与 `conversation.chat.text-interaction` keyed surface（槽名取共享常量、key 同 id；缺服务返回 noop、不注册槽、不抛错）；网页端不注册桌面交互，挂载 `mountSelectionClipAction`，把 id `prompt-hub-clip`、order 200 的动作注册进宿主引用选区胶囊的 `conversation.chat.selection-actions` 次级动作槽（槽名取共享常量；本包不监听选区事件、不探测聊天 DOM）。两端共用同一个 `createClipCapture` 与 `saveClipText: (text) => capture.save({ text, role: null }).then(outcome => outcome.ok)`；成功收尾由 `PromptHubClipAction` 调宿主 `clearSelection()` / `dismiss()` 恰好一次，引擎不承担清理。`sessions` / `conversation` 为可选服务，经 `ctx.get(name)` 读取，不写入 `inject`。
- **取数面** `src/client/behaviors/api.ts`：`createPromptHubApi({ fetchImpl? })` 暴露 `list` / `create` / `update` / `remove` 四个薄函数，路径取自 `PROMPT_HUB_API` 与 `promptByIdPath`；失败归一为
  `PromptHubApiError { kind, code, key }`，`kind` 六族 `network | guard | write-failed | invalid | not-found | failed`（`KIND_BY_CODE` 满键映射）；HTTP 状态兜底 `CODE_BY_STATUS`：400 → `body-invalid`、403 →
  `loopback-denied`、404 → `not-found`、502/503/504 → `network`，其余 `unknown`；信封里的码只认封闭联合内取值。`decodeLibrary` 对任一行形状不符整份判契约失败（`unknown`），不静默丢行；`degraded` 只认 `missing` / `corrupt`，收成
  `PromptHubDegrade { kind: 'degraded', reason, path, key }`；`refresh` 取数失败时写入 `reason: 'unavailable'`、空 `path` 与 `KEY.emptyLoadFailed` 的可读降级态。
- **删除确认**：删除先弹宿主 `@deepseek-ai/dsh-client-ui-primitives` 的 `Modal`（headless 承载既有正文与按钮顺序；`data-modal-autofocus` 标在「取消」，遮罩、焦点捕获与 Esc 归宿主），见 `src/client/components/panels/delete-confirm-modal.tsx`。
- **面板状态** `src/client/behaviors/panel-state.ts`：`createPanelState()` 维护快照 `{ open, filter: { query, tags }, form: PromptHubFormTarget | null, entries, degraded }`，`form.entry === null` 表示新建、非空表示编辑该条；
  动作 `setOpen`（关闭时清 `form`；本会话搜索词与标签筛选按既有语义保留，重开回到列表视图）、`setQuery`、`toggleTag`、`clearFilter`、`setForm`、`setEntries`；内容不变（引用相同）时不通知，订阅者在遍历前拷贝。
- **筛选与空态** `src/client/components/panels/filter.ts`：关键词 `trim().toLowerCase()` 后命中标题或正文子串；标签要求条目全部具备（精确匹配）；`resolveListState` 给出 `empty: 'no-entries' | 'no-match' | 'none'`。
- **浮层锚定与高度**：删除独立锚点模块与几何计算。`src/client/components/panels/prompt-hub-overlay.tsx` 直接把 `PromptHubPanel` 就地渲染进 `conversation.input.overlay`（order 12）；面板根节点 `ref={panelRef}`、`style={{ maxHeight }}`，`maxHeight` 来自宿主 `@deepseek-ai/dsh-client-ui-primitives` 的 `useAnchoredMaxHeight(panelRef, PANEL_MAX_HEIGHT, recomputeSignal)`（`PANEL_MAX_HEIGHT=10000` 仅作远高于视口的 cap 占位），不自行测量或监听。`PromptHubOverlay` 用宿主 `useInput` 订阅完整输入快照并作为 `heightSignal` 传给面板；面板的 `recomputeSignal` 在打开时取该快照（草稿换行、附件增减、提交态等输入态变化会换新引用），关闭时为 `false`。因此卡片展开/收起时宿主 hook 因 `signal` 变化重算 `maxHeight`，不依赖再次打开或偶发 scroll 事件。定位由 `prompt-hub-panel.module.css` 的 `.panel` 在槽锚点内完成：`position:absolute; bottom:calc(100% + 8px); left:0; right:0; z-index:90`；内容区 `.content` `overflow-y:auto` 承接超高滚动。关闭态只 `return null`，无独立测量节点、无自持 `resize`/`scroll`/尺寸观察监听，也不另建跨容器挂载链。
- **按钮与浮层槽注册** `src/client/components/panels/register.ts`：按钮槽名取共享 `CONVERSATION_INPUT_LEFT_SLOT`（`conversation.input.left`）；`id = 'prompt-hub'`、`order = 12`（`PROMPT_HUB_BUTTON_ID` / `PROMPT_HUB_BUTTON_ORDER` 在 `prompt-hub-launcher.tsx`）；`locale = NS`；按钮 `inject: (sessionId) => ({ state: binding.state, trigger: binding.trigger })`，组件 `PromptHubLauncher` 只消费 `state` 与 `trigger`，不读草稿，也不接收回焦。浮层槽名取共享 `CONVERSATION_INPUT_OVERLAY_SLOT`（`id = 'prompt-hub-overlay'`、`order = 12`），浮层 `inject` 返回 `{ state, trigger, saveEntry, deleteEntry, onReturnFocus: resolveReturnFocus(ctx, sessionId, binding.trigger) }`；`PromptHubOverlay` 把宿主标准 props 的 `useInput`（缺省返回空快照）与 `inputActions`（缺省为不可写的占位动作）接到面板：输入快照既供读草稿，也作为高度重算信号；面板草稿读写与高度都只经这两个公开面。关闭面板时回焦优先 `conversation.input.for(scope).focus()`，可选服务缺席时退到触发按钮的 DOM 回焦。
- **剪藏入口与建档** `src/client/components/panels/clip-selection-action.ts` / `clip-action-capture.ts` / `clip-interaction.ts` / `prompt-hub-clip-action.tsx` / `clip-action-toast.tsx`：
  - 网页端：`mountSelectionClipAction` 把 `PromptHubClipAction` 的 `selection` 变体注册进宿主引用选区胶囊的次级动作槽 `conversation.chat.selection-actions`（共享常量；条目 id `prompt-hub-clip`、order 200、locale 取 NS），只消费宿主 owner props 的 `readText` / `clearSelection` / `dismiss`（与可选 `t`）；组件用 `.pillAction` 样式、`data-testid="prompt-hub-selection-clip-action"`，不自行判断选区、不渲染容器、不监听 document。宿主未呈现胶囊或未提供槽时动作不出现、不建档、不抛错。
  - 桌面端：`mountDesktopClipInteraction` 注册固定 id `prompt-hub-clip` 的右键消费者，仅 `contextmenu` 且 `readText()` 非空时 `preventDefault()` 并 `open()`；keyed surface 组件渲染「存为提示词」操作项，`data-testid="prompt-hub-clip-action-desktop"`；不注册网页动作槽。
  - 共用：`PromptHubClipAction` 阻止 `pointerdown` 丢选区、用 state+ref 做在飞防重，点击调用 `onClip(text)`；仅保存成功时由组件调宿主 `clearSelection()` 与 `dismiss()` 恰好一次，失败或异常保持入口与选区打开；不自行注册 document 关闭监听，Esc / 外点 / 滚动关闭归宿主。
  - 建档引擎 `clip-action-capture.ts`：`createClipCapture` 只保留 `save` 动词；`buildClipDraft` 修剪空文本、按码点截断到 `CLIP_BODY_MAX_LENGTH=8000`、标题取正文首个有内容行前 40 码点，`buildClipCapture` 以角色与 `now().toISOString()` 组成 `source`（两端都传 `role: null`，只写采集时间）；在飞期间共享同一次请求，成功后 `notify`（截断时附截断提示）并 `onSaved` 刷新词库，失败只给错误提示与错误键。清理与关闭不在引擎内。
  - 提示由 `clip-action-toast.tsx` 渲染：装配面返回普通容器加 `ClipActionToast`，成功 / 截断 3 秒、错误 6 秒自动收起；失败时提示 `role=alert`、成功 `role=status`。剪藏入口受 `clipButtonEnabled` 开关实时门控，两环境行为只由当前运行环境与该开关决定。
- **国际化**：`src/client/i18n/index.ts` 的 `NS`、`KEY`、`zh` / `en` 字典与 `ERROR_KEY_BY_CODE` 满键映射；`zh` / `en` 以 `satisfies Record<PromptHubKey, string>` 锁键集，用户可见文案一律取字典，不写死在组件里；`SHELL_TEXT_ZH` /
  `SHELL_TEXT_EN` 的复位与非法值文案取自共享词典。

## 5 六面布局与包内结构

本仓包内按六面布局组织：`src/client/`（浏览器侧面）、`src/host/tools/`（模型工具面）、`src/host/commands/`（人类命令面）、`src/host/routes/`（host 路由面）、`src/host/behaviors/`（host 逻辑与 IO 面）与 `src/shared/`（两侧共用类型、常量与无 IO 纯函数）。本包实现其中
`client/`、`routes/`、`behaviors/`、`shared/` 四面；`tools/`、`commands/` 两面为空——不提供模型工具与人类命令。`src/host/index.ts` 只做 `Config` 原样再导出与 host 装配；`src/index.ts` 是只做 `export * from './host/index.ts'` 的根代理；`src/client/index.ts` 是浏览器半区最终接线。

- **`src/host/index.ts`**
  - 职责：host 组合根：装配 store → service → routes，并在 `ctx.effect` 内注册路由
- **`src/index.ts`**
  - 职责：根代理，只做 `export * from './host/index.ts'`
- **`src/host/behaviors/`**
  - 职责：`config.ts`（schema）、`store.ts`（词库 JSON 读写与路径）、`prompt-service.ts`（校验与编排）
- **`src/host/routes/`**
  - 职责：`index.ts`（面清单，集合先于单条）、`prompts.ts`（集合端点）、`prompt-item.ts`（单条端点）、`shared/`（守卫流水线与共用校验助手）
- **`src/shared/`**
  - 职责：`config.ts`（`ENTRY_ID` / `CONFIG_DEFAULTS`）、`types/config.ts`（`ConfigValues` / `Config`）、`types/index.ts`（类型出口）、`prompt-entry.ts`（条目形状与归一纯函数）、`protocol.ts`（路由常量、DTO 与错误码）、`record.ts`（记录收窄）
- **`src/client/`**
  - 职责：`index.ts`、`behaviors/`（`api.ts` / `panel-state.ts` / `environment.ts` / `shares.ts`）、`panels/`（按钮、面板、表单、筛选、网页引用胶囊动作与建档、桌面文本交互与 surface、提示及各自 CSS Module）、`settings/`（注册、字段表、开关读取、设置卡）、`i18n/index.ts`、`contracts/css-modules.d.ts`
包根另有 `cordis.patch.yml`（web profile 插入行，`id: heavenzhen999-dsh-prompt-hub`、`name: '@heavenzhen999/dsh-prompt-hub'`）、`locale/zh.json` 与 `locale/en.json`（locale 元数据标题「提示词库」/「Prompt library」与描述，由
`tests/locale-meta.spec.ts` 守护）、`tsconfig*.json`、`tsdown.config.ts`、`vitest.config.ts`。

## 6 源码与测试布局

- **入口与共用面**：`packages/dsh-prompt-hub/src/host/index.ts`、`src/index.ts`（根代理）、`src/client/index.ts`；`src/shared/config.ts`、`src/shared/types/config.ts`、`src/shared/types/index.ts`、`src/shared/prompt-entry.ts`、`src/shared/protocol.ts`、`src/shared/record.ts`。
- **host 行为**：`src/host/behaviors/config.ts`（`Config` schema）、`src/host/behaviors/store.ts`（`createPromptStore`、`StoreWriteError`、`resolvePromptStorePath`）、
  `src/host/behaviors/prompt-service.ts`（`createPromptService`）。
- **路由**：`src/host/routes/index.ts`（`makeRoutes`）、`src/host/routes/prompts.ts`、`src/host/routes/prompt-item.ts`、`src/host/routes/route-face.ts`（`makeGuardedRoute`、`writePromptHubError`、
  `PromptHubRouteError`）、`src/host/routes/prompt-face.ts`（`PromptsRouteDeps`、`toDraft`、`pickByMethod`、`promptErrorToRoute`）。
- **client**：`src/client/index.ts`（`apply`、`createClientShares`、`ClientShares`）、`src/client/behaviors/api.ts`、`src/client/behaviors/panel-state.ts`、`src/client/behaviors/environment.ts`、`src/client/behaviors/shares.ts`、
  `src/client/components/panels/register.ts`、`src/client/components/panels/prompt-hub-launcher.tsx`、`src/client/components/panels/prompt-hub-overlay.tsx`、
  `src/client/components/panels/prompt-hub-panel.tsx`、
  `src/client/components/panels/delete-confirm-modal.tsx`、`src/client/components/panels/entry-form.tsx`、`src/client/components/panels/filter.ts`、`src/client/components/panels/clip-selection-action.ts`、
  `src/client/components/panels/clip-action-capture.ts`、
  `src/client/components/panels/clip-action-toast.tsx`、`src/client/components/panels/clip-interaction.ts`、`src/client/components/panels/prompt-hub-clip-action.tsx`、`src/client/components/settings/register.ts`、`src/client/components/settings/fields.ts`、`src/client/components/settings/switches.ts`、
  `src/client/components/settings/settings-card.tsx`、
  `src/client/i18n/index.ts`、各组件同目录 `.module.css` 与 `src/client/contracts/css-modules.d.ts`。
- **测试基座**：`packages/dsh-prompt-hub/vitest.config.ts`；测试镜像 `src/` 布局，需要 DOM 的 spec 用文件头 `// @vitest-environment jsdom` 切换，`tests/stubs/ui-primitives.ts` 为替身。测试命令 `pnpm -C packages/dsh-prompt-hub test`
  跑全包（`-- <name>` 过滤不生效）。
- **测试目录**：`tests/index.spec.ts`（组合根双端分流、剪藏门控与旧键忽略）、`tests/host/behaviors/`（`config` / `prompt-service` / `store`）、`tests/host/routes/prompts.spec.ts`、`tests/shared/prompt-entry.spec.ts`、`tests/client/`（
  `behaviors/api.spec.ts`、`behaviors/environment.spec.ts`、`behaviors/panel-state.spec.ts`、`behaviors/smoke.spec.ts`、`i18n/locales.spec.ts`、
  `panels/clip-action.spec.tsx`、`panels/clip-interaction.spec.ts`、`panels/clip-selection-action.spec.ts`、`panels/prompt-hub-clip-action.spec.tsx`、
  `panels/entry-form.spec.tsx`、`panels/filter.spec.ts`、`panels/prompt-hub-launcher.spec.tsx`、`panels/prompt-hub-launcher-source.spec.ts`、`panels/prompt-hub-overlay.spec.tsx`、`panels/prompt-hub-overlay-source.spec.ts`、
  `panels/delete-confirm-modal.spec.tsx`、`panels/register.spec.ts`、`panels/prompt-hub-panel.spec.tsx`、`settings/fields.spec.ts`、`settings/settings-card.spec.tsx`、`settings/register-render.spec.ts`、`settings/switches.spec.ts`）、
  `tests/faces-layout.spec.ts`（六面布局与同目录 CSS 配对）、`tests/locale-meta.spec.ts`、`tests/stubs/ui-primitives.ts`。与 `limits` 相关的已知失效面见 [docs/limits/prompt-hub.md](../../limits/prompt-hub.md)。
